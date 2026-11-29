import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useApp } from '../context/AppContext';
import { telHref, displayPhone } from '../lib/phone';
// BUILD 100: the Terms page pointed visitors to a Privacy Policy that did
// not exist. This page describes ONLY what the site's code actually
// collects (checked against Checkout.js, Contact.js, lib/visitTracking.js,
// api/visit.js and api/orders.js). It is a plain-language draft for the
// owner to review — it is not legal advice and makes no promise the code
// does not keep.
const SECTIONS = [
    {
        title: 'What we collect when you place an order',
        items: [
            'Your name, mobile number and (optional) email.',
            'Delivery details you type: village / town, mandal, pincode, site address, landmark and notes.',
            'What you ordered, the delivery method and transport zone, and the payment mode you chose (cash or UPI on delivery). No card or bank details are taken on this website.',
        ],
        note: 'We use these details only to confirm, deliver and invoice your order and to show it on the Track Order page.',
    },
    {
        title: 'What we collect when you send an inquiry',
        items: [
            'Your name, mobile number, the material you need and any notes you type on the Contact page.',
        ],
        note: 'The inquiry goes to the store owner so they can call you back with a quote.',
    },
    {
        title: 'Anonymous visit counts',
        items: [
            'A random visitor ID kept in your own browser, so repeat visits can be counted.',
            'Which page you opened, the website that sent you here (referrer) and any campaign tag in the link.',
            'An approximate city / region / country, device type, browser and operating system, worked out by the server from the request.',
        ],
        note: 'No name, phone number or email is attached to visit counts. If your browser has "Do Not Track" switched on, visits are not counted at all.',
    },
    {
        title: 'Stored on your own device',
        items: [
            'Your cart, your recent orders, the transport zone you picked and site settings are saved in your browser (localStorage) so they are still there next time. Clearing your browser data removes them.',
        ],
    },
    {
        title: 'Who can see it',
        items: [
            'Order and inquiry details are visible to the store owner in the private admin panel. The data is stored with our hosting and database providers (Vercel and Supabase).',
            'We do not sell your details.',
        ],
    },
];
export default function Privacy() {
    const { setPage, siteContent } = useApp();
    const phone = siteContent && siteContent.phone;
    return (_jsx("div", { className: "py-12 bg-transparent min-h-screen relative z-10 break-words", children: _jsxs("div", { className: "max-w-4xl mx-auto px-4 sm:px-6 lg:px-8", children: [_jsxs("h1", { className: "text-3xl sm:text-4xl font-black text-ivory font-industrial mb-3", children: ["Privacy ", _jsx("span", { className: "bg-gradient-to-r from-brand-400 to-brand-500 bg-clip-text text-transparent", children: "Policy" })] }), _jsx("p", { className: "text-sm text-silver mb-8", children: "How HSN CEMENT & STEEL handles the details you share on this website." }), _jsx("div", { className: "bg-charcoal border border-gunmetal rounded-3xl p-6 sm:p-10 space-y-8 text-sm text-silver", children: [...SECTIONS.map(s => (_jsxs("section", { children: [_jsx("h2", { className: "text-lg font-bold text-ivory mb-3", children: s.title }), _jsx("ul", { className: "list-disc pl-5 space-y-1.5 leading-relaxed", children: s.items.map((it, i) => _jsx("li", { children: it }, i)) }), s.note && _jsx("p", { className: "mt-3 leading-relaxed", children: s.note })] }, s.title))), _jsxs("section", { children: [_jsx("h2", { className: "text-lg font-bold text-ivory mb-3", children: "Questions or removal requests" }), _jsxs("p", { className: "leading-relaxed", children: ["To ask what we hold about you or to have it removed, call the store", phone ? _jsxs("span", { children: [" on ", _jsx("a", { href: telHref(phone), className: "text-ivory font-bold underline inline-block py-2", children: displayPhone(phone) })] }) : null, "."] })] })] }), _jsxs("div", { className: "mt-8 flex flex-wrap gap-3", children: [_jsx("button", { type: "button", onClick: () => setPage('home'), className: "btn-brand font-bold px-6 py-3 rounded-xl text-sm transition min-h-[44px]", children: "Back to Home" }), _jsx("button", { type: "button", onClick: () => setPage('terms'), className: "border border-gunmetal text-ivory font-bold px-6 py-3 rounded-xl text-sm transition min-h-[44px] hover:border-brand-500", children: "Terms & Conditions" })] })] }) }));
}
