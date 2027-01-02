(function () {
  'use strict';

  const initialized = new WeakSet();
  const syncers = new WeakMap();
  const SESSION_SECONDS = 180;
  const ACCENTS = ['butter', 'lilac', 'coral', 'rose', 'mint', 'sky', 'lemon', 'peach'];
  const reduceMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  function prefersReducedMotion() {
    return Boolean(reduceMotionQuery && reduceMotionQuery.matches);
  }

  function formatTime(seconds) {
    const total = Math.max(0, Math.ceil(seconds));
    const minutes = Math.floor(total / 60);
    const rest = total % 60;
    return String(minutes).padStart(2, '0') + ':' + String(rest).padStart(2, '0');
  }

  function moscowDate() {
    try {
      const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Moscow',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      });
      const parts = {};
      formatter.formatToParts(new Date()).forEach(function (part) {
        parts[part.type] = part.value;
      });
      if (parts.year && parts.month && parts.day) {
        return {
          year: Number(parts.year),
          month: Number(parts.month),
          day: Number(parts.day)
        };
      }
    } catch (error) {
      /* Older browsers: fall back to the local date. */
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  }

  function dailyVibeIndex(length) {
    const parts = moscowDate();
    const dayNumber = Math.floor(Date.UTC(parts.year, parts.month - 1, parts.day) / 86400000);
    return ((dayNumber % length) + length) % length;
  }

  function copyFallback(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-9999px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();

    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (error) {
      copied = false;
    }

    area.remove();
    return copied;
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text)
        .then(function () { return true; })
        .catch(function () { return copyFallback(text); });
    }
    return Promise.resolve(copyFallback(text));
  }

  function initEnergy(root) {
    if (!root || initialized.has(root)) return;

    const configNode = root.querySelector('[data-energy-config]');
    if (!configNode) return;

    let vibes;
    try {
      vibes = JSON.parse(configNode.textContent);
    } catch (error) {
      return;
    }
    if (!Array.isArray(vibes) || !vibes.length) return;

    const picker = root.querySelector('[data-energy-picker]');
    const sessionEl = root.querySelector('[data-energy-session]');
    const resultEl = root.querySelector('[data-energy-result]');
    const statusEl = root.querySelector('[data-energy-status]');
    if (!picker || !sessionEl || !resultEl) return;

    initialized.add(root);

    const modeButtons = Array.prototype.slice.call(root.querySelectorAll('[data-energy-mode]'));
    const panels = {};
    Array.prototype.forEach.call(root.querySelectorAll('[data-energy-panel]'), function (panel) {
      panels[panel.getAttribute('data-energy-panel')] = panel;
    });

    const dailyCard = root.querySelector('[data-energy-daily-card]');
    const dailyEmojiEl = root.querySelector('[data-energy-daily-emoji]');
    const dailyTitleEl = root.querySelector('[data-energy-daily-title]');
    const dailyTaglineEl = root.querySelector('[data-energy-daily-tagline]');
    const dailyStartButton = root.querySelector('[data-energy-start-daily]');
    const randomStartButton = root.querySelector('[data-energy-start-random]');
    const pauseButton = root.querySelector('[data-energy-pause]');
    const stopButton = root.querySelector('[data-energy-stop]');
    const restartButton = root.querySelector('[data-energy-restart]');
    const backButton = root.querySelector('[data-energy-back]');
    const timerEl = root.querySelector('[data-energy-timer]');
    const sessionEmojiEl = root.querySelector('[data-energy-session-emoji]');
    const sessionNameEl = root.querySelector('[data-energy-session-name]');
    const stageTextEl = root.querySelector('[data-energy-stage-text]');
    const breathCircleEl = root.querySelector('[data-energy-breath]');
    const breathLabelEl = root.querySelector('[data-energy-breath-label]');
    const resultEmojiEl = root.querySelector('[data-energy-result-emoji]');
    const resultNameEl = root.querySelector('[data-energy-result-name]');
    const resultPhraseEl = root.querySelector('[data-energy-result-phrase]');
    const resultLinkEl = root.querySelector('[data-energy-result-link]');
    const sessionNoteEl = root.querySelector('[data-energy-session-note]');
    const resultNoteEl = root.querySelector('[data-energy-result-note]');
    const copyButtons = Array.prototype.slice.call(root.querySelectorAll('[data-energy-copy-link]'));

    if (!stageTextEl || !breathCircleEl || !timerEl) return;

    let currentVibe = null;
    let lastVibeId = null;
    let sessionState = null;
    let rafId = 0;
    let stageIndex = -1;
    let lastTimerText = '';
    let lastPhase = '';

    function setText(node, text) {
      if (node) node.textContent = text == null ? '' : String(text);
    }

    function hide(node) {
      if (node) node.hidden = true;
    }

    function show(node) {
      if (node) node.hidden = false;
    }

    function setNote(node, text) {
      if (!node) return;
      if (text) {
        node.textContent = text;
        show(node);
      } else {
        node.textContent = '';
        hide(node);
      }
    }

    function setAccent(node, accent) {
      if (!node) return;
      ACCENTS.forEach(function (name) {
        node.classList.remove('energy-accent--' + name);
      });
      if (accent) node.classList.add('energy-accent--' + accent);
    }

    function focusNode(node) {
      if (!node) return;
      try {
        node.focus({ preventScroll: true });
      } catch (error) {
        node.focus();
      }
    }

    function reveal(node) {
      if (!node || !node.scrollIntoView) return;
      node.scrollIntoView({
        block: 'center',
        behavior: prefersReducedMotion() ? 'auto' : 'smooth'
      });
    }

    function findVibe(id) {
      return vibes.find(function (vibe) {
        return vibe.id === id;
      });
    }

    function hashVibe() {
      const raw = location.hash.replace(/^#/, '');
      if (!raw) return null;
      try {
        return findVibe(decodeURIComponent(raw)) || null;
      } catch (error) {
        return null;
      }
    }

    function syncFromHash() {
      const vibe = hashVibe();
      if (vibe) {
        if (!(currentVibe && currentVibe.id === vibe.id && !sessionEl.hidden)) {
          prepareSession(vibe);
        }
        return;
      }
      if (!location.hash && (!sessionEl.hidden || !resultEl.hidden)) {
        returnToPicker();
      }
    }

    function shareUrlFor(vibe) {
      const base = location.href.split('#')[0];
      return vibe ? base + '#' + vibe.id : base;
    }

    function setUrlVibe(vibe) {
      try {
        let state = history.state;
        if (!state || typeof state !== 'object') state = {};
        state = Object.assign({}, state, { energyVibe: vibe ? vibe.id : null });
        history.replaceState(state, '', shareUrlFor(vibe));
      } catch (error) {
        /* No History API: the links still work, just without URL updates. */
      }
    }

    function setMode(mode) {
      modeButtons.forEach(function (button) {
        const active = button.getAttribute('data-energy-mode') === mode;
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      Object.keys(panels).forEach(function (name) {
        panels[name].hidden = name !== mode;
      });
    }

    const dailyVibe = vibes[dailyVibeIndex(vibes.length)];
    if (dailyVibe) {
      setText(dailyEmojiEl, dailyVibe.emoji);
      setText(dailyTitleEl, dailyVibe.title);
      setText(dailyTaglineEl, dailyVibe.tagline);
      setAccent(dailyCard, dailyVibe.accent);
    }

    function stopRaf() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function elapsedSeconds() {
      if (!sessionState) return 0;
      if (sessionState.paused) return sessionState.elapsedBase;
      return sessionState.elapsedBase + (performance.now() - sessionState.startedAt) / 1000;
    }

    function setTimer(seconds) {
      const remaining = Math.max(0, SESSION_SECONDS - seconds);
      const text = formatTime(remaining);
      if (text !== lastTimerText) {
        lastTimerText = text;
        timerEl.textContent = text;
      }
    }

    function updateStage(seconds, announce) {
      const steps = currentVibe && currentVibe.steps ? currentVibe.steps : [];
      if (!steps.length) return;
      let index = 0;
      for (let i = 0; i < steps.length; i += 1) {
        if (seconds >= Number(steps[i].at)) index = i;
        else break;
      }
      if (index === stageIndex) return;
      stageIndex = index;
      const step = steps[index];
      if (!step) return;
      setText(stageTextEl, step.text);
      if (announce !== false && statusEl) statusEl.textContent = step.text;
    }

    function updateBreath(seconds) {
      const breath = (currentVibe && currentVibe.breath) || {};
      const inhale = Math.max(0.1, Number(breath.inhale) || 4);
      const hold = Math.max(0, Number(breath.hold) || 0);
      const exhale = Math.max(0.1, Number(breath.exhale) || 4);
      const cycle = inhale + hold + exhale;
      const position = seconds % cycle;
      let phase = 'exhale';
      let progress = 0;
      if (position < inhale) {
        phase = 'inhale';
        progress = position / inhale;
      } else if (position < inhale + hold) {
        phase = 'hold';
        progress = 1;
      } else {
        phase = 'exhale';
        progress = 1 - (position - inhale - hold) / exhale;
      }
      if (phase !== lastPhase) {
        lastPhase = phase;
        setText(breathLabelEl, phase === 'inhale' ? 'Вдох' : phase === 'hold' ? 'Задержка' : 'Выдох');
      }
      if (!prefersReducedMotion()) {
        const eased = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, progress)));
        breathCircleEl.style.transform = 'scale(' + (0.72 + 0.28 * eased).toFixed(3) + ')';
      }
    }

    function tick() {
      if (!sessionState || !root.isConnected) {
        stopRaf();
        return;
      }
      const seconds = elapsedSeconds();
      if (seconds >= SESSION_SECONDS) {
        finishSession();
        return;
      }
      setTimer(seconds);
      updateStage(seconds, true);
      updateBreath(seconds);
      rafId = requestAnimationFrame(tick);
    }

    function startSession(vibe) {
      if (!vibe) return;
      stopRaf();
      currentVibe = vibe;
      lastVibeId = vibe.id;
      sessionState = {
        elapsedBase: 0,
        startedAt: performance.now(),
        paused: false
      };
      stageIndex = -1;
      lastTimerText = '';
      lastPhase = '';
      sessionEl.classList.remove('is-paused');
      if (breathCircleEl) {
        breathCircleEl.style.transform = prefersReducedMotion() ? 'scale(0.92)' : 'scale(0.72)';
      }
      setAccent(sessionEl, vibe.accent);
      setAccent(resultEl, vibe.accent);
      setText(sessionEmojiEl, vibe.emoji);
      setText(sessionNameEl, vibe.title);
      setNote(sessionNoteEl, vibe.note || '');
      setTimer(0);
      updateStage(0, false);
      updateBreath(0);
      if (pauseButton) setText(pauseButton, 'Пауза');
      if (stopButton) setText(stopButton, 'Закончить');
      setUrlVibe(vibe);
      hide(picker);
      hide(resultEl);
      show(sessionEl);
      if (statusEl) {
        statusEl.textContent = 'Зарядка началась. ' +
          (vibe.note ? vibe.note + ' ' : '') +
          (stageTextEl.textContent || '');
      }
      focusNode(pauseButton || sessionEl);
      reveal(sessionEl);
      rafId = requestAnimationFrame(tick);
    }

    function prepareSession(vibe) {
      if (!vibe) return;
      stopRaf();
      currentVibe = vibe;
      lastVibeId = vibe.id;
      sessionState = null;
      stageIndex = -1;
      lastTimerText = '';
      lastPhase = '';
      sessionEl.classList.remove('is-paused');
      if (breathCircleEl) {
        breathCircleEl.style.transform = prefersReducedMotion() ? 'scale(0.92)' : 'scale(0.78)';
      }
      setAccent(sessionEl, vibe.accent);
      setAccent(resultEl, vibe.accent);
      setText(sessionEmojiEl, vibe.emoji);
      setText(sessionNameEl, vibe.title);
      setNote(sessionNoteEl, vibe.note || '');
      setTimer(0);
      updateStage(0, false);
      updateBreath(0);
      if (pauseButton) setText(pauseButton, 'Начать');
      if (stopButton) setText(stopButton, 'Назад');
      setUrlVibe(vibe);
      hide(picker);
      hide(resultEl);
      show(sessionEl);
      if (statusEl) {
        statusEl.textContent = 'Зарядка готова. Нажми «Начать».' +
          (vibe.note ? ' ' + vibe.note : '');
      }
      focusNode(pauseButton || sessionEl);
      reveal(sessionEl);
    }

    function pauseSession() {
      if (!sessionState || sessionState.paused) return;
      const seconds = elapsedSeconds();
      sessionState.elapsedBase = seconds;
      sessionState.paused = true;
      stopRaf();
      setTimer(seconds);
      updateStage(seconds, false);
      updateBreath(seconds);
      sessionEl.classList.add('is-paused');
      if (pauseButton) setText(pauseButton, 'Продолжить');
      if (statusEl) statusEl.textContent = 'Пауза.';
    }

    function resumeSession() {
      if (!sessionState || !sessionState.paused) return;
      sessionState.startedAt = performance.now();
      sessionState.paused = false;
      sessionEl.classList.remove('is-paused');
      if (pauseButton) setText(pauseButton, 'Пауза');
      if (statusEl) statusEl.textContent = 'Продолжаем.';
      rafId = requestAnimationFrame(tick);
    }

    function showResult(vibe) {
      if (!vibe) return;
      setAccent(resultEl, vibe.accent);
      setText(resultEmojiEl, vibe.emoji);
      setText(resultNameEl, vibe.title);
      setText(resultPhraseEl, vibe.final);
      setNote(resultNoteEl, vibe.note || '');
      if (resultLinkEl) {
        if (vibe.link && vibe.link.href) {
          resultLinkEl.href = vibe.link.href;
          setText(resultLinkEl, vibe.link.title || 'Открыть материал');
          show(resultLinkEl);
        } else {
          hide(resultLinkEl);
          resultLinkEl.removeAttribute('href');
          setText(resultLinkEl, '');
        }
      }
      hide(picker);
      hide(sessionEl);
      show(resultEl);
      if (statusEl) statusEl.textContent = 'Зарядка завершена.';
      focusNode(resultEl);
      reveal(resultEl);
    }

    function finishSession() {
      stopRaf();
      sessionState = null;
      if (currentVibe) showResult(currentVibe);
    }

    function stopSession() {
      stopRaf();
      sessionState = null;
      if (currentVibe) showResult(currentVibe);
    }

    function returnToPicker() {
      stopRaf();
      sessionState = null;
      sessionEl.classList.remove('is-paused');
      setUrlVibe(null);
      setMode('mood');
      hide(sessionEl);
      hide(resultEl);
      show(picker);
      const first = root.querySelector('[data-energy-start]');
      if (first) {
        focusNode(first);
        reveal(first);
      }
    }

    function pickRandomVibe() {
      if (vibes.length === 1) return vibes[0];
      let index = Math.floor(Math.random() * vibes.length);
      if (vibes[index].id === lastVibeId) index = (index + 1) % vibes.length;
      return vibes[index];
    }

    modeButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        setMode(button.getAttribute('data-energy-mode'));
      });
    });

    Array.prototype.forEach.call(root.querySelectorAll('[data-energy-start]'), function (button) {
      button.addEventListener('click', function (event) {
        if (
          event &&
          (event.defaultPrevented || event.button !== 0 || event.metaKey ||
            event.ctrlKey || event.shiftKey || event.altKey)
        ) {
          return;
        }
        if (event) event.preventDefault();
        startSession(findVibe(button.getAttribute('data-energy-start')));
      });
    });

    if (dailyStartButton) {
      dailyStartButton.addEventListener('click', function () {
        startSession(dailyVibe);
      });
    }

    if (randomStartButton) {
      randomStartButton.addEventListener('click', function () {
        startSession(pickRandomVibe());
      });
    }

    if (pauseButton) {
      pauseButton.addEventListener('click', function () {
        if (!sessionState) startSession(currentVibe);
        else if (sessionState.paused) resumeSession();
        else pauseSession();
      });
    }

    if (stopButton) {
      stopButton.addEventListener('click', function () {
        if (!sessionState) returnToPicker();
        else stopSession();
      });
    }

    if (restartButton) {
      restartButton.addEventListener('click', function () {
        startSession(currentVibe);
      });
    }

    if (backButton) {
      backButton.addEventListener('click', returnToPicker);
    }

    copyButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        if (!currentVibe) return;
        const originalLabel = button.textContent;
        copyText(shareUrlFor(currentVibe)).then(function (copied) {
          if (!button.isConnected) return;
          if (statusEl) {
            statusEl.textContent = copied
              ? 'Ссылка на вайбик скопирована.'
              : 'Не удалось скопировать ссылку.';
          }
          if (copied) {
            button.textContent = 'Скопировано';
            window.setTimeout(function () {
              if (button.isConnected) button.textContent = originalLabel;
            }, 1800);
          }
        });
      });
    });

    setMode('mood');
    hide(sessionEl);
    hide(resultEl);
    show(picker);
    if (statusEl) statusEl.textContent = '';
    syncers.set(root, syncFromHash);
    syncFromHash();
  }

  function initAll() {
    document.querySelectorAll('[data-energy]').forEach(initEnergy);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }

  ['htmx:afterSwap', 'htmx:afterSettle', 'htmx:historyRestore', 'htmx:load'].forEach(function (eventName) {
    document.body.addEventListener(eventName, initAll);
  });

  window.addEventListener('hashchange', function () {
    const root = document.querySelector('[data-energy]');
    if (!root) return;
    const sync = syncers.get(root);
    if (sync) sync();
  });
})();
