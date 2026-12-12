/* Tab navigation (hash-routed) and theme toggle. */
(function () {
  'use strict';

  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('[role="tabpanel"]'));
  var DEFAULT = 'about';

  function nameFromHash() {
    var name = (location.hash || '').replace(/^#\/?/, '');
    var known = tabs.some(function (t) { return t.dataset.tab === name; });
    return known ? name : DEFAULT;
  }

  function show(name) {
    tabs.forEach(function (t) {
      var on = t.dataset.tab === name;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      // The tab bar scrolls sideways on narrow screens; keep the active tab visible.
      if (on && t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    panels.forEach(function (p) { p.hidden = p.id !== 'panel-' + name; });
    var lang = document.querySelector('.lang-link');
    lang.hash = name === DEFAULT ? '' : name;
  }

  // replace=true keeps keyboard arrowing through tabs out of the back-button history.
  function go(name, replace) {
    if (nameFromHash() !== name || !location.hash) {
      history[replace ? 'replaceState' : 'pushState'](null, '', '#' + name);
    }
    show(name);
    window.scrollTo({ top: 0 });
  }

  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { go(t.dataset.tab, false); });
    t.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) {
        e.preventDefault();
        go(next.dataset.tab, true);
        next.focus();
      }
    });
  });

  // The brand links back to the profile.
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[data-tab-link]') : null;
    if (!a) return;
    // Leave open-in-new-tab gestures to the browser.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    var name = a.getAttribute('href').replace('#', '');
    go(name, false);
    // The clicked link may now be hidden; move focus to the panel it opened.
    var panel = document.getElementById('panel-' + name);
    if (panel) panel.focus({ preventScroll: true });
  });

  window.addEventListener('hashchange', function () { show(nameFromHash()); });
  window.addEventListener('popstate', function () { show(nameFromHash()); });
  show(nameFromHash());

  // Default to the dark palette until the visitor selects a theme.
  var root = document.documentElement;
  var toggle = document.getElementById('theme-toggle');
  var zh = (root.lang || '').toLowerCase().indexOf('zh') === 0;
  function currentTheme() {
    return root.dataset.theme || 'dark';
  }
  function paintToggle() {
    var dark = currentTheme() === 'dark';
    toggle.setAttribute('aria-label', dark
      ? (zh ? '切换到浅色主题' : 'Switch to light theme')
      : (zh ? '切换到深色主题' : 'Switch to dark theme'));
  }
  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (err) { /* private mode */ }
      paintToggle();
    });
    paintToggle();
  }

  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
