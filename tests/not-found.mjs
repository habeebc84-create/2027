import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('public/404.html');
const css = read('public/404.css');
const { rewrites } = JSON.parse(read('vercel.json'));
assert.match(html, /<meta name="robots" content="noindex, follow">/);
assert.match(html, /<h1>Page not found<\/h1>/);
for (const href of ['/', '/products', '/contact']) assert.ok(html.includes(`href="${href}"`));
for (const theme of ['steel', 'champagne']) assert.ok(css.includes(`[data-theme="${theme}"]`));

const routes = rewrites.map(({ source, destination }) => {
    assert.ok(destination.startsWith('/_seo/'));
    return new RegExp('^' + source.replace(':page', '').replace('{/([^/]+)}?', '(?:/([^/]+))?').replace('{/}?', '/?') + '$');
});
const appRoutes = read('src/App.js').split('const routeMap = {')[1].split('};')[0];
const pages = [...appRoutes.matchAll(/'\/(.*?)':/g)].map(([, path]) => path).filter(Boolean);
for (const path of [...pages.map((page) => '/' + page), '/manage-portal-9f3a', '/product/cement-bag/', '/track-order/HSN-1', '/order-success/HSN-1']) {
    assert.ok(routes.some((route) => route.test(path)), `SPA rewrite missing for ${path}`);
}
for (const path of ['/not-a-page', '/another/invalid/path', '/product/not/a/slug', '/404.html', '/404.css', '/api/ping', '/api/missing', '/icons/favicon-32.png']) {
    assert.ok(!routes.some((route) => route.test(path)), `Do not route ${path} to the app shell`);
}

const handlers = {};
const writes = [];
let status = 404;
runInNewContext(read('public/sw.js'), {
    self: { location: { origin: 'https://example.test' }, addEventListener: (type, fn) => { handlers[type] = fn; } },
    URL,
    fetch: async () => ({ ok: status === 200, status, clone: () => ({ status }) }),
    caches: { open: async () => ({ put: async (key, response) => writes.push([key, response.status]) }) },
});
async function navigate(path) {
    let response;
    let update;
    handlers.fetch({
        request: { method: 'GET', mode: 'navigate', url: 'https://example.test' + path },
        respondWith: (promise) => { response = promise; },
        waitUntil: (promise) => { update = promise; },
    });
    const result = await response;
    await update;
    return result.status;
}
assert.equal(await navigate('/typo'), 404);
assert.deepEqual(writes, []);
status = 200;
assert.equal(await navigate('/typo'), 200);
assert.deepEqual(writes, []);
assert.equal(await navigate('/'), 200);
assert.deepEqual(writes, [['/index.html', 200]]);
console.log('404 routing, recovery links and offline fallback checks passed.');
