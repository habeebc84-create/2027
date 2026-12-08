export const SITE_NAME = 'HSN Cement & Steel';
export const SITE_ORIGIN = 'https://hsncementandsteel-sigma.vercel.app';

const titleFor = (label) => label + ' | ' + SITE_NAME;
const fallbackDescription = 'Browse cement, TMT steel, roofing sheets, pipes, and other building materials at HSN Cement & Steel.';
const pages = {
    home: ['/', 'Cement, TMT Steel & Building Materials', fallbackDescription],
    products: ['/products', 'Cement, Steel & Hardware Catalog', 'Browse cement, TMT steel bars, binding wire, pipes, roofing sheets, tools, and hardware. Compare product sizes, prices, and availability.'],
    services: ['/services', 'Delivery & Store Pickup', 'Explore site delivery and store pickup for cement, steel, and building materials. Find out how to order and how delivery works.'],
    gallery: ['/gallery', 'Store & Product Gallery', 'See photos of HSN Cement & Steel, including the store, building materials, and stocked products.'],
    contact: ['/contact', 'Contact & Store Location', 'Find the HSN Cement & Steel store, get directions, or contact the team for building materials, stock, and delivery enquiries.'],
    terms: ['/terms', 'Terms & Conditions', 'Read the terms for placing orders and buying building materials from HSN Cement & Steel.'],
    privacy: ['/privacy', 'Privacy Policy', 'Learn how HSN Cement & Steel handles information when you browse, place orders, or contact the store.'],
};
const privateTitles = {
    splash: 'Welcome',
    checkout: 'Checkout',
    'order-tracking': 'Track Order',
    'order-success': 'Order Confirmation',
    'admin-login': 'Store Admin',
    admin: 'Store Admin',
    'not-found': 'Page Not Found',
};

export const publicPagePaths = Object.fromEntries(Object.entries(pages).map(([id, [path]]) => [id, path]));
export const productPath = (id) => '/product/' + encodeURIComponent(id);
export const linkPath = (id) => publicPagePaths[id] || (id === 'order-tracking' ? '/track-order' : '/');

export function getPageSeo(page, { product, productMissing = false } = {}) {
    if (page === 'welcome-gate') page = 'home';
    if (Object.hasOwn(pages, page)) {
        const [path, label, description] = pages[page];
        return { title: titleFor(label), description, canonical: SITE_ORIGIN + path, robots: 'index, follow' };
    }
    if (page === 'product-detail') {
        if (product?.id && product.name && product.enabled !== false) {
            return {
                title: titleFor(product.name),
                description: (typeof product.description === 'string' && product.description.trim().replace(/\s+/g, ' ')) || fallbackDescription,
                canonical: SITE_ORIGIN + productPath(product.id),
                robots: 'index, follow',
            };
        }
        if (!productMissing && !product) {
            // The live catalog determines whether an ID exists. Don't send a
            // home canonical or a noindex in the generic product HTML.
            return { title: titleFor('Product Details'), description: fallbackDescription };
        }
        return { title: titleFor('Product Unavailable'), robots: 'noindex, follow' };
    }
    const label = Object.hasOwn(privateTitles, page) ? privateTitles[page] : privateTitles['not-found'];
    return { title: titleFor(label), robots: page === 'not-found' || page === 'splash' ? 'noindex, follow' : 'noindex, nofollow' };
}
