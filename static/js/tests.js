(function () {
  'use strict';

  const initializedTests = new WeakSet();

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function appendParagraphs(container, text) {
    String(text || '').split(/\n\s*\n/).forEach(function (part) {
      const paragraph = part.trim();
      if (paragraph) container.appendChild(element('p', '', paragraph));
    });
  }

  function sumDigits(value) {
    return String(Math.abs(value)).split('').reduce(function (sum, digit) {
      return sum + Number(digit);
    }, 0);
  }

  function reduceArcana(value) {
    let result = Math.abs(value);
    while (result > 22) result = sumDigits(result);
    return result === 0 ? 22 : result;
  }

  function parseDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const parts = value.split('-').map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    if (
      date.getFullYear() !== parts[0] ||
      date.getMonth() !== parts[1] - 1 ||
      date.getDate() !== parts[2]
    ) {
      return null;
    }
    return { year: parts[0], month: parts[1], day: parts[2] };
  }

  function todayString() {
    const now = new Date();
    const pad = function (value) { return String(value).padStart(2, '0'); };
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }

  function offerNodes(root) {
    return Array.prototype.slice.call(root.querySelectorAll('[data-test-offer]'));
  }

  function hideOffers(root) {
    offerNodes(root).forEach(function (node) { node.hidden = true; });
    const title = root.querySelector('[data-test-offers-title]');
    if (title) title.hidden = true;
  }

  function showOffers(root, resultId) {
    let shown = 0;
    offerNodes(root).forEach(function (node) {
      const matches = node.getAttribute('data-test-offer') === resultId;
      node.hidden = !matches;
      if (matches) shown += 1;
    });
    const title = root.querySelector('[data-test-offers-title]');
    if (title) title.hidden = shown === 0;
  }

  function initTest(root) {
    if (!root || initializedTests.has(root)) return;

    const stage = root.querySelector('[data-test-stage]');
    const configNode = root.querySelector('[data-test-config]');
    if (!stage || !configNode) return;

    initializedTests.add(root);

    let config;
    try {
      config = JSON.parse(configNode.textContent);
    } catch (error) {
      stage.appendChild(element('p', 'test__error', 'Не удалось загрузить тест. Обновите страницу.'));
      return;
    }

    const testId = root.dataset.testId || 'test';
    const engine = config.engine || 'quiz';
    const results = Array.isArray(config.results) ? config.results : [];

    function clearStage() {
      stage.textContent = '';
    }

    function showError(message) {
      clearStage();
      stage.appendChild(element('p', 'test__error', message));
    }

    function paragraphBlock(className, text) {
      const block = element('div', className);
      appendParagraphs(block, text);
      return block;
    }

    function resultActions(onRestart) {
      const actions = element('div', 'test__actions');
      const restart = element('button', 'button button--ghost', 'Пройти ещё раз');
      restart.type = 'button';
      restart.addEventListener('click', onRestart);
      actions.appendChild(restart);
      return actions;
    }

    function renderResult(result, onRestart, matrixValues) {
      if (!result) {
        hideOffers(root);
        showError('Не удалось подобрать результат. Попробуйте ещё раз.');
        return;
      }

      hideOffers(root);
      clearStage();

      const wrap = element('div', 'test__result');

      if (matrixValues) {
        const grid = element('div', 'test__matrix-grid');
        matrixValues.forEach(function (point) {
          const item = element('div', 'test__matrix-point');
          item.appendChild(element('span', 'test__matrix-value', String(point.value)));
          item.appendChild(element('span', 'test__matrix-label', point.label));
          grid.appendChild(item);
        });
        wrap.appendChild(grid);
      }

      wrap.appendChild(element('p', 'eyebrow', 'Ваш результат'));
      wrap.appendChild(element('h2', 'test__result-title', result.title || 'Результат'));
      wrap.appendChild(paragraphBlock('test__result-description', result.description));
      wrap.appendChild(resultActions(onRestart));
      stage.appendChild(wrap);

      showOffers(root, result.id);
    }

    function computeTotals(answers, questions) {
      const totals = {};
      answers.forEach(function (optionIndex, questionIndex) {
        const question = questions[questionIndex];
        const option = question && question.options ? question.options[optionIndex] : null;
        if (!option || !option.scores) return;
        Object.keys(option.scores).forEach(function (key) {
          totals[key] = (totals[key] || 0) + Number(option.scores[key] || 0);
        });
      });
      return totals;
    }

    function findRangeResult(totals) {
      const dimension = config.result_dimension;
      const total = dimension
        ? Number(totals[dimension] || 0)
        : Object.keys(totals).reduce(function (sum, key) { return sum + Number(totals[key] || 0); }, 0);

      return results.find(function (result) {
        return result.range &&
          total >= Number(result.range.min) &&
          total <= Number(result.range.max);
      }) || null;
    }

    function findTopResult(totals) {
      let best = null;
      let bestScore = -Infinity;
      results.forEach(function (result) {
        const score = Number(totals[result.dimension] || 0);
        if (score > bestScore) {
          best = result;
          bestScore = score;
        }
      });
      return best;
    }

    function initQuiz() {
      const questions = Array.isArray(config.questions) ? config.questions : [];
      if (!questions.length) {
        showError('В этом тесте пока нет вопросов.');
        return;
      }

      let index = 0;
      let selected = null;
      let answers = questions.map(function () { return null; });

      function resolveResult() {
        const totals = computeTotals(answers, questions);
        if (config.scoring === 'top') return findTopResult(totals);
        return findRangeResult(totals);
      }

      function restart() {
        index = 0;
        selected = null;
        answers = questions.map(function () { return null; });
        hideOffers(root);
        renderQuestion();
      }

      function renderQuestion() {
        clearStage();
        selected = answers[index];

        const progress = element('div', 'test__progress');
        progress.appendChild(element('span', '', `Вопрос ${index + 1} из ${questions.length}`));
        stage.appendChild(progress);

        const bar = element('div', 'test__progress-bar');
        bar.setAttribute('aria-hidden', 'true');
        const fill = element('span');
        fill.style.width = `${((index + 1) / questions.length) * 100}%`;
        bar.appendChild(fill);
        stage.appendChild(bar);

        const question = questions[index];
        const heading = element('h2', 'test__question', question.text || '');
        heading.id = `test-question-${testId}`;
        stage.appendChild(heading);

        const options = element('div', 'test__options');
        options.setAttribute('role', 'radiogroup');
        options.setAttribute('aria-labelledby', heading.id);

        (question.options || []).forEach(function (option, optionIndex) {
          const label = element('label', 'test__option');
          const input = document.createElement('input');
          input.type = 'radio';
          input.name = `test-${testId}-q${index}`;
          input.value = String(optionIndex);
          input.checked = answers[index] === optionIndex;
          input.classList.add('ym-disable-keys');

          const mark = element('span', 'test__option-mark');
          mark.setAttribute('aria-hidden', 'true');
          const text = element('span', 'test__option-text', option.text || '');

          input.addEventListener('change', function () {
            selected = optionIndex;
            next.disabled = selected === null;
          });

          label.appendChild(input);
          label.appendChild(mark);
          label.appendChild(text);
          options.appendChild(label);
        });

        stage.appendChild(options);

        const actions = element('div', 'test__actions');

        if (index > 0) {
          const back = element('button', 'button button--ghost', 'Назад');
          back.type = 'button';
          back.addEventListener('click', function () {
            index -= 1;
            selected = answers[index];
            renderQuestion();
          });
          actions.appendChild(back);
        }

        const next = element(
          'button',
          'button button--primary',
          index === questions.length - 1 ? 'Показать результат' : 'Далее'
        );
        next.type = 'button';
        next.disabled = selected === null;
        next.addEventListener('click', function () {
          if (selected === null) return;
          answers[index] = selected;
          if (index === questions.length - 1) {
            const result = resolveResult();
            renderResult(result, restart);
          } else {
            index += 1;
            selected = null;
            renderQuestion();
          }
        });
        actions.appendChild(next);
        stage.appendChild(actions);
      }

      renderQuestion();
    }

    function initMatrix() {
      if (!results.length) {
        showError('В этом расчёте пока нет результатов.');
        return;
      }

      function renderForm() {
        clearStage();
        hideOffers(root);

        const form = element('form', 'test__form');
        form.noValidate = true;

        const heading = element('h2', 'test__question', 'Введите дату рождения');
        form.appendChild(heading);

        const field = element('div', 'test__field');
        const label = element('label', '', 'Дата рождения');
        label.htmlFor = `test-birth-${testId}`;
        const input = document.createElement('input');
        input.type = 'date';
        input.id = `test-birth-${testId}`;
        input.name = 'birth-date';
        input.className = 'test__date';
        input.classList.add('ym-disable-keys');
        input.min = '1900-01-01';
        input.max = todayString();
        input.required = true;
        field.appendChild(label);
        field.appendChild(input);
        form.appendChild(field);

        const hint = element(
          'p',
          'test__hint',
          'Например, 14.06.1990. Дата не сохраняется и никуда не отправляется.'
        );
        form.appendChild(hint);

        const error = element('p', 'test__error', '');
        error.setAttribute('role', 'alert');
        error.hidden = true;
        form.appendChild(error);

        const button = element('button', 'button button--primary', 'Рассчитать');
        button.type = 'submit';
        form.appendChild(button);

        form.addEventListener('submit', function (event) {
          event.preventDefault();
          error.hidden = true;

          const value = input.value;
          if (!value) {
            error.textContent = 'Пожалуйста, укажите дату рождения.';
            error.hidden = false;
            return;
          }

          const date = parseDate(value);
          if (!date || date.year < 1900 || value > todayString()) {
            error.textContent = 'Проверьте дату: она должна быть реальной и не находиться в будущем.';
            error.hidden = false;
            return;
          }

          const dayEnergy = reduceArcana(date.day);
          const monthEnergy = reduceArcana(date.month);
          const yearEnergy = reduceArcana(date.year);
          const support = reduceArcana(dayEnergy + monthEnergy + yearEnergy);

          const result = results.find(function (item) {
            return item.range &&
              support >= Number(item.range.min) &&
              support <= Number(item.range.max);
          });

          renderResult(
            result,
            renderForm,
            [
              { label: 'Личная сила', value: dayEnergy },
              { label: 'Вдохновение', value: monthEnergy },
              { label: 'Ресурс', value: yearEnergy },
              { label: 'Опора', value: support }
            ]
          );
        });

        stage.appendChild(form);
      }

      renderForm();
    }

    if (engine === 'matrix') {
      initMatrix();
    } else {
      initQuiz();
    }
  }

  function initTests() {
    document.querySelectorAll('[data-test-engine]').forEach(initTest);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTests);
  } else {
    initTests();
  }

  ['htmx:afterSwap', 'htmx:afterSettle', 'htmx:historyRestore', 'htmx:load'].forEach(function (eventName) {
    document.body.addEventListener(eventName, initTests);
  });
})();
