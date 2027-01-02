(function () {
  'use strict';

  const desktopQuery = window.matchMedia('(min-width: 64rem)');
  const initialized = new WeakSet();

  function getNav(toggle) {
    const id = toggle.getAttribute('aria-controls');
    const nav = id ? document.getElementById(id) : null;
    return nav || toggle.parentElement.querySelector('[data-nav]');
  }

  function setOpen(toggle, open) {
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Меню');
  }

  function initNavs() {
    document.querySelectorAll('[data-nav-toggle]').forEach(function (toggle) {
      if (initialized.has(toggle)) return;

      const nav = getNav(toggle);
      if (!nav) return;

      initialized.add(toggle);
      setOpen(toggle, false);

      toggle.addEventListener('click', function () {
        setOpen(toggle, toggle.getAttribute('aria-expanded') !== 'true');
      });

      nav.addEventListener('click', function (event) {
        if (event.target.closest('a')) setOpen(toggle, false);
      });
    });
  }

  desktopQuery.addEventListener('change', function () {
    document.querySelectorAll('[data-nav-toggle]').forEach(function (toggle) {
      setOpen(toggle, false);
    });
  });

  document.addEventListener('click', function (event) {
    const toggle = document.querySelector('[data-nav-toggle][aria-expanded="true"]');
    if (!toggle) return;

    const nav = getNav(toggle);
    if (toggle.contains(event.target) || (nav && nav.contains(event.target))) return;

    setOpen(toggle, false);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;

    const toggle = document.querySelector('[data-nav-toggle][aria-expanded="true"]');
    if (!toggle) return;

    setOpen(toggle, false);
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
