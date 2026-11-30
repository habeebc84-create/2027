import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { signInAdminWithGoogle, takeOAuthErrorFromUrl } from '../lib/adminAuth';
import { bustedImageSrc } from '../lib/images';
import AdminLoginBackground from '../components/AdminLoginBackground';
// BUILD 99: Google sign-in only. Email + password login removed at the owner's
// request; only the admin Google account (ADMIN_EMAIL) stays signed in -
// AppContext signs any other account straight back out.
export default function AdminLogin() {
    const { siteSettings } = useApp();
    const [googleBusy, setGoogleBusy] = useState(false);
    const [googleError, setGoogleError] = useState(() => takeOAuthErrorFromUrl() || '');
    const handleGoogle = async () => {
        if (googleBusy)
            return;
        setGoogleError('');
        setGoogleBusy(true);
        const err = await signInAdminWithGoogle();
        if (err) {
            setGoogleBusy(false);
            setGoogleError(err);
        }
        // on success the browser is already leaving for Google
    };
    return (_jsxs("div", { className: "admin-login-root relative min-h-screen overflow-hidden bg-obsidian", children: [_jsx(AdminLoginBackground, {}), _jsx("div", { className: "relative z-10 flex min-h-screen items-center justify-center px-4 py-10", children: _jsxs("div", { className: "w-full max-w-md", children: [_jsxs("div", { className: "text-center mb-8", children: [_jsx("img", { src: bustedImageSrc(siteSettings.logo || '/windows-h-logo.png'), alt: "HSN Logo", className: "w-16 h-16 rounded-3xl object-contain border border-gunmetal bg-obsidian/60 p-1.5 shadow-lg shadow-obsidian/60 mx-auto mb-4" }), _jsx("h1", { className: "text-2xl font-black text-ivory font-industrial", children: "Admin Portal" }), _jsx("p", { className: "text-silver text-[11px] font-bold tracking-[0.18em] mt-1.5", children: "HSN CEMENT & STEEL" }), _jsx("p", { className: "text-silver text-xs mt-1", children: "Authorized personnel only" })] }), _jsx("div", { className: "admin-login-card bg-charcoal/80 border border-gunmetal/80 rounded-[2rem] p-8 backdrop-blur-2xl", children: _jsxs("div", { className: "space-y-5", children: [_jsxs("button", { type: "button", onClick: handleGoogle, disabled: googleBusy, className: "w-full flex items-center justify-center gap-3 bg-ivory text-obsidian font-black py-3.5 rounded-2xl text-sm transition hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed", children: [_jsxs("svg", { "aria-hidden": "true", viewBox: "0 0 24 24", className: "w-4 h-4", children: [_jsx("path", { fill: "#4285F4", d: "M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" }), _jsx("path", { fill: "#34A853", d: "M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" }), _jsx("path", { fill: "#FBBC05", d: "M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z" }), _jsx("path", { fill: "#EA4335", d: "M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" })] }), _jsx("span", { children: googleBusy ? 'Opening Google…' : 'Continue with Google' })] }), googleError && (_jsx("div", { role: "alert", className: "bg-brand-500/10 border border-brand-500/30 text-brand-400 px-4 py-3 rounded-2xl text-xs font-bold text-center", children: googleError })), _jsx("p", { className: "text-[11px] text-silver text-center leading-relaxed", children: "Only the HSN admin Google account can open this portal. Any other account is signed out straight away." })] }) })] }) })] }));
}
