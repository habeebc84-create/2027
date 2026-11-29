// BUILD 100 checks: cart drawer and checkout share one charge rule (and it
// matches the server's), store pickup needs no site address, the zone list
// comes from one helper, /privacy is in the sitemap, 404 route exists.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { handlingChargeFor, deliveryZones } from '../src/lib/delivery.js';
import { computeCharges } from '../api/_lib/server.js';
import { validCustomer } from '../api/orders.js';
import { displayPhone } from '../src/lib/phone.js';

const cart = [
  { product: { type: 'cement' }, quantity: 3 },
  { product: { type: 'steel' }, quantity: 2 },
  { product: { type: 'wire' }, quantity: 1 },
  { product: { type: 'hardware' }, quantity: 4 },
];
assert.equal(handlingChargeFor(cart), 3 * 5 + 2 * 20 + 1 * 20);
const priced = cart.map(i => ({ type: i.product.type, quantity: i.quantity }));
const zones = [
  { name: 'Yard', charge: 0, enabled: true },
  { name: 'Town', charge: 500, enabled: true },
  { name: 'Off', charge: 900, enabled: false },
];
assert.equal(computeCharges(priced, 'Town', 'delivery', zones).charges.handlingCharge, handlingChargeFor(cart), 'client and server handling must agree');
assert.deepEqual(deliveryZones(zones).map(z => z.name), ['Town']);

const base = { name: 'Test', mobile: '9876543210', address: '', landmark: '' };
assert.equal(validCustomer(base, 'pickup'), null, 'pickup needs no address/landmark');
assert.ok(validCustomer(base, 'delivery'), 'site delivery still needs an address');
assert.equal(validCustomer({ ...base, address: 'Site 1', landmark: 'Tank' }, 'delivery'), null);

assert.equal(displayPhone('7989494779'), '+91 79894 94779');
assert.equal(displayPhone('+91 9179173040'), '+91 91791 73040');

const sm = fs.readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
assert.ok(sm.includes('/privacy</loc>'));
const app = fs.readFileSync(new URL('../src/App.js', import.meta.url), 'utf8');
assert.ok(app.includes("'not-found'") && app.includes("case 'privacy'"));
const drawer = fs.readFileSync(new URL('../src/components/CartDrawer.js', import.meta.url), 'utf8');
assert.ok(!drawer.includes('children: "FREE (Kalikiri Zone)"'), 'drawer must not promise free delivery');
const sw = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
assert.ok(sw.includes("'hsn-pwa-v68'"));
console.log('BUILD 100 checks passed.');
