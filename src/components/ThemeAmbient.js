import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// BUILD 104: fixed ambient layer behind every page. Obsidian keeps the
// existing body glow, so this layer is fully transparent there. Steel Frost
// and Champagne Luxury fade in a slow mesh gradient (three soft colour
// fields drifting on 19-25 s loops), a faint metallic sheen and a static
// fine grain. Only transform and opacity animate; reduced-motion freezes it.
export default function ThemeAmbient() {
    return (_jsxs("div", { className: "hsn-ambient", "aria-hidden": "true", children: [_jsx("div", { className: "hsn-ambient-field hsn-ambient-a" }), _jsx("div", { className: "hsn-ambient-field hsn-ambient-b" }), _jsx("div", { className: "hsn-ambient-field hsn-ambient-c" }), _jsx("div", { className: "hsn-ambient-sheen" }), _jsx("div", { className: "hsn-ambient-grain" })] }));
}
