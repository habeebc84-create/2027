import assert from 'node:assert/strict';
import { getPageSeo, publicPagePaths, productPath, SITE_ORIGIN } from '../src/lib/seo.js';
import { readFileSync, existsSync } from 'node:fs';

const canonicals = new Set();
for (const [page, pathname] of Object.entries(publicPagePaths)) {
    const seo = getPageSeo(page);
    assert.equal(seo.canonical, SITE_ORIGIN + pathname);
    assert.equal(seo.robots, 'index, follow');
    assert.ok(seo.description && seo.title);
    canonicals.add(seo.canonical);
}
assert.equal(canonicals.size, 7);
for (const page of ['checkout', 'order-tracking', 'order-success', 'admin-login', 'admin', 'splash', 'not-found']) {
    const seo = getPageSeo(page);
    assert.match(seo.robots, /^noindex/);
    assert.equal(seo.canonical, undefined);
}
assert.equal(getPageSeo('product-detail').canonical, undefined);
assert.equal(getPageSeo('product-detail').robots, undefined);
assert.equal(getPageSeo('product-detail', { productMissing: true }).robots, 'noindex, follow');
assert.equal(getPageSeo('product-detail', { product: { id: 'old', name: 'Old item', enabled: false } }).robots, 'noindex, follow');
const product = { id: 'cement 50kg & pack', name: 'Cement 50kg', description: 'Building\n materials' };
const seo = getPageSeo('product-detail', { product });
assert.equal(seo.canonical, SITE_ORIGIN + productPath(product.id));
assert.equal(seo.description, 'Building materials');
assert.match(seo.title, /^Cement 50kg/);

const dist = new URL('../dist/', import.meta.url);
// The unit checks can run alone; a production build also checks emitted HTML.
if (existsSync(new URL('_seo/products.html', dist))) {
    for (const [page, pathname] of Object.entries(publicPagePaths)) {
        const html = readFileSync(new URL(page === 'home' ? 'index.html' : '_seo/' + page + '.html', dist), 'utf8');
        assert.equal((html.match(/rel="canonical"/g) ?? []).length, 1);
        assert.ok(html.includes('rel="canonical" href="' + SITE_ORIGIN + pathname + '"'));
        assert.ok(html.includes('property="og:url" content="' + SITE_ORIGIN + pathname + '"'));
        assert.ok(html.includes('name="description" content="' + getPageSeo(page).description.replaceAll('&', '&amp;')));
    }
    for (const page of ['checkout', 'order-tracking', 'order-success', 'admin-login', 'splash']) {
        const html = readFileSync(new URL('_seo/' + page + '.html', dist), 'utf8');
        assert.ok(html.includes('name="robots" content="noindex'));
        assert.ok(!html.includes('rel="canonical"'));
    }
    const productHead = readFileSync(new URL('_seo/product-detail.html', dist), 'utf8');
    assert.ok(!productHead.includes('rel="canonical"'));
    assert.ok(!productHead.includes('name="robots"'));
    const xml = readFileSync(new URL('sitemap.xml', dist), 'utf8');
    assert.deepEqual([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]), [...canonicals]);
}
console.log('Public, private, and product metadata checks passed.');
