const pages = new Set([
    '/', '/splash', '/products', '/product', '/services', '/gallery', '/contact',
    '/checkout', '/terms', '/privacy', '/track-order', '/order-success', '/manage-portal-9f3a',
]);
const nestedPage = /^\/(?:product|track-order|order-success)\/[^/]+$/;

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
        if ((request.method === 'GET' || request.method === 'HEAD') && (pages.has(path) || nestedPage.test(path))) {
            url.pathname = '/index.html';
            return env.ASSETS.fetch(new Request(url, request));
        }
        return env.ASSETS.fetch(request);
    },
};
