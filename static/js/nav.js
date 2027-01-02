(function () {
  'use strict';

  const desktopQuery = window.matchMedia('(min-width: 64rem)');
  const initialized = new WeakSet();

  function getNav(toggle) {
    const id = toggle.getAttribute('aria-controls');
    const nav = id ? document.getElementById(id) : null;
    return nav || toggle.parentElement.querySelector('[data-nav]');
  }

  function setOpen(toggle, nav, open) {
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Меню');
    nav.hidden = !open;
  }

  function initNavs() {
    const isDesktop = desktopQuery.matches;

    document.querySelectorAll('[data-nav-toggle]').forEach(function (toggle) {
      if (initialized.has(toggle)) return;

      const nav = getNav(toggle);
      if (!nav) return;

      initialized.add(toggle);
      setOpen(toggle, nav, false);
      if (isDesktop) nav.hidden = false;

      toggle.addEventListener('click', function () {
        setOpen(toggle, nav, nav.hidden);
      });

      nav.addEventListener('click', function (event) {
        if (event.target.closest('a')) setOpen(toggle, nav, false);
      });
    });
  }

  desktopQuery.addEventListener('change', function (event) {
    document.querySelectorAll('[data-nav-toggle]').forEach(function (toggle) {
      const nav = getNav(toggle);
      if (!nav) return;
      setOpen(toggle, nav, false);
      if (event.matches) nav.hidden = false;
    });
  });

  document.addEventListener('click', function (event) {
    const toggle = document.querySelector('[data-nav-toggle][aria-expanded="true"]');
    if (!toggle) return;

    const nav = getNav(toggle);
    if (toggle.contains(event.target) || (nav && nav.contains(event.target))) return;

    setOpen(toggle, nav, false);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;

    const toggle = document.querySelector('[data-nav-toggle][aria-expanded="true"]');
    if (!toggle) return;

    const nav = getNav(toggle);
    if (!nav) return;

    setOpen(toggle, nav, false);
    toggle.focus();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNavs);
  } else {
    initNavs();
  }

  ['htmx:afterSwap', 'htmx:afterSettle', 'htmx:historyRestore', 'htmx:load'].forEach(function (eventName) {
    document.body.addEventListener(eventName, initNavs);
  });
})();
