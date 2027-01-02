(function () {
  'use strict';

  const STORAGE_KEY = 'femflowCookieConsent';

  function hasConsent() {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'accepted';
    } catch (error) {
      return false;
    }
  }

  function saveConsent() {
    try {
      localStorage.setItem(STORAGE_KEY, 'accepted');
    } catch (error) {
      /* Storage may be unavailable; the banner just closes for this view. */
    }
  }

  function initCookieBanners() {
    if (hasConsent()) return;
    document.querySelectorAll('[data-cookie-banner]').forEach(function (banner) {
      banner.hidden = false;
    });
  }

  document.addEventListener('click', function (event) {
    const button = event.target.closest('[data-cookie-accept]');
    if (!button) return;
    saveConsent();
    const banner = button.closest('[data-cookie-banner]');
    if (banner) banner.hidden = true;
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCookieBanners);
  } else {
    initCookieBanners();
  }

  ['htmx:afterSwap', 'htmx:afterSettle', 'htmx:historyRestore', 'htmx:load'].forEach(function (eventName) {
    document.body.addEventListener(eventName, initCookieBanners);
  });
})();
