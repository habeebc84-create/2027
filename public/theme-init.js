/* BUILD 104: runs in <head> before the stylesheet and React, so the saved
   theme is on <html> before the first paint (no flash of the wrong theme).
   Same-origin file so the strict CSP (script-src 'self') allows it.
   New visitors, and any unknown stored value, get Obsidian Black. */
(function () {
  var theme = 'obsidian';
  try {
    var saved = window.localStorage.getItem('hsn-theme');
    if (saved === 'steel' || saved === 'champagne' || saved === 'obsidian') theme = saved;
  } catch (err) { theme = 'obsidian'; void err; /* storage blocked: keep the default */ }
  var root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.style.colorScheme = theme === 'obsidian' ? 'dark' : 'light';
  var colors = { obsidian: '#08090B', steel: '#E5EFF5', champagne: '#F5EBE5' };
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', colors[theme]);
})();
