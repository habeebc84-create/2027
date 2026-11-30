// BUILD 104: three-theme system. The theme lives on <html data-theme>, set
// before first paint by /theme-init.js; this module changes it at runtime,
// saves the choice and animates the change.
export const THEMES = [
    { id: 'obsidian', label: 'Obsidian Black', color: '#08090B' },
    { id: 'steel', label: 'Steel Frost', color: '#E5EFF5' },
    { id: 'champagne', label: 'Champagne Luxury', color: '#F5EBE5' },
];
export const THEME_KEY = 'hsn-theme';
export const DEFAULT_THEME = 'obsidian';
const ids = THEMES.map(t => t.id);
export function isTheme(id) {
    return ids.includes(id);
}
export function getTheme() {
    if (typeof document === 'undefined')
        return DEFAULT_THEME;
    const t = document.documentElement.getAttribute('data-theme');
    return isTheme(t) ? t : DEFAULT_THEME;
}
function applyTheme(id) {
    const root = document.documentElement;
    root.setAttribute('data-theme', id);
    root.style.colorScheme = id === 'obsidian' ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    const theme = THEMES.find(t => t.id === id);
    if (meta && theme)
        meta.setAttribute('content', theme.color);
    window.dispatchEvent(new CustomEvent('hsn-theme-change', { detail: id }));
}
// Theme change animation (~600 ms): a View Transition cross-fade (opacity
// only, composited) where supported, otherwise a short colour transition.
// Reduced-motion users get an instant switch.
export function setTheme(id) {
    if (!isTheme(id) || typeof document === 'undefined')
        return;
    try {
        window.localStorage.setItem(THEME_KEY, id);
    }
    catch {
        // Storage blocked (private mode): the theme still applies for this visit.
    }
    if (getTheme() === id)
        return;
    const root = document.documentElement;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
        applyTheme(id);
        return;
    }
    if (typeof document.startViewTransition === 'function') {
        root.classList.add('theme-vt');
        try {
            const vt = document.startViewTransition(() => applyTheme(id));
            vt.finished.finally(() => root.classList.remove('theme-vt'));
        }
        catch {
            root.classList.remove('theme-vt');
            applyTheme(id);
        }
        return;
    }
    root.classList.add('theme-fade');
    applyTheme(id);
    window.setTimeout(() => root.classList.remove('theme-fade'), 650);
}
