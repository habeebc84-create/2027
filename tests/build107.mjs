// BUILD 107: phone-only liquid-glass tab bar essentials.
import assert from 'node:assert';
import fs from 'node:fs';
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const bar = read('src/components/GlassTabBar.js');
const dock = read('src/components/FloatingBottomNav.js');
const css = read('src/index.css');
// Six tabs with the right labels, in order.
const labels = [...bar.matchAll(/\{ label: '([^']+)', (?:short: '[^']+', )?page: '([^']+)'/g)].map(m => `${m[1]}:${m[2]}`);
assert.deepStrictEqual(labels, ['Home:home', 'Products:products', 'Services:services', 'Gallery:gallery', 'Contact:contact', 'Track Order:order-tracking']);
// Real buttons with aria-current on the active tab.
assert.ok(bar.includes('type: "button"') && bar.includes('"aria-current": isActive ? \'page\' : undefined'));
// Phones only: the glass bar is used under 640px, the old dock otherwise.
assert.ok(dock.includes("'(max-width: 639.98px)'") && dock.includes('isPhone ? _jsx("div", { className: "gtb-shell"'));
assert.ok(dock.includes('className: "dock-glass'), 'tablet dock kept');
// WebGL with a CSS fallback (no WebGL or context lost).
assert.ok(bar.includes("getContext('webgl2'") && bar.includes("getContext('webgl'"));
assert.ok(bar.includes('webglcontextlost') && bar.includes('setUseGL(false)'));
assert.ok(bar.includes("'gtb-css'") && css.includes('.gtb-css-bead'));
// DPR capped at 2; no autoplay loop.
assert.ok(bar.includes('Math.min(2, window.devicePixelRatio'));
assert.ok(!/setInterval|__render|\?rec/.test(bar), 'no demo loop or recorder');
// Reduced motion: static bead, no label/stroke animation.
assert.ok(bar.includes('reduceMotion') && dock.includes('reduceMotion: !!shouldReduceMotion'));
const rm = css.slice(css.indexOf('BUILD 107'));
assert.ok(/@media \(prefers-reduced-motion: reduce\) \{\s*\.gtb-label, \.gtb-draw svg \* \{ animation: none !important; \}/.test(rm));
console.log('BUILD 107 checks passed.');
