(function () {
  'use strict';

  const initializedCatalogs = new WeakSet();

  function initCourseFilters() {
    document.querySelectorAll('[data-course-catalog]').forEach(function (catalog) {
      if (initializedCatalogs.has(catalog)) return;

      const group = catalog.querySelector('[data-course-filters]');
      if (!group) return;

      const buttons = Array.prototype.slice.call(group.querySelectorAll('[data-course-filter]'));
      const cards = Array.prototype.slice.call(catalog.querySelectorAll('[data-offer-topics]'));
      const status = catalog.querySelector('[data-course-filter-status]');
      const empty = catalog.querySelector('[data-course-empty]');
      if (!buttons.length) return;

      initializedCatalogs.add(catalog);

      function applyFilter(filter) {
        let shown = 0;

        cards.forEach(function (card) {
          const topics = (card.getAttribute('data-offer-topics') || '')
            .split('|')
            .map(function (topic) { return topic.trim().toLowerCase(); })
            .filter(Boolean);
          const visible = filter === 'all' || topics.includes(filter);
          card.hidden = !visible;
          if (visible) shown += 1;
        });

        buttons.forEach(function (button) {
          button.setAttribute('aria-pressed', button.getAttribute('data-course-filter') === filter ? 'true' : 'false');
        });

        if (status) {
          status.textContent = shown > 0 ? `Показано программ: ${shown}` : 'По выбранной теме программ пока нет.';
        }
        if (empty) empty.hidden = shown !== 0;
      }

      buttons.forEach(function (button) {
        button.addEventListener('click', function () {
          applyFilter(button.getAttribute('data-course-filter') || 'all');
        });
      });

      applyFilter('all');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCourseFilters);
  } else {
    initCourseFilters();
  }

  ['htmx:afterSwap', 'htmx:afterSettle', 'htmx:historyRestore', 'htmx:load'].forEach(function (eventName) {
    document.body.addEventListener(eventName, initCourseFilters);
  });
})();
