/**
 * BUILD 100: one place for the delivery + handling rules the shop shows.
 *
 * The cart drawer used to say "Site Delivery Charge: FREE (Kalikiri Zone)"
 * and a total without handling, while checkout charged the zone fee plus
 * handling — so the drawer total and the checkout total never matched.
 * Both now use these helpers. The rules mirror the server's
 * (api/_lib/server.js computeCharges): handling Rs.5 per cement unit and
 * Rs.20 per steel / binding-wire unit; delivery is the chosen transport
 * zone's charge, 0 for store pickup.
 */
export const HANDLING_RULES_TEXT = 'Handling (loading & unloading): Rs.5 per cement bag, Rs.20 per steel / binding-wire unit.';
export const ZONE_STORAGE_KEY = 'hsn_checkout_zone';
export function handlingChargeFor(cart) {
    return (cart || []).reduce((acc, item) => {
        const type = item && item.product && item.product.type;
        if (type === 'cement')
            return acc + item.quantity * 5;
        if (type === 'steel' || type === 'wire')
            return acc + item.quantity * 20;
        return acc;
    }, 0);
}
/** Zones a customer can choose for site delivery (enabled, with a charge). */
export function deliveryZones(zones) {
    return (zones || []).filter(z => z && z.enabled !== false && Number(z.charge) > 0);
}
export function loadSavedZone() {
    try {
        return localStorage.getItem(ZONE_STORAGE_KEY) || '';
    }
    catch {
        return '';
    }
}
export function saveZone(name) {
    try {
        localStorage.setItem(ZONE_STORAGE_KEY, name || '');
    }
    catch { /* storage blocked: zone just isn't remembered */ }
}
/** The zone checkout will start on: the saved one if still offered, else the first. */
export function initialZone(zones) {
    const list = deliveryZones(zones);
    const saved = loadSavedZone();
    return list.find(z => z.name === saved) || list[0] || null;
}
