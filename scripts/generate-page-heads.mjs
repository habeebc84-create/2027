import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { getPageSeo, publicPagePaths, SITE_ORIGIN } from '../src/lib/seo.js';

const dist = new URL('../dist/', import.meta.url);
const template = await readFile(new URL('index.html', dist), 'utf8');
const escapeHtml = (value) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function pageHtml(page) {
    const { title, description, canonical, robots } = getPageSeo(page);
    const tags = { description, robots, 'og:title': title, 'og:description': description, 'og:url': canonical,
        'twitter:title': title, 'twitter:description': description };
    let result = template
        .replace(/<title>[^<]*<\/title>/, () => '<title>' + escapeHtml(title) + '</title>')
        .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, () => canonical ? '<link rel="canonical" href="' + escapeHtml(canonical) + '" />' : '');
    for (const [name, value] of Object.entries(tags)) {
        const match = new RegExp('<meta (?:name|property)="' + name + '" content="[^"]*"\\s*/?>');
        if (!match.test(result)) throw new Error('Missing SEO template tag: ' + name);
        result = result.replace(match, (tag) => value ? tag.replace(/content="[^"]*"/, () => 'content="' + escapeHtml(value) + '"') : '');
    }
    return result;
}

await mkdir(new URL('_seo/', dist), { recursive: true });
await writeFile(new URL('index.html', dist), pageHtml('home'));
const ids = [...Object.keys(publicPagePaths).filter(id => id !== 'home'), 'product-detail', 'splash', 'checkout', 'order-tracking', 'order-success', 'admin-login'];
await Promise.all(ids.map((id) => writeFile(new URL('_seo/' + id + '.html', dist), pageHtml(id))));
await writeFile(new URL('sitemap.xml', dist), '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + Object.values(publicPagePaths).map((path) => '  <url><loc>' + SITE_ORIGIN + path + '</loc></url>').join('\n')
    + '\n</urlset>\n');
