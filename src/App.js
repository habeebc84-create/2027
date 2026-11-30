import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React, { useState, useEffect, lazy, Suspense } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { trackVisit } from './lib/visitTracking';
import CartDrawer from './components/CartDrawer';
import ToastContainer from './components/Toast';
import NotificationPopup from './components/NotificationPopup';
import FloatingButtons from './components/FloatingButtons';
import FloatingBottomNav from './components/FloatingBottomNav';
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Services from './pages/Services';
import Gallery from './pages/Gallery';
import Contact from './pages/Contact';
import Checkout from './pages/Checkout';
import OrderSuccess from './pages/OrderSuccess';
import OrderTracking from './pages/OrderTracking';
// BUILD 94 perf: the admin portal is only ever opened by the owner, so its
// code (dashboard, login, admin background) is split into its own chunk and
// downloaded only when /manage-portal-9f3a is opened — visitors no longer
// download it with the shop.
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const adminFallback = _jsx("div", { role: "status", style: { minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#DDE3E8', fontWeight: 700 }, children: "Loading admin portal\u2026" });
const withAdminSuspense = (el) => _jsx(Suspense, { fallback: adminFallback, children: el });
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import NotFound from './pages/NotFound';
import WelcomeGate from './pages/WelcomeGate';
import Splash from './components/Splash';
import LaunchingSoon from './components/LaunchingSoon';
import Maintenance from './components/Maintenance';
import { isLaunchPending, parseLaunchTime } from './lib/launch';
import ThemeAmbient from './components/ThemeAmbient';
function getPageFromPath(path, isAdmin) {
    // Normalise scanner-app quirks: trailing slashes and URL-encoded IDs.
    const clean = path.replace(/\/+$/, '');
    const decode = (s) => { try {
        return decodeURIComponent(s);
    }
    catch {
        return s;
    } };
    if (clean === '/manage-portal-9f3a')
        return { page: isAdmin ? 'admin' : 'admin-login' };
    if (clean.startsWith('/product/'))
        return { page: 'product-detail' };
    if (clean.startsWith('/order-success/'))
        return { page: 'order-success', orderId: decode(clean.replace('/order-success/', '')) };
    if (clean.startsWith('/track-order/'))
        return { page: 'order-tracking', orderId: decode(clean.replace('/track-order/', '')) };
    const routeMap = {
        '/': 'home', '/splash': 'splash', '/products': 'products', '/services': 'services',
        '/gallery': 'gallery', '/contact': 'contact',
        '/checkout': 'checkout', '/terms': 'terms', '/privacy': 'privacy', '/track-order': 'order-tracking',
        // setPage('product-detail') / ('order-success') without an id leave a bare path; reloads land somewhere sensible.
        '/product': 'products', '/order-success': 'home',
    };
    // BUILD 100: unknown paths (/about, /offers, /cart, typos) get a real
    // 404 page instead of silently showing the splash / home screen.
    if (clean === '' || clean === '/index.html')
        return { page: 'home' };
    return { page: routeMap[clean] || routeMap[path] || 'not-found' };
}
// QR scans and shared invoice links (/track-order/<id>, /order-success/<id>,
// legacy ?track=<id>) must open the order page immediately — never gated
// behind the splash screen. BUILD 65 audit fix: the same applies to any
// shared page link (/products, /services, ...). Before this, opening such a
// link showed only the splash, and Enter sent the visitor to Home instead
// of the page they were sent — the shared link effectively did not work.
// Home (/) and /splash still show the splash as before.
// BUILD 95: product links are /product/<id> (decoded, trailing slash ignored).
function productIdFromPath(path) {
    const raw = path.replace(/\/+$/, '').replace('/product/', '');
    try {
        return decodeURIComponent(raw);
    }
    catch {
        return raw;
    }
}
function isOrderDeepLink() {
    if (new URLSearchParams(window.location.search).has('track'))
        return true;
    if (/^\/(track-order|order-success|product)\/.+/.test(window.location.pathname))
        return true;
    const clean = window.location.pathname.replace(/\/+$/, '');
    if (['/product', '/products', '/services', '/gallery', '/contact', '/checkout', '/terms', '/privacy', '/track-order'].includes(clean))
        return true;
    // An unknown path shows the 404 page directly (not the splash).
    return clean !== '' && clean !== '/splash' && clean !== '/manage-portal-9f3a' && getPageFromPath(window.location.pathname, false).page === 'not-found';
}
// If anything in the app content throws, React would otherwise unmount
// the whole app and leave only the page background (a blank gradient)
// with no text and no way forward. Catch it here, show what went wrong
// and a way back, instead of a blank screen.
class PageErrorBoundary extends React.Component {
    state = { failed: false, message: '' };
    static getDerivedStateFromError(error) {
        return { failed: true, message: error instanceof Error ? error.message : String(error) };
    }
    render() {
        if (this.state.failed) {
            return (_jsxs("div", { style: { minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, textAlign: 'center' }, children: [_jsx("h1", { style: { fontSize: 20, fontWeight: 800, color: '#fff' }, children: "Something went wrong on this page" }), this.state.message && (_jsx("p", { style: { color: '#DDE3E8', maxWidth: 520, fontSize: 13, wordBreak: 'break-word' }, children: this.state.message })), _jsx("p", { style: { color: '#DDE3E8', maxWidth: 420 }, children: "Your cart and orders are safe \u2014 go back to the home page or reload." }), _jsxs("div", { style: { display: 'flex', gap: 12 }, children: [_jsx("button", { type: "button", onClick: () => { this.setState({ failed: false, message: '' }); window.location.href = '/'; }, style: { background: '#DDE3E8', color: '#000', fontWeight: 800, padding: '12px 24px', borderRadius: 12, border: 'none', cursor: 'pointer' }, children: "Go to Home" }), _jsx("button", { type: "button", onClick: () => window.location.reload(), style: { background: '#34373B', color: '#fff', fontWeight: 800, padding: '12px 24px', borderRadius: 12, border: 'none', cursor: 'pointer' }, children: "Reload" })] })] }));
        }
        return this.props.children;
    }
}
function AppContent() {
    const { currentPage, splashDismissed, isAdmin, setPage, setSelectedProductId, setProductCategoryFilter, trackingOrderId, dismissSplash, launchingSoon, setLaunchingSoon, launchDateTime, maintenanceMode, setMaintenanceMode, maintenanceMessage, cloudSynced } = useApp();
    const [cartOpen, setCartOpen] = useState(false);
    const [globalError, setGlobalError] = useState(null);
    useEffect(() => {
        const onError = (e) => setGlobalError(e.message || 'Unknown error');
        const onReject = (e) => setGlobalError(e.reason instanceof Error ? e.reason.message : String(e.reason));
        window.addEventListener('error', onError);
        window.addEventListener('unhandledrejection', onReject);
        return () => { window.removeEventListener('error', onError); window.removeEventListener('unhandledrejection', onReject); };
    }, []);
    // Visitor Intelligence: one anonymous page view per page the visitor
    // opens. The admin's own panel and login are never counted.
    useEffect(() => {
        if (currentPage === 'admin' || currentPage === 'admin-login') return;
        trackVisit(currentPage);
    }, [currentPage]);
    // BUILD 97 SEO/a11y: every page used the same <title> and a canonical
    // link pointing at the home page, which tells search engines that
    // /products, /services etc. are duplicates of Home. Give each public page
    // its own title + canonical; private/order pages keep the home canonical
    // and are never listed in the sitemap.
    useEffect(() => {
        const SITE = 'HSN CEMENT & STEEL';
        const ORIGIN = 'https://hsncementandsteel-sigma.vercel.app';
        const titles = {
            home: SITE, splash: SITE, products: 'Products | ' + SITE, 'product-detail': 'Product | ' + SITE,
            services: 'Services | ' + SITE, gallery: 'Gallery | ' + SITE, contact: 'Contact | ' + SITE,
            checkout: 'Checkout | ' + SITE, terms: 'Terms & Conditions | ' + SITE,
            privacy: 'Privacy Policy | ' + SITE, 'not-found': 'Page not found | ' + SITE,
            'order-tracking': 'Track Order | ' + SITE, 'order-success': 'Order Placed | ' + SITE,
            admin: 'Admin | ' + SITE, 'admin-login': 'Admin | ' + SITE,
        };
        document.title = titles[currentPage] || SITE;
        const publicPaths = { products: '/products', services: '/services', gallery: '/gallery', contact: '/contact', terms: '/terms', privacy: '/privacy' };
        let href = ORIGIN + '/';
        if (publicPaths[currentPage]) href = ORIGIN + publicPaths[currentPage];
        else if (currentPage === 'product-detail' && /^\/product\/[^/]+\/?$/.test(window.location.pathname))
            href = ORIGIN + window.location.pathname.replace(/\/+$/, '');
        const link = document.querySelector('link[rel="canonical"]');
        if (link) link.setAttribute('href', href);
        // BUILD 100: the SPA rewrite answers unknown URLs with 200, so the
        // 404 view tells crawlers not to index it (soft-404 guard).
        let robots = document.querySelector('meta[name="robots"][data-hsn-404]');
        if (currentPage === 'not-found') {
            if (!robots) {
                robots = document.createElement('meta');
                robots.setAttribute('name', 'robots');
                robots.setAttribute('data-hsn-404', '1');
                document.head.appendChild(robots);
            }
            robots.setAttribute('content', 'noindex');
        } else if (robots) robots.remove();
    }, [currentPage]);
    const [successOrderId, setSuccessOrderId] = useState(null);
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const path = window.location.pathname;
        // If coming from HTML splash page with ?entered=1, auto-dismiss React splash and clean URL
        if (params.get('entered') === '1' && !splashDismissed) {
            dismissSplash();
            window.history.replaceState({}, '', window.location.pathname);
        }
        // QR deep link (?track=<orderId>): open that order's tracking directly,
        // then upgrade the URL to the pretty path.
        const trackParam = params.get('track');
        if (trackParam) {
            dismissSplash(); // skip the splash gate — QR scans land straight on tracking
            setPage('order-tracking', trackParam);
            window.history.replaceState({}, '', `/track-order/${encodeURIComponent(trackParam)}`);
            return;
        }
        // BUILD 95 fix: a shared page link (/products, /product/<id>, ...)
        // skips the splash on first paint, but the dismissal was never saved.
        // The moment the visitor opened a product (URL /product) the splash
        // check ran again and threw them back to the splash screen. Persist it.
        if (isOrderDeepLink())
            dismissSplash();
        const result = getPageFromPath(path, isAdmin);
        if (result.page === 'product-detail') {
            const productId = productIdFromPath(path);
            setSelectedProductId(productId);
            setPage('product-detail');
        }
        else if (result.page === 'order-success' && result.orderId) {
            dismissSplash(); // QR scans land straight on the order page
            setSuccessOrderId(result.orderId);
            setPage('order-success', result.orderId);
        }
        else if (result.page === 'order-tracking') {
            if (result.orderId)
                dismissSplash(); // QR scans land straight on tracking
            setPage('order-tracking', result.orderId);
        }
        else if (path !== '/') {
            setPage(result.page);
        }
    }, []); // eslint-disable-line
    useEffect(() => {
        const handlePopState = () => {
            const path = window.location.pathname;
            const result = getPageFromPath(path, isAdmin);
            if (result.page === 'product-detail') {
                const productId = productIdFromPath(path);
                setSelectedProductId(productId);
                setPage('product-detail');
            }
            else if (result.page === 'order-success' && result.orderId) {
                setSuccessOrderId(result.orderId);
                setPage('order-success', result.orderId);
            }
            else if (result.page === 'order-tracking') {
                // Passes undefined on plain /track-order so a stale QR order is cleared.
                setPage('order-tracking', result.orderId);
            }
            else {
                setPage(result.page);
            }
        };
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, [isAdmin, setPage, setSelectedProductId]);
    // Hooks must ALL run before the early Splash return below. The laptop
    // check used to live after that return, so the first render (splash)
    // ran fewer hooks than the render after dismissing — React then threw
    // 'Rendered more hooks than during the previous render' and unmounted
    // the whole app, leaving only the page background (blank gradient).
    // That is why deep links (no splash return) worked but Enter / ?entered=1
    // (splash first, then main content) always blanked.
    const [isLaptop, setIsLaptop] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches);
    useEffect(() => {
        const mq = window.matchMedia('(min-width: 1024px)');
        const update = () => setIsLaptop(mq.matches);
        mq.addEventListener('change', update);
        return () => mq.removeEventListener('change', update);
    }, []);
    const isLoginPage = window.location.pathname === '/manage-portal-9f3a';
    // First paint on a QR deep link skips the splash gate; the mount effect
    // persists the dismissal so navigating away never re-shows it either.
    const deepLink = !isLoginPage && isOrderDeepLink();
    // Launching-soon gate (BUILD 63): normal pages are covered by the full-page
    // poster and nothing behind it can be opened. The admin portal page is
    // never gated (otherwise the admin could not reach the remove switch),
    // and a signed-in admin on a normal page sees only a Remove button on
    // the poster itself. After launch day the gate switches itself off.
    const isAdminPage = currentPage === 'admin' || currentPage === 'admin-login' || isLoginPage;
    // Maintenance gate (BUILD 73): checked BEFORE the poster gate, so when
    // both are ON visitors see maintenance, not the poster. The admin
    // portal is never gated, and a signed-in admin sees only a button
    // on this page that turns maintenance off for everyone.
    // BUILD 80 security fix: poster / maintenance removal is admin-only
    // in depth, not just in the button's visibility — even if a page
    // somehow rendered the button for a visitor, the callback itself
    // refuses to change the flag without an admin session. The dashboard
    // switches are admin-only pages too (see the 'admin' case below).
    // BUILD 87: both gates wait for cloudSynced — before the first cloud
    // answer, first paint used LOCAL defaults (poster ON), so a fresh
    // visitor saw the poster for a few seconds before the cloud copy
    // (poster OFF) corrected it. If the pull fails (offline), synced is
    // still set and the gates fall back to the local values, as before.
    if (maintenanceMode && cloudSynced && !isAdminPage) {
        return (_jsx(PageErrorBoundary, { children: _jsx(Maintenance, { isAdmin: isAdmin, onTurnOff: () => { if (isAdmin)
                    setMaintenanceMode(false); }, message: maintenanceMessage }) }));
    }
    if (launchingSoon && isLaunchPending(parseLaunchTime(launchDateTime)) && cloudSynced && !isAdminPage) {
        return (_jsx(PageErrorBoundary, { children: _jsx(LaunchingSoon, { isAdmin: isAdmin, onRemove: () => { if (isAdmin)
                    setLaunchingSoon(false); }, launchDateTime: launchDateTime }) }));
    }
    if (!splashDismissed && !isLoginPage && !deepLink)
        return (_jsx(PageErrorBoundary, { children: _jsx(Splash, {}) }));
    const renderPage = () => {
        switch (currentPage) {
            case 'splash': return _jsx(Splash, {});
            case 'welcome-gate': return _jsx(WelcomeGate, { onContinue: () => setPage('home'), onNavigate: (page) => setPage(page), onShopCategory: (cat) => { setProductCategoryFilter(cat || 'All'); setPage('products'); }, onOpenProduct: (id) => { setSelectedProductId(id); setPage('product-detail'); window.history.replaceState({}, '', '/product/' + encodeURIComponent(id)); } });
            case 'home': return _jsx(Home, {});
            case 'products': return _jsx(Products, {});
            case 'product-detail': return _jsx(ProductDetail, { onCartClick: () => setCartOpen(true) });
            case 'services': return _jsx(Services, {});
            case 'gallery': return _jsx(Gallery, {});
            case 'contact': return _jsx(Contact, {});
            case 'checkout': return _jsx(Checkout, { onBackToCart: () => setCartOpen(true), onOrderSuccess: (id) => { setSuccessOrderId(id); setPage('order-success', id); } });
            case 'order-success': return _jsx(OrderSuccess, { orderId: successOrderId || '' });
            case 'order-tracking': return _jsx(OrderTracking, { initialOrderId: trackingOrderId }, trackingOrderId || 'manual');
            case 'admin-login': return withAdminSuspense(_jsx(AdminLogin, {}));
            case 'admin': return withAdminSuspense(isAdmin ? _jsx(AdminDashboard, {}) : _jsx(AdminLogin, {}));
            case 'terms': return _jsx(Terms, {});
            case 'privacy': return _jsx(Privacy, {});
            case 'not-found': return _jsx(NotFound, {});
            default: return _jsx(Home, {});
        }
    };
    const hideNavPages = ['checkout', 'admin-login', 'admin', 'product-detail', 'order-success', 'welcome-gate', 'splash'];
    const showNav = !hideNavPages.includes(currentPage);
    const showTopBar = currentPage === 'home' || (isLaptop && showNav);
    return (_jsx(PageErrorBoundary, { children: _jsxs("div", { className: "min-h-screen", children: [_jsx("a", { href: "#main-content", className: "skip-content", children: "Skip to main content" }), globalError && (_jsxs("div", { style: { position: 'fixed', top: 0, left: 0, right: 0, zIndex: 300, background: '#DDE3E8', color: '#060A08', padding: '10px 16px', fontSize: 13, display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }, children: [_jsxs("span", { style: { wordBreak: 'break-word' }, children: ["Site error: ", globalError] }), _jsxs("span", { style: { display: 'flex', gap: 8, flexShrink: 0 }, children: [_jsx("button", { type: "button", onClick: () => window.location.reload(), style: { background: '#fff', color: '#060A08', fontWeight: 800, padding: '6px 12px', borderRadius: 8, border: 'none', cursor: 'pointer' }, children: "Reload" }), _jsx("button", { type: "button", onClick: () => setGlobalError(null), style: { background: 'transparent', color: '#060A08', fontWeight: 800, padding: '6px 12px', borderRadius: 8, border: '1px solid #060A08', cursor: 'pointer' }, children: "Dismiss" })] })] })), _jsx(ThemeAmbient, {}), showTopBar && _jsx(Navbar, { onCartClick: () => setCartOpen(true) }), _jsx("main", { id: "main-content", tabIndex: -1, className: showTopBar ? 'pt-[92px]' : '', children: renderPage() }), (showNav || currentPage === 'checkout') && _jsx(Footer, {}), showNav && _jsx(FloatingButtons, { onCartClick: () => setCartOpen(true) }), showNav && !cartOpen && _jsx("div", { className: "lg:hidden", children: _jsx(ScrollAwareBottomNav, {}) }), _jsx(CartDrawer, { isOpen: cartOpen, onClose: () => setCartOpen(false), onProceedToCheckout: () => { setCartOpen(false); setPage('checkout'); } }), _jsx(ToastContainer, {}), !isAdmin && _jsx(NotificationPopup, {})] }) }));
}
function ScrollAwareBottomNav() {
    // Apple-style bottom bar, shown on every screen size (phone, tablet
    // and desktop). It hides while scrolling down so page content stays
    // unobstructed, and comes back once scrolling stops — like a native
    // app bar.
    const [visible, setVisible] = useState(true);
    useEffect(() => {
        let rafId = null;
        let lastY = window.scrollY;
        let scrollTimer = null;
        const handleScroll = () => {
            const y = window.scrollY;
            if (rafId !== null)
                cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(() => {
                rafId = null;
                lastY = window.scrollY;
            });
            if (scrollTimer)
                clearTimeout(scrollTimer);
            scrollTimer = setTimeout(() => {
                // Scrolling has effectively stopped.
                setVisible(true);
            }, 150);
            // Hide while moving downward; keep hidden if already hidden and the
            // user keeps moving downward.
            if (y > 4 && y > lastY) {
                setVisible(false);
            }
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', handleScroll);
            if (scrollTimer)
                clearTimeout(scrollTimer);
            if (rafId !== null)
                cancelAnimationFrame(rafId);
        };
    }, []);
    return (_jsx(FloatingBottomNav, { visible: visible }));
}
export default function App() {
    return (_jsx(AppProvider, { children: _jsx(AppContent, {}) }));
}
