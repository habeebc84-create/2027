import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { THEMES, getTheme, setTheme } from '../lib/theme';
// BUILD 104: three-position theme switch. An original design (the reference
// image Habeeb mentioned never arrived): a recessed black casing with a lit
// top edge, a sliding frosted-metal selector on a spring curve, and 9x9
// pixel-art icons. Keyboard: Tab to the group, arrows / Home / End to move
// (radio-group pattern with a roving tabindex).
const PIXELS = {
    // crescent moon
    obsidian: [
        '...###...',
        '..##.....',
        '.##......',
        '.##......',
        '.##......',
        '.###.....',
        '..####.#.',
        '...#####.',
        '....###..',
    ],
    // frost crystal
    steel: [
        '....#....',
        '.#..#..#.',
        '..#.#.#..',
        '...###...',
        '#########',
        '...###...',
        '..#.#.#..',
        '.#..#..#.',
        '....#....',
    ],
    // cut gem
    champagne: [
        '.........',
        '..#####..',
        '.##.#.##.',
        '#########',
        '.#######.',
        '..#####..',
        '...###...',
        '....#....',
        '.........',
    ],
};
function PixelIcon({ id }) {
    const rects = [];
    PIXELS[id].forEach((row, y) => {
        [...row].forEach((c, x) => {
            if (c === '#')
                rects.push(_jsx("rect", { x: x, y: y, width: 1, height: 1 }, `${x}-${y}`));
        });
    });
    return (_jsx("svg", { className: "hsn-ts-icon", viewBox: "0 0 9 9", width: "14", height: "14", fill: "currentColor", shapeRendering: "crispEdges", "aria-hidden": "true", focusable: "false", children: rects }));
}
export default function ThemeSwitch({ className = '' }) {
    const [theme, setLocal] = useState(getTheme);
    const refs = useRef([]);
    useEffect(() => {
        const sync = (e) => setLocal(e.detail);
        const onStorage = (e) => {
            if (e.key === 'hsn-theme' && e.newValue && e.newValue !== getTheme())
                setTheme(e.newValue);
        };
        window.addEventListener('hsn-theme-change', sync);
        window.addEventListener('storage', onStorage);
        return () => {
            window.removeEventListener('hsn-theme-change', sync);
            window.removeEventListener('storage', onStorage);
        };
    }, []);
    const index = Math.max(0, THEMES.findIndex(t => t.id === theme));
    const choose = (id) => {
        setLocal(id);
        setTheme(id);
    };
    const onKeyDown = (e) => {
        let next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown')
            next = (index + 1) % THEMES.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp')
            next = (index - 1 + THEMES.length) % THEMES.length;
        else if (e.key === 'Home')
            next = 0;
        else if (e.key === 'End')
            next = THEMES.length - 1;
        if (next === null)
            return;
        e.preventDefault();
        choose(THEMES[next].id);
        refs.current[next]?.focus();
    };
    return (_jsxs("div", { role: "radiogroup", "aria-label": "Colour theme", className: `hsn-ts ${className}`, style: { '--ts-i': index }, "data-active": theme, onKeyDown: onKeyDown, children: [_jsx("span", { className: "hsn-ts-thumb", "aria-hidden": "true" }), THEMES.map((t, i) => (_jsx("button", { ref: el => { refs.current[i] = el; }, type: "button", role: "radio", "aria-checked": theme === t.id, "aria-label": t.label, title: t.label, tabIndex: theme === t.id ? 0 : -1, className: "hsn-ts-option", "data-theme-option": t.id, onClick: () => choose(t.id), children: _jsx(PixelIcon, { id: t.id }) }, t.id)))] }));
}
