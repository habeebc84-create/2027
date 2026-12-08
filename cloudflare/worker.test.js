import assert from 'node:assert/strict';
import test from 'node:test';
import worker from './worker.js';

function simulate(path, method = 'GET') {
    return worker.fetch(new Request('https://example.test' + path, { method }), {
        ASSETS: { fetch: (request) => {
            const { pathname, search } = new URL(request.url);
            const hit = ['/index.html', '/404.css', '/robots.txt', '/sitemap.xml'].includes(pathname);
            return Promise.resolve(new Response(pathname + search, { status: hit ? 200 : 404 }));
        } },
    });
}
test('known routes load the storefront and preserve query parameters', async () => {
    for (const path of ['/', '/products/', '/product/prod-jsw-opc', '/track-order/TEST-ID', '/checkout', '/manage-portal-9f3a']) {
        const result = await simulate(path + '?q=test');
        assert.equal(result.status, 200);
        assert.equal(await result.text(), '/index.html?q=test');
    }
    assert.equal((await simulate('/products', 'HEAD')).status, 200);
});
test('unknown paths do not become soft 404s', async () => {
    for (const path of ['/missing/page', '/product/too/many', '/track-order/too/many']) {
        const result = await simulate(path);
        assert.equal(result.status, 404);
        assert.equal(await result.text(), path);
    }
});
test('static files stay static and preview never forwards Vercel APIs', async () => {
    for (const path of ['/404.css', '/robots.txt', '/sitemap.xml']) {
        assert.equal(await (await simulate(path)).text(), path);
    }
    const response = await simulate('/api/orders', 'POST');
    assert.equal(response.status, 404);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
});
