// BUILD 104: three-theme system essentials.
import assert from 'node:assert';
import fs from 'node:fs';
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const html = read('index.html');
const init = read('public/theme-init.js');
const css = read('src/index.css');
const theme = read('src/lib/theme.js');
const sw = read('src/components/ThemeSwitch.js');
// No flash: same-origin init script in <head>, before the app module.
const head = html.slice(0, html.indexOf('</head>'));
assert.ok(head.includes('<script src="/theme-init.js"></script>'), 'theme-init in head');
assert.ok(html.indexOf('/theme-init.js') < html.indexOf('/src/main.js'), 'init runs before React');
assert.ok(html.includes('data-theme="obsidian"'), 'html defaults to obsidian');
// Default + persistence key, only known values accepted.
assert.ok(init.includes("var theme = 'obsidian'"), 'default obsidian');
assert.ok(init.includes("getItem('hsn-theme')"), 'reads persisted key');
assert.ok(theme.includes("THEME_KEY = 'hsn-theme'") && theme.includes("DEFAULT_THEME = 'obsidian'"));
assert.ok(theme.includes('localStorage.setItem(THEME_KEY'), 'persists choice');
// All three themes defined, with the supplied colours.
for (const c of ['#08090B', '#151619', '#252830', '#E5EFF5', '#BCD4E3', '#9FBFD1', '#536977', '#F5EBE5', '#D4C0B3', '#E9BAAB', '#9A8B82'])
  assert.ok(css.includes(c), `palette colour ${c}`);
for (const t of ['obsidian', 'steel', 'champagne']) assert.ok(css.includes(`html[data-theme="${t}"]`), `theme ${t}`);
// Motion budget: mesh loops 18–25 s, switch 300–400 ms, theme change 500–700 ms.
for (const m of css.matchAll(/hsn-mesh-[abc] (\d+)s/g)) assert.ok(+m[1] >= 18 && +m[1] <= 25, `mesh loop ${m[1]}s`);
assert.ok(/hsn-sheen (\d+)s/.exec(css) && +/hsn-sheen (\d+)s/.exec(css)[1] <= 25);
const sp = /\.hsn-ts-thumb[\s\S]*?transition: transform (\d+)ms/.exec(css); assert.ok(sp && +sp[1] >= 300 && +sp[1] <= 400, 'switch speed');
const vt = /::view-transition-new\(root\)\s*\{\s*animation-duration: (\d+)ms/.exec(css); assert.ok(vt && +vt[1] >= 500 && +vt[1] <= 700, 'theme change speed');
// Reduced motion stops the mesh, the sheen, the switch and the cross-fade.
const rm = css.slice(css.lastIndexOf('/* ---------- Reduced motion ---------- */'));
assert.ok(rm.includes('prefers-reduced-motion: reduce') && rm.includes('.hsn-ambient-field') && rm.includes('.hsn-ts-thumb') && rm.includes('::view-transition-new(root)'));
// Accessible switch: radiogroup with labelled radios and arrow keys.
assert.ok(sw.includes('role: "radiogroup"') && sw.includes('role: "radio"') && sw.includes("'ArrowRight'"));
// The init script is cached for offline starts.
assert.ok(read('public/sw.js').includes("'/theme-init.js'"));
console.log('BUILD 104 checks passed.');
