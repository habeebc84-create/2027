import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { ORDER_STATUSES } from '../types';
import { products as defaultProducts, categories as defaultCategories, brands as defaultBrands, defaultNotifications, defaultSiteContent, defaultTransportZones, defaultBanners, defaultTerms, defaultMarketPrices } from '../data';
import { safeSaveSiteContent, compressImageFile } from '../lib/images';
import { pullRemoteContent, pushRemoteContent, fetchRemoteVersion, isCloudConfigured, getSupabaseClient } from '../lib/remoteContent';
import { fetchOrdersDb, insertOrderDb, updateOrderDb, deleteOrderDb, mergeDbOrders } from '../lib/ordersDb';
import { createOrderViaApi } from '../lib/apiOrders';
import { DEFAULT_LAUNCH_DATE_TIME } from '../lib/launch';
import { getAdminSessionEmail, signInAdmin, signOutAdmin, isAdminEmail } from '../lib/adminAuth';
import { mergeNotifications, notifSeenKey } from '../lib/notifSync';
const AppContext = createContext(undefined);
function load(key, fallback) {
    try {
        const r = localStorage.getItem(key);
        if (!r)
            return fallback;
        const v = JSON.parse(r);
        // A stored literal "null" would otherwise become a null state and crash
        // every .filter/.map that touches it, blanking the whole site.
        if (v === null || v === undefined)
            return fallback;
        return v;
    }
    catch {
        return fallback;
    }
}
function save(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    }
    catch { /* */ }
}
function generateOrderId() {
    const year = new Date().getFullYear();
    const count = load('hsn_order_count', 0) + 1;
    save('hsn_order_count', count);
    // BUILD 77 audit fix: the count is per-device localStorage, so the first
    // order on two different phones both became HSN-YYYY-00001 and tracking
    // (which matches by orderId) could show the wrong order. A time+random
    // suffix keeps the readable number but makes it unique across devices.
    const suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`.toUpperCase();
    return `HSN-${year}-${String(count).padStart(5, '0')}-${suffix}`;
}
export function AppProvider({ children }) {
    const [cart, setCart] = useState(() => { const v = load('hsn_cart', []); return Array.isArray(v) ? v : []; });
    const [orders, setOrders] = useState(() => { const v = load('hsn_orders', []); return Array.isArray(v) ? v : []; });
    // BUILD 66: isAdmin comes ONLY from a Supabase Auth session. The old
    // localStorage flag (hsn_admin) is ignored and deleted on load — setting
    // it in the console no longer opens the admin panel.
    const [isAdmin, setIsAdmin] = useState(false);
    // Read inside callbacks that must not re-create on every auth change.
    const isAdminRef = useRef(false);
    const [toasts, setToasts] = useState([]);
    const [currentPage, setCurrentPage] = useState('home');
    const [trackingOrderId, setTrackingOrderId] = useState(undefined);
    const [selectedProductId, setSelectedProductId] = useState(null);
    // BUILD 100: category shortcuts (landing chooser, home, footer) used to
    // open /products unfiltered. They now set this filter, which the
    // Products page reads once on open.
    const [productCategoryFilter, setProductCategoryFilter] = useState('All');
    const [splashDismissed, setSplashDismissed] = useState(false);
    // Launching-soon poster: ON by default (BUILD 63) so normal visitors see
    // only the poster until the admin removes it or launch day arrives.
    const [launchingSoon, setLaunchingSoonState] = useState(() => load('hsn_launching_soon', true));
    // BUILD 87: false until the first cloud pull answers. The poster and
    // maintenance gates wait for it (see App.tsx) — before that, first
    // paint used the LOCAL defaults (poster ON, launch 23 Nov) and a fresh
    // visitor saw the poster for a few seconds before the cloud copy
    // (poster OFF, launch 6 Nov) corrected it. The cloud is the truth.
    const [cloudSynced, setCloudSynced] = useState(false);
    const [adminPage, setAdminPage] = useState('overview');
    const [products, setProducts] = useState(() => { const v = load('hsn_products', defaultProducts); return Array.isArray(v) ? v : defaultProducts; });
    const [categories, setCategories] = useState(() => { const v = load('hsn_categories', defaultCategories); return Array.isArray(v) ? v : defaultCategories; });
    const [brands] = useState(() => { const v = load('hsn_brands', defaultBrands); return Array.isArray(v) ? v : defaultBrands; });
    const [notifications, setNotifications] = useState(() => { const v = load('hsn_notifications', defaultNotifications); return Array.isArray(v) ? v : defaultNotifications; });
    // Per-device "seen" list (id@updatedAt) that drives the public popup only.
    // It is deliberately NOT cloud-synced: an announcement the admin reads on
    // the dashboard must still pop for a visitor on their own phone.
    const [seenNotificationKeys, setSeenNotificationKeys] = useState(() => {
        const v = load('hsn_notif_seen', []);
        return Array.isArray(v) ? v : [];
    });
    // Ids currently held in memory, so a cloud pull can tell which alerts are new.
    const notifIdsRef = useRef(new Set(notifications.map(n => n.id)));
    const [siteContent, setSiteContent] = useState(() => ({ ...defaultSiteContent, ...load('hsn_siteContent', {}) }));
    // Cloud sync refs: site content lives in a shared cloud copy so image changes
    // reach every browser/mobile instantly (localStorage alone is per-device).
    const lastPulledRawRef = useRef(null);
    const remoteVersionRef = useRef(null);
    const adminTouchedRef = useRef(false);
    const fromCloudRef = useRef(false);
    // Only genuine local edits (updateSiteContent) may push to the cloud —
    // never a visitor's initial localStorage state on page load.
    const localEditRef = useRef(false);
    // Orders intentionally deleted by the admin. Sent with every cloud snapshot
    // so other devices drop them too instead of re-merging them from stale cloud data.
    const deletedOrderIdsRef = useRef(new Set());
    // Alerts intentionally deleted by the admin: same tombstone idea, so a
    // phone that still has the old alert in localStorage drops it for good.
    const deletedNotificationIdsRef = useRef(new Set((() => {
        const v = load('hsn_notif_deleted', []);
        return Array.isArray(v) ? v : [];
    })()));
    const setLaunchingSoon = useCallback((value) => {
        localEditRef.current = true; // push the flag to the cloud copy for all devices
        setLaunchingSoonState(value);
    }, []);
    const [launchDateTime, setLaunchDateTimeState] = useState(() => load('hsn_launch_date_time', DEFAULT_LAUNCH_DATE_TIME));
    const setLaunchDateTime = useCallback((value) => {
        localEditRef.current = true; // push the new opening date/time to all devices
        setLaunchDateTimeState(value);
    }, []);
    // BUILD 73: system-under-maintenance, admin-controlled, OFF by default.
    const [maintenanceMode, setMaintenanceModeState] = useState(() => load('hsn_maintenance_mode', false));
    const setMaintenanceMode = useCallback((value) => {
        localEditRef.current = true; // push the flag to the cloud copy for all devices
        setMaintenanceModeState(value);
    }, []);
    const [maintenanceMessage, setMaintenanceMessageState] = useState(() => load('hsn_maintenance_message', 'We are currently maintaining the system. Please check back soon.'));
    const setMaintenanceMessage = useCallback((value) => {
        localEditRef.current = true; // push the message to the cloud copy for all devices
        setMaintenanceMessageState(value);
    }, []);
    // Current orders, for the Postgres backfill (orders already on this device
    // are upserted into hsn_orders once the table exists).
    const ordersRef = useRef([]);
    useEffect(() => { ordersRef.current = orders; }, [orders]);
    const [banners] = useState(() => { const v = load('hsn_banners', defaultBanners); return Array.isArray(v) ? v : defaultBanners; });
    const [transportZones, setTransportZones] = useState(() => { const v = load('hsn_transportZones', defaultTransportZones); return Array.isArray(v) ? v : defaultTransportZones; });
    const [marketPrices, setMarketPrices] = useState(() => ({ ...defaultMarketPrices, ...load('hsn_marketPrices', {}) }));
    const [achievements, setAchievements] = useState(() => { const v = load('hsn_achievements', []); return Array.isArray(v) ? v : []; });
    const [contentBlocks, setContentBlocks] = useState(() => { const v = load('hsn_contentBlocks', []); return Array.isArray(v) ? v : []; });
    // Terms format (BUILD 91): sections carry ids 'terms-1'..'terms-14'. Older stored copies
    // (short generic items with ids like 'terms'/'payment') are ignored so the full 14-section
    // text in defaultTerms wins; the admin's later edits (new ids) sync normally.
    const isNewTerms = (v) => Array.isArray(v) && v.some(t => t && typeof t.id === 'string' && t.id.startsWith('terms-'));
    const [termsContent, setTermsContent] = useState(() => { const v = load('hsn_terms', defaultTerms); return isNewTerms(v) ? v : defaultTerms; });
    const [siteSettings, setSiteSettings] = useState(() => load('hsn_settings', {
        businessName: 'HSN CEMENT AND STEEL', phone: '7989494779', whatsapp: '+91 9179173040',
        email: 'habeebc84@gmail.com', address: 'Kalikiri, AP - 517234', businessHours: '7 AM - 7 PM Daily',
        gstNumber: '37AAAAA0000A1Z5', logo: '/windows-h-logo.png',
    }));
    const [customers, setCustomers] = useState(() => { const v = load('hsn_customers', []); return Array.isArray(v) ? v : []; });
    const showToast = useCallback((message, type = 'success') => {
        const id = `t-${Date.now()}-${Math.random()}`;
        setToasts(p => [...p, { id, message, type }]);
        setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 2500);
    }, []);
    /* One coalescing pusher for the shared cloud copy.
       Editing an alert, then marking it read, used to fire two overlapping
       uploads of the whole snapshot (~1.3MB with images) and the slower one
       could land last and win. Now bursts collapse into one push and only one
       push is ever in flight; anything that arrives meanwhile is pushed right
       after it, so every device still ends up with the newest state. */
    const pushTimerRef = useRef(null);
    const pendingPushRef = useRef(null);
    const pushInFlightRef = useRef(false);
    const runPush = useCallback(async () => {
        if (pushInFlightRef.current)
            return; // the finally block re-runs us
        const payload = pendingPushRef.current;
        if (!payload)
            return;
        pendingPushRef.current = null;
        pushInFlightRef.current = true;
        try {
            const version = await pushRemoteContent(payload);
            if (version) {
                remoteVersionRef.current = version;
                if (isAdminRef.current)
                    showToast('Saved — updating on all devices…');
            }
            else {
                if (isAdminRef.current)
                    showToast('Cloud sync failed — change stays on this device only', 'error');
            }
        }
        finally {
            pushInFlightRef.current = false;
            if (pendingPushRef.current)
                void runPush();
        }
    }, [showToast]);
    const schedulePush = useCallback((payload) => {
        pendingPushRef.current = payload;
        if (pushTimerRef.current !== null)
            window.clearTimeout(pushTimerRef.current);
        pushTimerRef.current = window.setTimeout(() => {
            pushTimerRef.current = null;
            void runPush();
        }, 350);
    }, [runPush]);
    useEffect(() => { save('hsn_launching_soon', launchingSoon); }, [launchingSoon]);
    useEffect(() => { save('hsn_launch_date_time', launchDateTime); }, [launchDateTime]);
    useEffect(() => { save('hsn_maintenance_mode', maintenanceMode); }, [maintenanceMode]);
    useEffect(() => { save('hsn_maintenance_message', maintenanceMessage); }, [maintenanceMessage]);
    useEffect(() => { save('hsn_cart', cart); }, [cart]);
    useEffect(() => { save('hsn_orders', orders); }, [orders]);
    useEffect(() => { save('hsn_products', products); }, [products]);
    useEffect(() => { save('hsn_categories', categories); }, [categories]);
    useEffect(() => { save('hsn_notifications', notifications); }, [notifications]);
    useEffect(() => { isAdminRef.current = isAdmin; }, [isAdmin]);
    // BUILD 96: pull Postgres orders as soon as the admin session is known.
    useEffect(() => { if (isAdmin) void applyDbOrdersRef.current?.(); }, [isAdmin]);
    useEffect(() => { save('hsn_notif_seen', seenNotificationKeys); }, [seenNotificationKeys]);
    // Tombstones are also kept in localStorage so the other tabs of the same
    // browser can drop a deleted alert instead of merging it back in.
    useEffect(() => { save('hsn_notif_deleted', [...deletedNotificationIdsRef.current]); }, [notifications]);
    useEffect(() => { notifIdsRef.current = new Set(notifications.map(n => n.id)); }, [notifications]);
    // Persist locally; push genuine local edits to the shared cloud copy.
    // Cloud-driven updates and plain page loads are never pushed, so visitors
    // can't clobber the shared copy with their own cached state.
    useEffect(() => {
        safeSaveSiteContent(siteContent);
        if (fromCloudRef.current) {
            fromCloudRef.current = false;
            if (!localEditRef.current)
                return;
            // Admin edit collided with a cloud update — re-push the merged state.
        }
        else if (!localEditRef.current) {
            return; // initial mount / non-edit change: leave the cloud copy alone
        }
        localEditRef.current = false;
        if (!isCloudConfigured())
            return;
        adminTouchedRef.current = true;
        // Full admin snapshot: any admin change (images, settings, products,
        // categories, zones, content blocks, terms) reaches every device.
        const snapshot = {
            v: 2,
            siteContent,
            siteSettings,
            products,
            categories,
            transportZones,
            marketPrices,
            contentBlocks,
            terms: termsContent,
            achievements,
            orders, // orders included so the owner sees location-shared orders on all devices
            deletedOrders: [...deletedOrderIdsRef.current], // tombstones: every device removes these for good
            launchingSoon, // launching-soon poster flag, so removing it opens every device
            launchDateTime, // opening date/time for the poster countdown
            maintenanceMode, // system-under-maintenance flag, so turning it on blocks every device
            maintenanceMessage, // message visitors see on the maintenance page
            notifications, // BUILD 65: admin announcements + contact inquiries now reach every device
            deletedNotifications: [...deletedNotificationIdsRef.current], // tombstones: every device drops deleted alerts
        };
        schedulePush(snapshot);
    }, [siteContent, siteSettings, products, categories, transportZones, marketPrices, contentBlocks, termsContent, achievements, orders, launchingSoon, launchDateTime, maintenanceMode, maintenanceMessage, notifications, schedulePush]);
    const applyCloudSnapshot = useCallback((json, raw, version) => {
        lastPulledRawRef.current = raw;
        if (version)
            remoteVersionRef.current = version;
        fromCloudRef.current = true;
        // v2 snapshot: full admin state; legacy files hold siteContent only.
        const sc = (json.v === 2 ? json.siteContent : json);
        if (sc && typeof sc === 'object') {
            setSiteContent(prev => ({ ...prev, ...sc }));
        }
        if (json.v === 2) {
            // BUILD 70: never let a stale cloud pull revert a poster change the
            // admin just made in this session. If localEditRef is set, an admin
            // edit is pending / pushing — keep the local poster flag + date,
            // and let the push effect re-push that local value. Without this,
            // a 10s poll arriving between the admin's edit and the end of the
            // 1.3MB cloud upload overwrote the new date with the old cloud
            // date, so the poster timing looked like it never updated.
            if (!localEditRef.current) {
                if (typeof json.launchingSoon === 'boolean')
                    setLaunchingSoonState(json.launchingSoon);
                if (typeof json.launchDateTime === 'string' && Number.isFinite(Date.parse(json.launchDateTime)))
                    setLaunchDateTimeState(json.launchDateTime);
                // BUILD 73: same guard for maintenance — a stale cloud pull must
                // not revert a maintenance change the admin just made (BUILD 70
                // poster lesson, applied here from the start).
                if (typeof json.maintenanceMode === 'boolean')
                    setMaintenanceModeState(json.maintenanceMode);
                if (typeof json.maintenanceMessage === 'string')
                    setMaintenanceMessageState(json.maintenanceMessage);
            }
            // Alerts: FULL merge, not "add the new ones only". The old code just
            // appended unseen ids, so an alert that was edited, hidden, deleted or
            // marked read on another device kept showing its stale copy here — the
            // reason notification changes only ever appeared on the device that
            // made them. Now: tombstones remove, `updatedAt` decides the winner.
            if (Array.isArray(json.notifications)) {
                const cloudNotifs = json.notifications.filter(n => n && n.id);
                const cloudDeleted = Array.isArray(json.deletedNotifications) ? json.deletedNotifications : [];
                // Adopt the cloud's tombstones so our own next push keeps them alive.
                for (const id of cloudDeleted)
                    deletedNotificationIdsRef.current.add(id);
                const deleted = new Set([...deletedNotificationIdsRef.current, ...cloudDeleted]);
                const fresh = cloudNotifs.filter(n => !deleted.has(n.id) && !notifIdsRef.current.has(n.id));
                setNotifications(prev => mergeNotifications(prev, cloudNotifs, deleted));
                // Signed-in admin: tell them the change landed on this device too, so
                // it is obvious that editing/publishing on one browser hits all of them.
                if (fresh.length > 0 && isAdminRef.current) {
                    const label = fresh.length === 1 ? `New alert: ${fresh[0].title}` : `${fresh.length} new alerts synced to this device`;
                    showToast(label);
                }
            }
            if (json.siteSettings && typeof json.siteSettings === 'object')
                setSiteSettings(json.siteSettings);
            if (Array.isArray(json.products))
                setProducts(json.products);
            if (Array.isArray(json.categories))
                setCategories(json.categories);
            if (Array.isArray(json.transportZones))
                setTransportZones(json.transportZones);
            if (json.marketPrices && typeof json.marketPrices === 'object')
                setMarketPrices(prev => ({ ...prev, ...json.marketPrices }));
            if (Array.isArray(json.contentBlocks))
                setContentBlocks(json.contentBlocks);
            if (isNewTerms(json.terms))
                setTermsContent(json.terms);
            if (Array.isArray(json.achievements))
                setAchievements(json.achievements);
            // Orders: merge cloud orders — except ones the admin deleted
            // (tombstoned in deletedOrders), which are removed for good.
            // BUG FIX (was: only NEW cloud orders were added): an order that
            // already existed on this device kept its old status forever, so a
            // customer who had already placed/tracked an order never saw the
            // admin's status change. Now a cloud copy with a longer timeline
            // (a newer status) overwrites the local copy, so the tracking
            // page updates on the next 10s poll / focus pull.
            if (Array.isArray(json.orders)) {
                const cloudOrders = json.orders;
                const deletedIds = new Set(Array.isArray(json.deletedOrders) ? json.deletedOrders : []);
                setOrders(prev => {
                    // Drop tombstoned orders locally so deletions win on every device.
                    const survivors = prev.filter(o => !deletedIds.has(o.orderId));
                    let changed = survivors.length !== prev.length;
                    if (changed) {
                        localEditRef.current = true;
                    }
                    const cloudById = new Map();
                    const cloudByOrderId = new Map();
                    for (const o of cloudOrders) {
                        cloudById.set(o.id, o);
                        cloudByOrderId.set(o.orderId, o);
                    }
                    const updated = survivors.map(local => {
                        const cloud = cloudById.get(local.id) || cloudByOrderId.get(local.orderId);
                        if (!cloud || deletedIds.has(cloud.orderId))
                            return local;
                        const localLast = local.timeline?.[local.timeline.length - 1]?.date || '';
                        const cloudLast = cloud.timeline?.[cloud.timeline.length - 1]?.date || '';
                        const cloudIsNewer = (cloud.timeline?.length || 0) > (local.timeline?.length || 0)
                            || (cloudLast && localLast && cloudLast > localLast);
                        if (cloudIsNewer) {
                            changed = true;
                            return cloud;
                        }
                        return local;
                    });
                    const ids = new Set(updated.map(o => o.id));
                    const orderIds = new Set(updated.map(o => o.orderId));
                    const missing = cloudOrders.filter(o => !ids.has(o.id) && !orderIds.has(o.orderId) && !deletedIds.has(o.orderId));
                    if (missing.length > 0)
                        changed = true;
                    if (!changed)
                        return prev;
                    const merged = [...updated, ...missing].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
                    save('hsn_orders', merged);
                    return merged;
                });
            }
        }
    }, []);
    // Postgres orders: merge a fetched list into local orders, and upsert any
    // local order Postgres does not have yet (pre-migration backfill + retry
    // for an order whose first insert failed). A null fetch means the table
    // is not there yet — in that case do nothing and the JSON cloud sync
    // below keeps working exactly as before.
    const applyDbOrdersRef = useRef(null);
    const applyDbOrders = useCallback(async () => {
        // BUILD 96 security fix: only the signed-in admin reads the whole
        // orders table. Visitors used to download (and re-upload) EVERY
        // customer's order — names, phones, addresses — on every page load.
        // Customers track their own order through /api/track instead.
        if (!isAdminRef.current)
            return;
        const dbOrders = await fetchOrdersDb();
        if (dbOrders === null)
            return;
        const deletedIds = deletedOrderIdsRef.current;
        setOrders(prev => {
            const merged = mergeDbOrders(prev, dbOrders, deletedIds);
            save('hsn_orders', merged);
            return merged;
        });
        const dbIds = new Set(dbOrders.map(o => o.orderId));
        const missing = ordersRef.current.filter(o => !dbIds.has(o.orderId) && !deletedIds.has(o.orderId));
        if (missing.length > 0) {
            await Promise.all(missing.map(o => insertOrderDb(o)));
        }
    }, []);
    // Postgres poll: like the JSON version poll, but for orders only. Runs
    // every 20s and on tab focus, so an admin status change reaches the
    // customer's tracking page even if the JSON cloud copy is stale.
    useEffect(() => {
        if (!isCloudConfigured())
            return;
        void applyDbOrders();
        const iv = setInterval(() => { void applyDbOrders(); }, 20000);
        const onVisible = () => { if (document.visibilityState === 'visible')
            void applyDbOrders(); };
        document.addEventListener('visibilitychange', onVisible);
        window.addEventListener('focus', onVisible);
        return () => {
            clearInterval(iv);
            document.removeEventListener('visibilitychange', onVisible);
            window.removeEventListener('focus', onVisible);
        };
    }, [applyDbOrders]);
    useEffect(() => { applyDbOrdersRef.current = applyDbOrders; }, [applyDbOrders]);
    // First load: pull the latest shared content from the cloud.
    useEffect(() => {
        let cancelled = false;
        (async () => {
            const { content, fromCloud } = await pullRemoteContent();
            if (cancelled)
                return;
            // BUILD 87: mark the first cloud answer (or its failure) so the
            // gates can decide on the cloud truth, not the local defaults.
            // Set it before applying the snapshot: React batches both, so no
            // render ever shows the gates with synced=true but stale flags.
            setCloudSynced(true);
            if (!fromCloud || !content)
                return;
            // If the admin already edited during load, keep their edit (it will push
            // and win) — do not let the initial pull race it back.
            if (adminTouchedRef.current)
                return;
            const raw = JSON.stringify(content);
            if (raw !== lastPulledRawRef.current) {
                applyCloudSnapshot(content, raw);
            }
        })();
        return () => { cancelled = true; };
    }, [applyCloudSnapshot]);
    // Keep every open tab/device in near-realtime: poll a tiny version marker
    // (bytes, not megabytes) every 10s, and immediately when the tab regains focus.
    useEffect(() => {
        if (!isCloudConfigured())
            return;
        let inFlight = false;
        const check = async () => {
            if (inFlight || document.visibilityState !== 'visible')
                return;
            inFlight = true;
            try {
                const version = await fetchRemoteVersion();
                if (!version || version === remoteVersionRef.current)
                    return;
                remoteVersionRef.current = version;
                const { content, fromCloud } = await pullRemoteContent();
                if (!fromCloud || !content)
                    return;
                const raw = JSON.stringify(content);
                if (raw !== lastPulledRawRef.current) {
                    applyCloudSnapshot(content, raw, version);
                }
            }
            finally {
                inFlight = false;
            }
        };
        // 5s (was 10s): an alert published on one device reaches open browsers
        // on other devices twice as fast. The check is a tiny version file, so
        // the extra request is cheap; the full JSON is only pulled when it moves.
        const iv = setInterval(check, 5000);
        const onVisible = () => { if (document.visibilityState === 'visible')
            void check(); };
        document.addEventListener('visibilitychange', onVisible);
        window.addEventListener('focus', onVisible);
        return () => {
            clearInterval(iv);
            document.removeEventListener('visibilitychange', onVisible);
            window.removeEventListener('focus', onVisible);
        };
    }, [applyCloudSnapshot]);
    // Same browser, several tabs/windows: a localStorage write fires `storage`
    // in every OTHER tab, so an alert published/edited/read/deleted in one
    // Chrome tab (or window) appears in the rest instantly — no reload, no
    // waiting for the cloud poll. Cross-device sync is the cloud pull below.
    useEffect(() => {
        const onStorage = (e) => {
            if (e.key === 'hsn_notif_deleted') {
                try {
                    const ids = JSON.parse(e.newValue || '[]');
                    if (Array.isArray(ids))
                        for (const id of ids)
                            deletedNotificationIdsRef.current.add(id);
                }
                catch { /* ignore malformed */ }
                return;
            }
            if (e.key !== 'hsn_notifications' || !e.newValue)
                return;
            try {
                const incoming = JSON.parse(e.newValue);
                if (!Array.isArray(incoming))
                    return;
                const localDeleted = load('hsn_notif_deleted', []);
                if (Array.isArray(localDeleted))
                    for (const id of localDeleted)
                        deletedNotificationIdsRef.current.add(id);
                setNotifications(prev => mergeNotifications(prev, incoming, deletedNotificationIdsRef.current));
            }
            catch { /* ignore malformed */ }
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);
    useEffect(() => { save('hsn_transportZones', transportZones); }, [transportZones]);
    useEffect(() => { save('hsn_marketPrices', marketPrices); }, [marketPrices]);
    useEffect(() => { save('hsn_achievements', achievements); }, [achievements]);
    useEffect(() => { save('hsn_contentBlocks', contentBlocks); }, [contentBlocks]);
    useEffect(() => { save('hsn_terms', termsContent); }, [termsContent]);
    useEffect(() => { save('hsn_settings', siteSettings); }, [siteSettings]);
    useEffect(() => { save('hsn_customers', customers); }, [customers]);
    const setPage = useCallback((page, orderId, syncUrl = true) => {
        setCurrentPage(page);
        if (page === 'order-tracking')
            setTrackingOrderId(orderId);
        const rm = {
            home: '/', splash: '/splash', 'welcome-gate': '/', products: '/products', 'product-detail': '/product',
            services: '/services', gallery: '/gallery',
            contact: '/contact', checkout: '/checkout', 'order-success': '/order-success', 'order-tracking': '/track-order',
            terms: '/terms', privacy: '/privacy', 'admin-login': '/manage-portal-9f3a', admin: '/manage-portal-9f3a',
        };
        // BUILD 100: the 404 page keeps the wrong URL so the visitor sees what they opened.
        if (page === 'not-found') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }
        // Deep-linkable pages keep their id in the URL (QR codes link to /track-order/<orderId>).
        const path = rm[page] + ((page === 'order-tracking' || page === 'order-success' || page === 'product-detail') && orderId ? `/${encodeURIComponent(orderId)}` : '');
        if (syncUrl && window.location.pathname !== path)
            window.history.pushState({}, '', path);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, []);
    const dismissSplash = useCallback(() => {
        setSplashDismissed(true);
        try {
            localStorage.setItem('hsn_splash_dismissed', 'true');
        }
        catch { /* storage blocked/full: entering must still work */ }
    }, []);
    // BUILD 77 audit fix: the admin add/edit form only checked name/brand,
    // so a negative or garbage price/stock could be saved and then shown to
    // visitors (and could make a total negative). Clamp here so both the
    // add and edit paths are covered, whatever the form passes.
    const cleanProduct = (p) => ({
        ...p,
        price: Math.max(0, Number(p.price) || 0),
        stock: Math.max(0, Math.floor(Number(p.stock) || 0)),
        sizes: p.sizes ? p.sizes.map(s => ({ ...s, price: Math.max(0, Number(s.price) || 0), stock: Math.max(0, Math.floor(Number(s.stock) || 0)) })) : p.sizes,
    });
    const cleanProductUpdates = (u) => ({
        ...u,
        ...(u.price !== undefined ? { price: Math.max(0, Number(u.price) || 0) } : {}),
        ...(u.stock !== undefined ? { stock: Math.max(0, Math.floor(Number(u.stock) || 0)) } : {}),
        ...(u.sizes ? { sizes: u.sizes.map(s => ({ ...s, price: Math.max(0, Number(s.price) || 0), stock: Math.max(0, Math.floor(Number(s.stock) || 0)) })) } : {}),
    });
    const addProduct = useCallback((p) => { localEditRef.current = true; setProducts(prev => [...prev, cleanProduct(p)]); showToast('Product added'); }, [showToast]);
    const updateProduct = useCallback((id, updates) => { localEditRef.current = true; setProducts(prev => prev.map(p => p.id === id ? { ...p, ...cleanProductUpdates(updates) } : p)); showToast('Product updated'); }, [showToast]);
    const deleteProduct = useCallback((id) => { localEditRef.current = true; setProducts(prev => prev.filter(p => p.id !== id)); showToast('Product deleted'); }, [showToast]);
    const toggleProduct = useCallback((id) => { localEditRef.current = true; setProducts(prev => prev.map(p => p.id === id ? { ...p, enabled: !p.enabled } : p)); }, []);
    const addCategory = useCallback((c) => { localEditRef.current = true; setCategories(prev => [...prev, c]); showToast('Category added'); }, [showToast]);
    const updateCategory = useCallback((id, updates) => { localEditRef.current = true; setCategories(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c)); showToast('Category updated'); }, [showToast]);
    const deleteCategory = useCallback((id) => { localEditRef.current = true; setCategories(prev => prev.filter(c => c.id !== id)); showToast('Category deleted'); }, [showToast]);
    const toggleCategory = useCallback((id) => { localEditRef.current = true; setCategories(prev => prev.map(c => c.id === id ? { ...c, enabled: c.enabled === false ? true : false } : c)); }, []);
    const addAchievement = useCallback((a) => { localEditRef.current = true; setAchievements(prev => [a, ...prev]); showToast('Added to gallery'); }, [showToast]);
    const deleteAchievement = useCallback((id) => { localEditRef.current = true; setAchievements(prev => prev.filter(a => a.id !== id)); showToast('Removed'); }, [showToast]);
    const addToCart = useCallback((product, quantity, selectedSize) => {
        const qty = Math.max(1, Math.floor(quantity) || 1);
        // BUILD 95 fix: adding the same item again (Add to Cart twice, or Buy
        // Now after Add to Cart) summed past stock — only the drawer +/- was
        // capped. Cap the combined line at the product/size stock here.
        const sizeData = selectedSize && product.sizes ? product.sizes.find(s => s.size === selectedSize) : undefined;
        const maxStock = sizeData ? sizeData.stock : product.stock;
        const cap = (n) => (Number.isFinite(maxStock) && maxStock > 0 ? Math.min(n, maxStock) : n);
        setCart(prev => {
            const ex = prev.find(i => i.product.id === product.id && i.selectedSize === selectedSize);
            if (ex)
                return prev.map(i => i.product.id === product.id && i.selectedSize === selectedSize ? { ...i, quantity: cap(i.quantity + qty) } : i);
            return [...prev, { product, quantity: cap(qty), selectedSize }];
        });
        showToast(`Added "${product.name}" to cart`);
    }, [showToast]);
    const removeFromCart = useCallback((productId, selectedSize) => {
        setCart(prev => prev.filter(i => !(i.product.id === productId && i.selectedSize === selectedSize)));
    }, []);
    const updateCartQuantity = useCallback((productId, quantity, selectedSize) => {
        if (quantity <= 0) {
            removeFromCart(productId, selectedSize);
            return;
        }
        // BUILD 77 audit fix: the drawer +/- buttons had no stock cap, so a
        // cart quantity could exceed stock even though product cards cap adds.
        setCart(prev => prev.map(i => {
            if (i.product.id !== productId || i.selectedSize !== selectedSize)
                return i;
            const sizeData = selectedSize && i.product.sizes ? i.product.sizes.find(s => s.size === selectedSize) : undefined;
            const maxStock = sizeData ? sizeData.stock : i.product.stock;
            return { ...i, quantity: maxStock > 0 ? Math.min(quantity, maxStock) : quantity };
        }));
    }, [removeFromCart]);
    const cartTotal = cart.reduce((t, item) => {
        let price = item.product.price;
        if (item.selectedSize && item.product.sizes) {
            const s = item.product.sizes.find(sz => sz.size === item.selectedSize);
            if (s)
                price = s.price;
        }
        return t + price * item.quantity;
    }, 0);
    const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
    const clearCart = useCallback(() => { setCart([]); save('hsn_cart', []); }, []);
    const placeOrder = useCallback(async (data) => {
        // BUILD 84: try the Node backend first — it re-prices from the server's
        // own product list and saves to Postgres. Any failure falls back to the
        // current browser-direct path, so checkout works before the backend is
        // configured (service key + orders table are dashboard steps).
        let orderId;
        let items = data.items;
        let total = data.total;
        const api = await createOrderViaApi({
            items: data.items.map(i => ({ productId: i.product.id, size: i.selectedSize, quantity: i.quantity })),
            customer: data.customer,
            paymentMode: data.paymentMode,
            deliveryNote: data.deliveryNote,
            deliveryLocation: data.deliveryLocation,
            deliveryMethod: data.deliveryMethod,
        });
        // BUILD 95 fix: the server answered but REFUSED the order (bad
        // quantity, out of stock, invalid details, rate limit). That used to
        // look like "backend offline" and silently fell back to the
        // browser-direct save — skipping the server checks. Stop and show
        // the server's message instead.
        if (api && api.rejected) {
            throw new Error(api.error || 'Could not place the order. Please try again.');
        }
        if (api) {
            orderId = api.orderId;
            total = api.total;
            // Use the server-verified prices in the local copy too, so the order
            // on this device matches the one saved in Postgres.
            items = data.items.map(item => {
                const priced = api.items.find(p => p.productId === item.product.id && (p.size || undefined) === (item.selectedSize || undefined));
                if (!priced)
                    return item;
                const product = { ...item.product };
                if (priced.size && product.sizes) {
                    product.sizes = product.sizes.map(s => (s.size === priced.size ? { ...s, price: priced.unitPrice } : s));
                }
                else {
                    product.price = priced.unitPrice;
                }
                return { ...item, product };
            });
        }
        else {
            orderId = generateOrderId();
        }
        const order = {
            ...data, items, total, id: `order-${Date.now()}`, orderId, date: new Date().toISOString(),
            status: 'placed', timeline: [{ status: 'placed', date: new Date().toISOString() }],
        };
        setOrders(prev => { const u = [order, ...prev]; save('hsn_orders', u); return u; });
        // Server already saved it when the API answered; only write direct when
        // the backend did not (its Postgres insert is a no-op without the table).
        if (!api)
            void insertOrderDb(order);
        const n = {
            id: `notif-${Date.now()}`, title: `New Order: ${orderId}`,
            content: `${data.customer.name} placed an order of Rs.${total.toLocaleString('en-IN')}`,
            type: 'order', active: true, read: false, createdAt: new Date().toISOString(),
        };
        setNotifications(prev => { const u = [n, ...prev]; save('hsn_notifications', u); return u; });
        setCustomers(prev => {
            const existing = prev.find(c => c.mobile === data.customer.mobile);
            if (existing) {
                const updated = prev.map(c => c.mobile === data.customer.mobile ? {
                    ...c, name: data.customer.name, email: data.customer.email || c.email,
                    totalOrders: c.totalOrders + 1, totalSpending: c.totalSpending + total, lastOrder: new Date().toISOString(),
                } : c);
                save('hsn_customers', updated);
                return updated;
            }
            const nc = {
                id: `cust-${Date.now()}`, name: data.customer.name, mobile: data.customer.mobile,
                email: data.customer.email || '', totalOrders: 1, totalSpending: total,
                lastOrder: new Date().toISOString(), createdAt: new Date().toISOString(),
                addresses: [{ address: data.customer.address, village: data.customer.village, mandal: data.customer.mandal, pincode: data.customer.pincode }],
            };
            const u = [...prev, nc];
            save('hsn_customers', u);
            return u;
        });
        clearCart();
        showToast(`Order ${orderId} placed successfully!`);
        // BUILD 96: when the server saved the order (Postgres), do NOT push this
        // visitor's whole snapshot to the PUBLIC site-content.json — that put
        // the customer's name/phone/address in a world-readable file and could
        // overwrite the owner's newer prices with this visitor's stale copy.
        // The legacy push stays only while the backend is not configured, so
        // orders still reach the owner until the dashboard steps are done.
        if (!api)
            localEditRef.current = true;
        return orderId; // BUILD 65: Checkout uses this id, instead of computing
        // its own from the counter — the two could drift and the success page
        // would then open an order that does not exist.
    }, [clearCart, showToast]);
    /** Owner review: set the final delivery charge after seeing the shared location. */
    const setOrderFinalDeliveryCharge = useCallback((orderId, charge) => {
        if (!Number.isFinite(charge) || charge < 0) {
            showToast('Delivery charge cannot be negative', 'error');
            return;
        }
        localEditRef.current = true;
        let dbOrder;
        setOrders(prev => {
            const u = prev.map(o => {
                if (o.orderId !== orderId)
                    return o;
                const updated = { ...o, finalDeliveryCharge: charge };
                dbOrder = updated;
                return updated;
            });
            save('hsn_orders', u);
            return u;
        });
        if (dbOrder)
            void updateOrderDb(dbOrder);
        showToast(`Final delivery charge saved for ${orderId}`);
    }, [showToast]);
    const updateOrderStatus = useCallback((orderId, status, note) => {
        // BUG FIX (was: status changes never left this device): unlike
        // deleteOrder / setOrderFinalDeliveryCharge, this never set
        // localEditRef, so the cloud-push effect below skipped it and the
        // customer on another device never saw the new status. Setting the
        // flag makes the change push to the shared cloud copy, which the
        // customer's device polls every 10s (and on focus).
        localEditRef.current = true;
        let dbOrder;
        setOrders(prev => {
            const updated = prev.map(o => {
                if (o.orderId !== orderId)
                    return o;
                const changed = { ...o, status, timeline: [...o.timeline, { status, date: new Date().toISOString(), note }] };
                dbOrder = changed;
                return changed;
            });
            save('hsn_orders', updated);
            return updated;
        });
        if (dbOrder)
            void updateOrderDb(dbOrder);
        showToast(`Order ${orderId} updated to ${ORDER_STATUSES.find(s => s.key === status)?.label || status}`);
    }, [showToast]);
    const deleteOrder = useCallback((orderId) => {
        localEditRef.current = true; // propagate the deletion to the cloud snapshot
        deletedOrderIdsRef.current = new Set([...deletedOrderIdsRef.current, orderId]);
        setOrders(prev => {
            const u = prev.filter(o => o.orderId !== orderId);
            save('hsn_orders', u);
            return u;
        });
        void deleteOrderDb(orderId);
        showToast('Order deleted — removing from all devices…');
    }, [showToast]);
    const deleteCustomer = useCallback((customerId) => { setCustomers(prev => { const u = prev.filter(c => c.id !== customerId); save('hsn_customers', u); return u; }); showToast('Customer deleted'); }, [showToast]);
    // QR scans land here from arbitrary scanner apps: match the order ID
    // tolerantly (trim, case-insensitive, URL-decoded) so the correct order
    // always opens.
    const getOrderById = useCallback((orderId) => {
        const raw = (orderId || '').trim();
        if (!raw)
            return undefined;
        let wanted = raw.toLowerCase();
        try {
            wanted = decodeURIComponent(wanted);
        }
        catch { /* keep raw */ }
        return orders.find(o => o.orderId.toLowerCase() === wanted || o.id.toLowerCase() === wanted);
    }, [orders]);
    /** Actively re-fetch the shared cloud copy so QR deep-links can load orders missing on this device. */
    const refreshFromCloud = useCallback(async () => {
        if (!isCloudConfigured())
            return;
        await applyDbOrders();
        const { content, fromCloud } = await pullRemoteContent();
        if (!fromCloud || !content)
            return;
        const raw = JSON.stringify(content);
        if (raw !== lastPulledRawRef.current)
            applyCloudSnapshot(content, raw);
    }, [applyCloudSnapshot, applyDbOrders]);
    const addTransportZone = useCallback((z) => { localEditRef.current = true; setTransportZones(prev => [...prev, z]); showToast('Zone added'); }, [showToast]);
    const updateTransportZone = useCallback((id, updates) => { localEditRef.current = true; setTransportZones(prev => prev.map(z => z.id === id ? { ...z, ...updates } : z)); showToast('Zone updated'); }, [showToast]);
    const deleteTransportZone = useCallback((id) => { localEditRef.current = true; setTransportZones(prev => prev.filter(z => z.id !== id)); showToast('Zone deleted'); }, [showToast]);
    const updateMarketPrices = useCallback((prices) => { localEditRef.current = true; setMarketPrices({ cement: prices.cement, steel: prices.steel, updatedAt: new Date().toISOString() }); showToast('Market prices updated'); }, [showToast]);
    const addContentBlock = useCallback((b) => { localEditRef.current = true; setContentBlocks(prev => [...prev, b]); showToast('Content added'); }, [showToast]);
    const updateContentBlock = useCallback((id, updates) => { localEditRef.current = true; setContentBlocks(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b)); showToast('Content updated'); }, [showToast]);
    const deleteContentBlock = useCallback((id) => { localEditRef.current = true; setContentBlocks(prev => prev.filter(b => b.id !== id)); showToast('Content deleted'); }, [showToast]);
    const toggleContentBlock = useCallback((id) => { localEditRef.current = true; setContentBlocks(prev => prev.map(b => b.id === id ? { ...b, active: !b.active } : b)); }, []);
    /* Every notification mutation below sets localEditRef, so the cloud-push
       effect actually ships the change; without it the edit stopped at this
       device (the old behaviour for edit / hide / delete / mark-read). Each one
       also stamps `updatedAt`, which is what lets other devices pick the newer
       copy instead of keeping their stale one. */
    const addNotification = useCallback((n) => {
        localEditRef.current = true; // notifications sync to the cloud for every device
        const fresh = { ...n, updatedAt: n.updatedAt || new Date().toISOString() };
        setNotifications(prev => { const u = [fresh, ...prev]; save('hsn_notifications', u); return u; });
    }, []);
    const updateNotification = useCallback((id, updates) => {
        localEditRef.current = true;
        setNotifications(prev => {
            const u = prev.map(n => n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n);
            save('hsn_notifications', u);
            return u;
        });
        showToast('Notification updated');
    }, [showToast]);
    const deleteNotification = useCallback((id) => {
        localEditRef.current = true;
        deletedNotificationIdsRef.current.add(id); // tombstone so no device resurrects it
        setNotifications(prev => { const u = prev.filter(n => n.id !== id); save('hsn_notifications', u); return u; });
        showToast('Notification deleted');
    }, [showToast]);
    const markNotificationRead = useCallback((id) => {
        localEditRef.current = true;
        setNotifications(prev => {
            // Do not stamp `updatedAt` on read: that would let a read flag beat a
            // newer edit made on another device. `readAt` keeps them independent.
            const u = prev.map(n => n.id === id ? { ...n, read: true } : n);
            save('hsn_notifications', u);
            return u;
        });
    }, []);
    const clearNotifications = useCallback(() => {
        localEditRef.current = true;
        setNotifications(prev => { const u = prev.map(n => ({ ...n, read: true })); save('hsn_notifications', u); return u; });
    }, []);
    // Public popup bookkeeping, per device only.
    const isNotificationSeen = useCallback((n) => seenNotificationKeys.includes(notifSeenKey(n)), [seenNotificationKeys]);
    const markNotificationSeen = useCallback((n) => {
        const key = notifSeenKey(n);
        setSeenNotificationKeys(prev => (prev.includes(key) ? prev : [...prev, key]));
    }, []);
    const updateSiteContent = useCallback((updates) => {
        // Mark every state change from this call (including async compression
        // follow-ups) as a genuine local edit so the final state is pushed to cloud.
        localEditRef.current = true;
        // Compress raw image uploads so localStorage never overflows — large 8K PNGs
        // stored raw silently break persistence across browsers.
        const compress = async (dataUrl) => {
            // Already small enough (e.g. pre-compressed at upload) — keep as-is.
            if (dataUrl.length < 400 * 1024)
                return dataUrl;
            try {
                const res = await fetch(dataUrl);
                const blob = await res.blob();
                const compressed = await compressImageFile(new File([blob], 'img', { type: blob.type || 'image/png' }));
                return compressed || dataUrl;
            }
            catch {
                return dataUrl;
            }
        };
        const pending = [];
        if (typeof updates.heroImage === 'string' && updates.heroImage.startsWith('data:image/')) {
            const orig = updates.heroImage;
            pending.push(compress(orig).then(c => { if (c !== orig) {
                localEditRef.current = true;
                setSiteContent(p => ({ ...p, heroImage: c }));
            } }));
        }
        if (typeof updates.splashImage === 'string' && updates.splashImage.startsWith('data:image/')) {
            const orig = updates.splashImage;
            pending.push(compress(orig).then(c => { if (c !== orig) {
                localEditRef.current = true;
                setSiteContent(p => ({ ...p, splashImage: c }));
            } }));
        }
        if (updates.frontPageImages?.some(i => typeof i === 'string' && i.startsWith('data:image/'))) {
            Promise.all(updates.frontPageImages.map(async (i) => {
                if (typeof i === 'string' && i.startsWith('data:image/')) {
                    const c = await compress(i);
                    return c;
                }
                return i;
            })).then(arr => { localEditRef.current = true; setSiteContent(p => ({ ...p, frontPageImages: arr })); });
        }
        if (updates.splashMobileImages?.some(i => typeof i === 'string' && i.startsWith('data:image/'))) {
            Promise.all(updates.splashMobileImages.map(async (i) => {
                if (typeof i === 'string' && i.startsWith('data:image/')) {
                    const c = await compress(i);
                    return c;
                }
                return i;
            })).then(arr => { localEditRef.current = true; setSiteContent(p => ({ ...p, splashMobileImages: arr })); });
        }
        if (updates.splashLaptopImages?.some(i => typeof i === 'string' && i.startsWith('data:image/'))) {
            Promise.all(updates.splashLaptopImages.map(async (i) => {
                if (typeof i === 'string' && i.startsWith('data:image/')) {
                    const c = await compress(i);
                    return c;
                }
                return i;
            })).then(arr => { localEditRef.current = true; setSiteContent(p => ({ ...p, splashLaptopImages: arr })); });
        }
        setSiteContent(prev => ({ ...prev, ...updates }));
        Promise.all(pending).catch(() => { });
        showToast('Site content updated');
    }, [showToast]);
    const updateTermsContent = useCallback((id, content) => { localEditRef.current = true; setTermsContent(prev => prev.map(t => t.id === id ? { ...t, content, lastUpdated: new Date().toISOString() } : t)); showToast('Terms updated'); }, [showToast]);
    const updateSiteSettings = useCallback((updates) => { localEditRef.current = true; setSiteSettings(prev => ({ ...prev, ...updates })); showToast('Settings updated'); }, [showToast]);
    // Restore a Supabase Auth admin session on load, and follow sign-in /
    // sign-out events. This runs once; the session itself is stored by
    // Supabase as a signed JWT, not as a flag this app trusts on sight.
    useEffect(() => {
        try {
            localStorage.removeItem('hsn_admin');
            localStorage.removeItem('hsn_admin_password');
            localStorage.removeItem('hsn_admin_password_hash');
        }
        catch { /* storage unavailable */ }
        let cancelled = false;
        void getAdminSessionEmail().then(email => {
            if (cancelled)
                return;
            if (email) {
                setIsAdmin(true);
                if (window.location.pathname === '/manage-portal-9f3a')
                    setPage('admin');
            }
        });
        const client = getSupabaseClient();
        const sub = client?.auth.onAuthStateChange((event, session) => {
            if (cancelled)
                return;
            const email = session?.user?.email;
            // BUILD 98: a Google sign-in with any account other than the
            // admin's is signed straight back out (no session is kept).
            if (session && !isAdminEmail(email)) {
                setIsAdmin(false);
                void signOutAdmin();
                showToast('Only the admin Google account can sign in here.', 'error');
                return;
            }
            setIsAdmin(isAdminEmail(email));
            if (event === 'SIGNED_IN' && isAdminEmail(email) && window.location.pathname === '/manage-portal-9f3a')
                setPage('admin');
        });
        return () => {
            cancelled = true;
            sub?.data.subscription.unsubscribe();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const loginAdmin = useCallback(async (email, password) => {
        const err = await signInAdmin(email, password);
        if (!err) {
            setIsAdmin(true);
            showToast('Admin authenticated');
            return null;
        }
        showToast(err, 'error');
        return err;
    }, [showToast]);
    const logoutAdmin = useCallback(() => {
        void signOutAdmin();
        setIsAdmin(false);
        showToast('Logged out');
    }, [showToast]);
    return (_jsx(AppContext.Provider, { value: {
            currentPage, setPage, trackingOrderId, selectedProductId, setSelectedProductId, productCategoryFilter, setProductCategoryFilter,
            products, addProduct, updateProduct, deleteProduct, toggleProduct,
            categories, addCategory, updateCategory, deleteCategory, toggleCategory, brands,
            cart, addToCart, removeFromCart, updateCartQuantity, cartTotal, cartCount, clearCart,
            orders, placeOrder, setOrderFinalDeliveryCharge, updateOrderStatus, deleteOrder, getOrderById, refreshFromCloud,
            customers, deleteCustomer, transportZones, addTransportZone, updateTransportZone, deleteTransportZone,
            marketPrices, updateMarketPrices,
            achievements, addAchievement, deleteAchievement,
            contentBlocks, addContentBlock, updateContentBlock, deleteContentBlock, toggleContentBlock,
            notifications, addNotification, updateNotification, deleteNotification, markNotificationRead, clearNotifications,
            isNotificationSeen, markNotificationSeen, banners,
            siteContent, updateSiteContent, termsContent, updateTermsContent,
            siteSettings, updateSiteSettings,
            isAdmin, loginAdmin, logoutAdmin, adminPage, setAdminPage,
            toasts, showToast, splashDismissed, dismissSplash,
            launchingSoon, setLaunchingSoon, cloudSynced,
            launchDateTime, setLaunchDateTime,
            maintenanceMode, setMaintenanceMode,
            maintenanceMessage, setMaintenanceMessage,
        }, children: children }));
}
export function useApp() {
    const ctx = useContext(AppContext);
    if (!ctx)
        throw new Error('useApp must be used within AppProvider');
    return ctx;
}
