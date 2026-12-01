import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { MapPin, Phone as PhoneIcon, Clock, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { bustedImageSrc } from '../lib/images';
import ThemeSwitch from './ThemeSwitch';
// BUILD 101: premium light footer (rounded white panel, dotted grid, three
// columns, oversized faint HSN watermark), modelled on the Future Rocket
// reference Habeeb sent. Only this component and the .hsn-footer styles in
// index.css changed; every link uses the existing routes/filters.
const PHONE_DISPLAY = '+91 79894 94779';
const PHONE_TEL = 'tel:+917989494779';
const WHATSAPP_DISPLAY = '+91 91791 73040';
const WHATSAPP_URL = 'https://wa.me/919179173040';
const ADDRESS = 'Kalikiri, Annamayya District, Andhra Pradesh – 517234';
const HOURS = '7:00 AM – 7:00 PM Daily (12 Hours)';
const NAV_LINKS = [
    { label: 'Home', page: 'home' },
    { label: 'Products', page: 'products' },
    { label: 'Services', page: 'services' },
    { label: 'Gallery', page: 'gallery' },
    { label: 'Contact', page: 'contact' },
    { label: 'Track Order', page: 'order-tracking' },
];
const TOP_CATEGORIES = ['Cement', 'TMT Steel Bars', 'Cutting Blades & Discs', 'Binding Wire', 'Nails & Fasteners', 'Pipes & Fittings'];
// Outline WhatsApp mark (stroke style, to match the lucide outline icons).
const WhatsAppOutline = ({ className }) => (_jsxs("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", className: className, "aria-hidden": "true", children: [_jsx("path", { d: "M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z" }), _jsx("path", { d: "M9.2 8.6c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.5.6c-.1.1-.1.3 0 .5.6 1 1.4 1.8 2.4 2.4.2.1.4.1.5 0l.6-.5c.2-.1.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3 0 .6-.5.8-.6.3-1.6.6-3.1-.2a9 9 0 0 1-3.9-3.9c-.8-1.5-.5-2.5-.2-3.1z" })] }));
const ContactRow = ({ icon, children }) => (_jsxs("li", { className: "flex items-start gap-2.5", children: [_jsx("span", { className: "hsn-footer-icon", "aria-hidden": "true", children: icon }), _jsx("div", { className: "min-w-0 pt-[5px]", children: children })] }));
export default function Footer() {
    const { setPage, categories, setProductCategoryFilter } = useApp();
    const known = new Set((Array.isArray(categories) ? categories : []).filter(c => c && c.enabled !== false).map(c => c.name));
    // Show the six requested categories; drop one only if the admin has
    // removed or disabled it, so a link never opens an empty filter.
    const topCategories = TOP_CATEGORIES.filter(name => known.size === 0 || known.has(name));
    const openCategory = (name) => { if (setProductCategoryFilter) setProductCategoryFilter(name); setPage('products'); };
    const go = (page) => { setPage(page); };
    return (_jsx("footer", { className: "hsn-footer relative z-10 px-2 sm:px-4 pt-3", children: _jsxs("div", { className: "hsn-footer-panel relative overflow-hidden rounded-t-[28px] sm:rounded-t-[40px] lg:rounded-t-[56px]", children: [
                _jsx("div", { className: "hsn-footer-dots", "aria-hidden": "true" }),
                _jsxs("div", { className: "relative max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-5 sm:pt-6 lg:pt-7", children: [
                        _jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr] gap-x-5 gap-y-3 md:gap-x-10 md:gap-y-5 lg:gap-10", children: [
                                // Column 1: brand & contact
                                _jsxs("div", { className: "col-span-2 lg:col-span-1 max-w-md", children: [
                                        _jsxs("button", { type: "button", onClick: () => go('home'), className: "hsn-footer-brand group", "aria-label": "HSN Cement & Steel, go to Home", children: [_jsx("img", { src: bustedImageSrc('/windows-h-logo.png'), alt: "", width: 48, height: 48, loading: "lazy", className: "w-10 h-10 rounded-xl object-contain bg-[#0D0D0D] p-1" }), _jsx("span", { className: "hsn-footer-brand-name", children: "HSN CEMENT & STEEL" })] }),
                                        _jsx("p", { className: "hsn-footer-muted mt-2 text-[13px] leading-[1.38]", children: "Kalikiri's leading construction materials supplier. Authorised dealer for JSW, ACC, Dalmia, Bharathi Cement, Tata Tiscon, Vizag Steel & Bosch Cutting Blades." }),
                                        _jsxs("ul", { className: "mt-2 space-y-1 lg:space-y-1.5 text-[13px]", children: [
                                                _jsx(ContactRow, { icon: _jsx(ShieldCheck, { className: "w-[15px] h-[15px]", strokeWidth: 1.75 }), children: _jsx("span", { className: "hsn-footer-strong", children: "100% Factory Certified Genuine Quality" }) }),
                                                _jsx(ContactRow, { icon: _jsx(MapPin, { className: "w-[15px] h-[15px]", strokeWidth: 1.75 }), children: _jsx("span", { className: "hsn-footer-muted", children: ADDRESS }) }),
                                                _jsx(ContactRow, { icon: _jsx(PhoneIcon, { className: "w-[15px] h-[15px]", strokeWidth: 1.75 }), children: _jsx("a", { href: PHONE_TEL, className: "hsn-footer-link hsn-footer-strong", "aria-label": `Call ${PHONE_DISPLAY}`, children: PHONE_DISPLAY }) }),
                                                _jsx(ContactRow, { icon: _jsx(WhatsAppOutline, { className: "w-[15px] h-[15px]" }), children: _jsxs("a", { href: WHATSAPP_URL, target: "_blank", rel: "noopener noreferrer", className: "hsn-footer-link", "aria-label": `WhatsApp ${WHATSAPP_DISPLAY} (opens WhatsApp)`, children: [_jsx("span", { className: "hsn-footer-muted", children: "WhatsApp: " }), _jsx("span", { className: "hsn-footer-strong", children: WHATSAPP_DISPLAY })] }) }),
                                                _jsx(ContactRow, { icon: _jsx(Clock, { className: "w-[15px] h-[15px]", strokeWidth: 1.75 }), children: _jsx("span", { className: "hsn-footer-muted", children: HOURS }) })
                                            ] })
                                    ] }),
                                // Column 2: quick navigation
                                _jsxs("nav", { "aria-label": "Footer navigation", children: [_jsx("h2", { className: "hsn-footer-heading", children: "Quick Navigation" }), _jsx("ul", { className: "mt-1 space-y-0", children: NAV_LINKS.map(l => (_jsx("li", { children: _jsxs("button", { type: "button", onClick: () => go(l.page), className: "hsn-footer-navlink", children: [_jsx("span", { children: l.label }), _jsx(ArrowUpRight, { className: "hsn-footer-arrow", "aria-hidden": "true" })] }) }, l.page))) })] }),
                                // Column 3: top categories
                                _jsxs("div", { children: [_jsx("h2", { className: "hsn-footer-heading", children: "Top Categories" }), _jsx("ul", { className: "mt-1 space-y-0", children: topCategories.map(name => (_jsx("li", { children: _jsxs("button", { type: "button", onClick: () => openCategory(name), className: "hsn-footer-navlink", "aria-label": `Shop ${name}`, children: [_jsx("span", { children: name }), _jsx(ArrowUpRight, { className: "hsn-footer-arrow", "aria-hidden": "true" })] }) }, name))) })] })
                            ] }),
                        // Oversized, very faint watermark (SVG so it always fits the width exactly)
                        _jsx("div", { className: "hsn-footer-watermark mt-3", "aria-hidden": "true", children: _jsxs("svg", { viewBox: "0 20 1000 130", preserveAspectRatio: "xMidYMid meet", className: "block w-full h-auto", children: [
                                _jsx("defs", { children: _jsxs("linearGradient", { id: "hsn-wm-sheen", gradientUnits: "userSpaceOnUse", x1: "-320", y1: "0", x2: "0", y2: "0", children: [_jsx("stop", { offset: "0", stopColor: "currentColor", stopOpacity: "0" }), _jsx("stop", { offset: "0.5", stopColor: "currentColor", stopOpacity: "0.55" }), _jsx("stop", { offset: "1", stopColor: "currentColor", stopOpacity: "0" }), _jsx("animateTransform", { attributeName: "gradientTransform", type: "translate", values: "0 0; 1320 0", dur: "7s", repeatCount: "indefinite" })] }) }),
                                _jsx("text", { className: "hsn-wm-base", x: "500", y: "128", textAnchor: "middle", textLength: "990", lengthAdjust: "spacingAndGlyphs", children: "HSN CEMENT & STEEL" }),
                                _jsx("text", { className: "hsn-wm-sheen", x: "500", y: "128", textAnchor: "middle", textLength: "990", lengthAdjust: "spacingAndGlyphs", fill: "url(#hsn-wm-sheen)", children: "HSN CEMENT & STEEL" })
                            ] }) }),
                        // Bottom bar
                        _jsxs("div", { className: "hsn-footer-bottom relative flex flex-col-reverse md:flex-row md:items-center md:justify-between gap-1 md:gap-3 md:gap-6 py-2 md:py-2.5 text-[12px]", children: [
                                _jsxs("p", { className: "hsn-footer-muted text-center md:text-left", children: ["\u00A9 ", new Date().getFullYear(), " HSN CEMENT & STEEL. All Rights Reserved. Kalikiri, AP."] }),
                                _jsxs("div", { className: "flex flex-wrap items-center justify-center gap-x-5 gap-y-0", children: [_jsx(ThemeSwitch, { className: "hsn-footer-ts" }), _jsx("button", { type: "button", onClick: () => go('terms'), className: "hsn-footer-link hsn-footer-legal", children: "Terms & Conditions" }), _jsx("button", { type: "button", onClick: () => go('privacy'), className: "hsn-footer-link hsn-footer-legal", children: "Privacy Policy" })] })
                            ] })
                    ] })
            ] }) }));
}
