import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useApp } from '../context/AppContext';
// BUILD 100: unknown URLs (/about, /offers, /cart, typos) used to fall
// back to the splash / home screen with no hint the link was wrong.
export default function NotFound() {
    const { setPage } = useApp();
    const path = typeof window !== 'undefined' ? window.location.pathname : '';
    return (_jsx("div", { className: "py-20 min-h-[60vh] relative z-10 flex items-center justify-center px-4", children: _jsxs("div", { className: "max-w-lg text-center bg-charcoal border border-gunmetal rounded-3xl p-8 sm:p-10", children: [_jsx("p", { className: "text-6xl font-black text-ivory font-industrial", children: "404" }), _jsx("h1", { className: "mt-3 text-xl sm:text-2xl font-black text-ivory", children: "Page not found" }), _jsxs("p", { className: "mt-3 text-sm text-silver break-words", children: ["There is no page at ", _jsx("code", { className: "text-ivory", children: path }), ". The link may be old or mistyped."] }), _jsxs("div", { className: "mt-6 flex flex-wrap justify-center gap-3", children: [_jsx("button", { type: "button", onClick: () => setPage('home'), className: "btn-brand font-bold px-5 py-3 rounded-xl text-sm min-h-[44px]", children: "Go to Home" }), _jsx("button", { type: "button", onClick: () => setPage('products'), className: "border border-gunmetal text-ivory font-bold px-5 py-3 rounded-xl text-sm min-h-[44px] hover:border-brand-500", children: "Browse Products" }), _jsx("button", { type: "button", onClick: () => setPage('contact'), className: "border border-gunmetal text-ivory font-bold px-5 py-3 rounded-xl text-sm min-h-[44px] hover:border-brand-500", children: "Contact Store" })] })] }) }));
}
