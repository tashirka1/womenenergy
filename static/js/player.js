(function () {
  'use strict';

  const player = document.querySelector('[data-player]');
  if (!player) return;

  const audio = player.querySelector('[data-player-audio]');
  if (!audio) return;

  const toggleButton = player.querySelector('[data-player-toggle]');
  const muteButton = player.querySelector('[data-player-mute]');
  const seek = player.querySelector('[data-player-seek]');
  const titleElement = player.querySelector('[data-player-title]');
  const subtitleElement = player.querySelector('[data-player-subtitle]');
  const currentElement = player.querySelector('[data-player-current]');
  const durationElement = player.querySelector('[data-player-duration]');
  const statusElement = player.querySelector('[data-player-status]');

  const playIcon = player.querySelector('[data-player-icon="play"]');
  const pauseIcon = player.querySelector('[data-player-icon="pause"]');
  const volumeIcon = player.querySelector('[data-player-icon="volume"]');
  const mutedIcon = player.querySelector('[data-player-icon="muted"]');

  const state = {
    src: '',
    title: '',
    subtitle: ''
  };

  function normalizeUrl(value) {
    if (!value) return '';
    try {
      return new URL(value, window.location.href).href;
    } catch (error) {
      return value;
    }
  }

  function formatTime(seconds) {
    let total = Number(seconds);
    if (!Number.isFinite(total) || total < 0) total = 0;
    total = Math.floor(total);

    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    const pad = (value) => String(value).padStart(2, '0');

    return hours > 0
      ? `${hours}:${pad(minutes)}:${pad(secs)}`
      : `${minutes}:${pad(secs)}`;
  }

  function setHidden(element, hidden) {
    if (!element) return;
    if (hidden) {
      element.setAttribute('hidden', '');
    } else {
      element.removeAttribute('hidden');
    }
  }

  function announce(message) {
    if (statusElement) statusElement.textContent = message;
  }

  function showPlayer() {
    if (player.hidden) player.hidden = false;
    document.body.classList.add('has-player');
  }

  function updatePlayButton() {
    const playing = !audio.paused && !audio.ended;
    setHidden(playIcon, playing);
    setHidden(pauseIcon, !playing);
    if (toggleButton) {
      toggleButton.setAttribute('aria-label', playing ? 'Пауза' : 'Воспроизвести');
    }
  }

  function updateMuteButton() {
    setHidden(volumeIcon, audio.muted);
    setHidden(mutedIcon, !audio.muted);
    if (muteButton) {
      muteButton.setAttribute('aria-label', audio.muted ? 'Включить звук' : 'Выключить звук');
      muteButton.setAttribute('aria-pressed', audio.muted ? 'true' : 'false');
    }
  }

  function updateProgress() {
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    const current = Number.isFinite(audio.currentTime) && audio.currentTime > 0
      ? Math.min(audio.currentTime, duration || audio.currentTime)
      : 0;
    const percent = duration > 0 ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0;

    if (currentElement) currentElement.textContent = formatTime(current);
    if (durationElement) durationElement.textContent = formatTime(duration);

    if (seek) {
      seek.value = String(percent);
      seek.style.setProperty('--seek-progress', `${percent}%`);
      seek.setAttribute('aria-valuetext', `${formatTime(current)} из ${formatTime(duration)}`);
    }
  }

  function statusLabel() {
    return state.title || 'аудиотрек';
  }

  function applyTrack(data) {
    const source = normalizeUrl(data.src);
    if (!source) return false;

    state.src = source;
    state.title = data.title || 'Аудиотрек';
    state.subtitle = data.subtitle || '';

    audio.src = source;
    audio.preload = 'metadata';
    audio.load();

    if (titleElement) titleElement.textContent = state.title;
    if (subtitleElement) subtitleElement.textContent = state.subtitle;

    if (seek) {
      seek.value = '0';
      seek.style.setProperty('--seek-progress', '0%');
      seek.setAttribute('aria-valuetext', '0:00 из 0:00');
    }
    if (currentElement) currentElement.textContent = '0:00';
    if (durationElement) durationElement.textContent = '0:00';

    updateMediaSessionMetadata();
    return true;
  }

  function playCurrent() {
    if (!state.src) return;
    if (audio.ended) audio.currentTime = 0;

    const promise = audio.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(function () {
        announce('Не удалось запустить воспроизведение. Нажмите ещё раз.');
        updatePlayButton();
        syncTriggers();
      });
    }
  }

  function toggleCurrent() {
    if (!state.src) return;
    if (audio.paused || audio.ended) {
      playCurrent();
    } else {
      audio.pause();
    }
  }

  function startFromTrigger(trigger) {
    const source = normalizeUrl(trigger.dataset.audioSrc);
    if (!source) return;

    showPlayer();

    if (state.src === source) {
      toggleCurrent();
      return;
    }

    const applied = applyTrack({
      src: trigger.dataset.audioSrc,
      title: trigger.dataset.audioTitle,
      subtitle: trigger.dataset.audioSubtitle
    });

    if (!applied) return;
    announce(`Загрузка: ${statusLabel()}`);
    playCurrent();
  }

  function syncTriggers() {
    const triggers = document.querySelectorAll('[data-audio-trigger]');
    const playing = !audio.paused && !audio.ended;

    triggers.forEach(function (trigger) {
      const sameTrack = Boolean(state.src) && normalizeUrl(trigger.dataset.audioSrc) === state.src;
      const active = sameTrack && playing;
      const embed = trigger.closest('.audio-embed');
      const label = trigger.querySelector('[data-audio-label]');
      const triggerPlayIcon = trigger.querySelector('[data-audio-icon="play"]');
      const triggerPauseIcon = trigger.querySelector('[data-audio-icon="pause"]');

      trigger.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (label) label.textContent = active ? 'Пауза' : 'Слушать';
      setHidden(triggerPlayIcon, active);
      setHidden(triggerPauseIcon, !active);

      if (embed) embed.classList.toggle('is-playing', active);
    });
  }

  function updateMediaSessionMetadata() {
    if (!('mediaSession' in navigator) || !('MediaMetadata' in window)) return;
    if (!state.title) return;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: state.title,
      artist: state.subtitle || 'Женская энергия',
      album: 'Женская энергия'
    });
  }

  function setupMediaSession() {
    if (!('mediaSession' in navigator)) return;

    const actions = {
      play: function () {
        if (state.src) playCurrent();
      },
      pause: function () {
        audio.pause();
      },
      seekto: function (details) {
        if (Number.isFinite(details.seekTime)) {
          audio.currentTime = details.seekTime;
        }
      },
      seekbackward: function (details) {
        audio.currentTime = Math.max(0, audio.currentTime - (details.seekOffset || 10));
      },
      seekforward: function (details) {
        const limit = Number.isFinite(audio.duration) ? audio.duration : audio.currentTime;
        audio.currentTime = Math.min(limit, audio.currentTime + (details.seekOffset || 10));
      }
    };

    Object.keys(actions).forEach(function (action) {
      try {
        navigator.mediaSession.setActionHandler(action, actions[action]);
      } catch (error) {
        /* Действие не поддерживается браузером. */
      }
    });
  }

  if (toggleButton) {
    toggleButton.addEventListener('click', toggleCurrent);
  }

  if (muteButton) {
    muteButton.addEventListener('click', function () {
      audio.muted = !audio.muted;
      updateMuteButton();
    });
  }

  if (seek) {
    seek.addEventListener('input', function () {
      if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
      const percent = Math.min(100, Math.max(0, Number(seek.value) || 0));
      audio.currentTime = (percent / 100) * audio.duration;
      seek.style.setProperty('--seek-progress', `${percent}%`);
    });
  }

  audio.addEventListener('loadedmetadata', updateProgress);
  audio.addEventListener('durationchange', updateProgress);
  audio.addEventListener('timeupdate', updateProgress);

  audio.addEventListener('play', function () {
    showPlayer();
    updatePlayButton();
    updateProgress();
    announce(`Воспроизводится: ${statusLabel()}`);
    syncTriggers();
  });

  audio.addEventListener('pause', function () {
    updatePlayButton();
    if (!audio.ended) announce('Пауза');
    syncTriggers();
  });

  audio.addEventListener('ended', function () {
    updatePlayButton();
    updateProgress();
    announce('Трек завершён');
    syncTriggers();
  });

  audio.addEventListener('volumechange', updateMuteButton);

  audio.addEventListener('error', function () {
    announce('Не удалось загрузить аудио.');
    updatePlayButton();
    syncTriggers();
  });

  document.addEventListener('click', function (event) {
    const target = event.target instanceof Element
      ? event.target.closest('[data-audio-trigger]')
      : null;

    if (!target) return;
    event.preventDefault();
    startFromTrigger(target);
  });

  /*
   * После htmx-перехода плеер остаётся прежним (hx-preserve),
   * а кнопки в новом контенте появляются заново. Синхронизируем их
   * с текущим состоянием воспроизведения.
   */
  ['htmx:afterSwap', 'htmx:afterSettle', 'htmx:historyRestore', 'htmx:load'].forEach(function (eventName) {
    document.body.addEventListener(eventName, syncTriggers);
  });

  player.dataset.playerReady = 'true';
  setupMediaSession();
  updatePlayButton();
  updateMuteButton();
  updateProgress();
  syncTriggers();
})();
