(function () {
  'use strict';

  const initialized = new WeakSet();
  const SESSION_SECONDS = 180;
  const ACCENTS = ['butter', 'lilac', 'coral', 'rose', 'mint', 'sky', 'lemon', 'peach'];
  const MUSIC_VOLUME = 0.35;
  const MUSIC_STORAGE_KEY = 'energyMusicEnabled';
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

  function hide(node) {
    if (node) node.hidden = true;
  }

  function show(node) {
    if (node) node.hidden = false;
  }

  function setText(node, text) {
    if (node) node.textContent = text == null ? '' : String(text);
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

  function findVibe(vibes, id) {
    return vibes.find(function (vibe) {
      return vibe.id === id;
    });
  }

  function pauseGlobalPlayer() {
    const globalAudio = document.querySelector('[data-player-audio]');
    if (globalAudio && !globalAudio.paused) {
      globalAudio.pause();
    }
  }

  function readMusicPreference() {
    try {
      return localStorage.getItem(MUSIC_STORAGE_KEY) !== 'off';
    } catch (error) {
      return true;
    }
  }

  function saveMusicPreference(enabled) {
    try {
      localStorage.setItem(MUSIC_STORAGE_KEY, enabled ? 'on' : 'off');
    } catch (error) {
      /* Storage may be unavailable; the session still works. */
    }
  }

  function initHub(root) {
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
    const dailyLink = root.querySelector('[data-energy-daily-link]');
    const randomButton = root.querySelector('[data-energy-random]');
    const matkaLink = root.querySelector('[data-energy-matka-link]');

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
      if (dailyLink && dailyVibe.url) dailyLink.href = dailyVibe.url;
    }

    modeButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        setMode(button.getAttribute('data-energy-mode'));
      });
    });

    if (randomButton) {
      randomButton.addEventListener('click', function () {
        const vibe = vibes[Math.floor(Math.random() * vibes.length)];
        if (vibe && vibe.url) window.location.href = vibe.url;
      });
    }

    setMode('mood');

    // Compatibility with old shared links like /energy/#na-nule.
    const rawHash = location.hash.replace(/^#/, '');
    if (rawHash) {
      try {
        const decoded = decodeURIComponent(rawHash);
        if (decoded === 'dyhanie-matkoy' && matkaLink) {
          window.location.replace(matkaLink.href);
          return;
        }
        const legacyVibe = findVibe(vibes, decoded);
        if (legacyVibe && legacyVibe.url) window.location.replace(legacyVibe.url);
      } catch (error) {
        /* Ignore malformed hashes. */
      }
    }
  }

  function initVibe(root) {
    if (!root || initialized.has(root)) return;

    const configNode = root.querySelector('[data-energy-config]');
    if (!configNode) return;

    let config;
    try {
      config = JSON.parse(configNode.textContent);
    } catch (error) {
      return;
    }
    const vibe = Array.isArray(config) ? config[0] : config;
    if (!vibe) return;

    const sessionEl = root.querySelector('[data-energy-session]');
    const resultEl = root.querySelector('[data-energy-result]');
    const statusEl = root.querySelector('[data-energy-status]');
    const timerEl = root.querySelector('[data-energy-timer]');
    const stageTextEl = root.querySelector('[data-energy-stage-text]');
    const breathCircleEl = root.querySelector('[data-energy-breath]');
    const breathLabelEl = root.querySelector('[data-energy-breath-label]');
    const sessionEmojiEl = root.querySelector('[data-energy-session-emoji]');
    const sessionNameEl = root.querySelector('[data-energy-session-name]');
    const sessionNoteEl = root.querySelector('[data-energy-session-note]');
    const resultEmojiEl = root.querySelector('[data-energy-result-emoji]');
    const resultNameEl = root.querySelector('[data-energy-result-name]');
    const resultPhraseEl = root.querySelector('[data-energy-result-phrase]');
    const resultLinkEl = root.querySelector('[data-energy-result-link]');
    const resultNoteEl = root.querySelector('[data-energy-result-note]');
    const pauseButton = root.querySelector('[data-energy-pause]');
    const stopButton = root.querySelector('[data-energy-stop]');
    const restartButton = root.querySelector('[data-energy-restart]');
    const copyButtons = Array.prototype.slice.call(root.querySelectorAll('[data-energy-copy-link]'));
    const audioEl = root.querySelector('[data-energy-audio]');
    const musicToggle = root.querySelector('[data-energy-music-toggle]');
    const startLabel = root.getAttribute('data-energy-start-label') || 'Начать';
    const pauseLabel = root.getAttribute('data-energy-pause-label') || 'Пауза';
    const resumeLabel = root.getAttribute('data-energy-resume-label') || 'Продолжить';

    if (!sessionEl || !resultEl || !timerEl || !stageTextEl || !breathCircleEl) return;

    initialized.add(root);

    let sessionState = null;
    let rafId = 0;
    let stageIndex = -1;
    let lastTimerText = '';
    let lastPhase = '';
    let musicEnabled = readMusicPreference();

    if (audioEl) {
      try {
        audioEl.volume = MUSIC_VOLUME;
      } catch (error) {
        /* Ignore audio setup failures; the session continues silently. */
      }
      audioEl.muted = !musicEnabled;
    } else if (musicToggle) {
      hide(musicToggle);
    }

    function setNote(node, text) {
      if (!node) return;
      if (text) {
        setText(node, text);
        show(node);
      } else {
        setText(node, '');
        hide(node);
      }
    }

    function setMusicButton() {
      if (musicToggle) {
        musicToggle.setAttribute('aria-pressed', musicEnabled ? 'true' : 'false');
      }
      if (audioEl) audioEl.muted = !musicEnabled;
    }

    function playMusic() {
      if (!audioEl || !musicEnabled) return;
      pauseGlobalPlayer();
      audioEl.muted = false;
      const attempt = audioEl.play();
      if (attempt && typeof attempt.catch === 'function') {
        attempt.catch(function () {});
      }
    }

    function pauseMusic() {
      if (audioEl && !audioEl.paused) audioEl.pause();
    }

    function resetMusic() {
      if (!audioEl) return;
      audioEl.pause();
      try {
        audioEl.currentTime = 0;
      } catch (error) {
        /* Ignore reset issues before metadata is loaded. */
      }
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
      const steps = vibe.steps || [];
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
      const breath = vibe.breath || {};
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

    function applyVibe() {
      setAccent(sessionEl, vibe.accent);
      setAccent(resultEl, vibe.accent);
      setText(sessionEmojiEl, vibe.emoji);
      setText(sessionNameEl, vibe.title);
      setNote(sessionNoteEl, vibe.note || '');
    }

    function prepareSession(options) {
      const shouldFocus = options && options.focus;
      stopRaf();
      sessionState = null;
      stageIndex = -1;
      lastTimerText = '';
      lastPhase = '';
      sessionEl.classList.remove('is-paused');
      applyVibe();
      if (breathCircleEl) {
        breathCircleEl.style.transform = prefersReducedMotion() ? 'scale(0.92)' : 'scale(0.78)';
      }
      setTimer(0);
      updateStage(0, false);
      updateBreath(0);
      if (pauseButton) setText(pauseButton, startLabel);
      hide(stopButton);
      hide(resultEl);
      show(sessionEl);
      resetMusic();
      if (statusEl) statusEl.textContent = '';
      if (shouldFocus) {
        focusNode(pauseButton || sessionEl);
        reveal(sessionEl);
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

    function startSession() {
      if (!vibe) return;
      stopRaf();
      sessionState = {
        elapsedBase: 0,
        startedAt: performance.now(),
        paused: false
      };
      stageIndex = -1;
      lastTimerText = '';
      lastPhase = '';
      sessionEl.classList.remove('is-paused');
      applyVibe();
      if (breathCircleEl) {
        breathCircleEl.style.transform = prefersReducedMotion() ? 'scale(0.92)' : 'scale(0.72)';
      }
      setTimer(0);
      updateStage(0, false);
      updateBreath(0);
      if (pauseButton) setText(pauseButton, pauseLabel);
      if (stopButton) show(stopButton);
      hide(resultEl);
      show(sessionEl);
      if (audioEl) {
        try {
          audioEl.currentTime = 0;
        } catch (error) {
          /* Ignore until metadata is available. */
        }
      }
      if (musicEnabled) playMusic();
      else pauseMusic();
      if (statusEl) {
        statusEl.textContent = 'Зарядка началась. ' +
          (vibe.note ? vibe.note + ' ' : '') +
          (stageTextEl.textContent || '');
      }
      focusNode(pauseButton || sessionEl);
      rafId = requestAnimationFrame(tick);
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
      pauseMusic();
      if (pauseButton) setText(pauseButton, resumeLabel);
      if (statusEl) statusEl.textContent = 'Пауза.';
    }

    function resumeSession() {
      if (!sessionState || !sessionState.paused) return;
      sessionState.startedAt = performance.now();
      sessionState.paused = false;
      sessionEl.classList.remove('is-paused');
      if (pauseButton) setText(pauseButton, pauseLabel);
      if (statusEl) statusEl.textContent = 'Продолжаем.';
      if (musicEnabled) playMusic();
      rafId = requestAnimationFrame(tick);
    }

    function showResult() {
      stopRaf();
      sessionState = null;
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
      resetMusic();
      hide(sessionEl);
      show(resultEl);
      if (statusEl) statusEl.textContent = 'Зарядка завершена.';
      focusNode(resultEl);
      reveal(resultEl);
    }

    function finishSession() {
      showResult();
    }

    function stopSession() {
      if (!sessionState) return;
      showResult();
    }

    if (pauseButton) {
      pauseButton.addEventListener('click', function () {
        if (!sessionState) startSession();
        else if (sessionState.paused) resumeSession();
        else pauseSession();
      });
    }

    if (stopButton) {
      stopButton.addEventListener('click', stopSession);
    }

    if (restartButton) {
      restartButton.addEventListener('click', startSession);
    }

    if (musicToggle) {
      setMusicButton();
      musicToggle.addEventListener('click', function () {
        musicEnabled = !musicEnabled;
        setMusicButton();
        saveMusicPreference(musicEnabled);
        if (statusEl) {
          statusEl.textContent = musicEnabled ? 'Музыка включена.' : 'Музыка выключена.';
        }
        if (!sessionState || sessionState.paused) return;
        if (musicEnabled) playMusic();
        else pauseMusic();
      });
    }

    copyButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        const originalLabel = button.textContent;
        copyText(location.href.split('#')[0]).then(function (copied) {
          if (!button.isConnected) return;
          if (statusEl) {
            statusEl.textContent = copied
              ? 'Ссылка скопирована.'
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

    prepareSession({ focus: false });
  }

  function initAll() {
    document.querySelectorAll('[data-energy-hub]').forEach(initHub);
    document.querySelectorAll('[data-energy-vibe]').forEach(initVibe);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }

  ['htmx:afterSwap', 'htmx:afterSettle', 'htmx:historyRestore', 'htmx:load'].forEach(function (eventName) {
    document.body.addEventListener(eventName, initAll);
  });

  document.body.addEventListener('htmx:beforeSwap', function () {
    document.querySelectorAll('[data-energy-audio]').forEach(function (audio) {
      audio.pause();
    });
  });

  const globalAudio = document.querySelector('[data-player-audio]');
  if (globalAudio) {
    globalAudio.addEventListener('play', function () {
      document.querySelectorAll('[data-energy-audio]').forEach(function (audio) {
        audio.pause();
      });
    });
  }
})();
