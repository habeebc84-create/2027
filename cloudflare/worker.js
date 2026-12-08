import { publicPagePaths } from '../src/lib/seo.js';

const pageByPath = new Map(Object.entries(publicPagePaths).map(([page, path]) => [path, page]));
const privateByPath = new Map([
    ['/splash', 'splash'], ['/checkout', 'checkout'], ['/track-order', 'order-tracking'],
    ['/order-success', 'order-success'], ['/manage-portal-9f3a', 'admin-login'],
]);

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        const path = url.pathname.replace(/\/+$/, '') || '/';
        // Vercel runs the Node API handlers. A Workers preview serves only
        // the storefront, and never forwards order/customer data elsewhere.
        if (path === '/api' || path.startsWith('/api/')) {
            return Response.json({ error: 'API not available on Workers' }, {
                status: 404,
                headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
            });
        }
        if (request.method !== 'GET' && request.method !== 'HEAD') return env.ASSETS.fetch(request);

        const nested = /^\/(product|track-order|order-success)\/[^/]+$/.exec(path);
        const privatePage = privateByPath.get(path) || (nested && privateByPath.get('/' + nested[1]));
        const page = privatePage || pageByPath.get(path) || (path === '/product' ? 'products' : nested?.[1] === 'product' ? 'product-detail' : null);
        if (page) url.pathname = page === 'home' ? '/index.html' : '/_seo/' + page + '.html';
        const response = await env.ASSETS.fetch(page ? new Request(url, request) : request);
        if (!privatePage && !url.searchParams.has('track')) return response;
        const headers = new Headers(response.headers);
        headers.set('X-Robots-Tag', 'noindex, nofollow');
        if (privatePage === 'admin-login') headers.set('Cache-Control', 'no-store');
        return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    },
};
