// BUILD 101 checks: premium footer has the required details and real links.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const f = fs.readFileSync(new URL('../src/components/Footer.js', import.meta.url), 'utf8');
for (const s of ["tel:+917989494779", "https://wa.me/919179173040", "+91 79894 94779", "+91 91791 73040",
  "7:00 AM – 7:00 PM Daily (12 Hours)", "100% Factory Certified Genuine Quality", "/windows-h-logo.png",
  "All Rights Reserved. Kalikiri, AP.", "go('terms')", "go('privacy')", "order-tracking"]) assert.ok(f.includes(s), 'footer missing ' + s);
for (const c of ['Cement', 'TMT Steel Bars', 'Cutting Blades & Discs', 'Binding Wire', 'Nails & Fasteners', 'Pipes & Fittings']) assert.ok(f.includes(`'${c}'`), 'category ' + c);
const data = fs.readFileSync(new URL('../src/data.js', import.meta.url), 'utf8');
for (const c of ['Cement', 'TMT Steel Bars', 'Cutting Blades & Discs', 'Binding Wire', 'Nails & Fasteners', 'Pipes & Fittings']) assert.ok(data.includes(`name: '${c}'`), 'category exists in data: ' + c);
assert.ok(fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8').includes("'hsn-pwa-v69'"));
console.log('BUILD 101 checks passed.');
