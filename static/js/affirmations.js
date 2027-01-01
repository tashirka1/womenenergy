(function () {
  'use strict';

  const CARD_WIDTH = 1080;
  const CARD_HEIGHT = 1350;

  function roundRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function drawStar(ctx, cx, cy, outer, inner) {
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = -Math.PI / 2 + (i * Math.PI) / 4;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let current = '';

    words.forEach(function (word) {
      const candidate = current ? `${current} ${word}` : word;
      if (!current || ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    });

    if (current) lines.push(current);
    return lines;
  }

  function setCopyStatus(message) {
    const status = document.querySelector('[data-copy-status]');
    if (status) status.textContent = message;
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

  function loadCardFonts() {
    if (!document.fonts) return Promise.resolve();
    const loads = [
      document.fonts.load('italic 500 68px "Cormorant Garamond"'),
      document.fonts.load('600 22px "Nunito Sans"')
    ];
    return Promise.all(loads).catch(function () {}).then(function () {
      return document.fonts.ready;
    });
  }

  function cardImage(text) {
    const canvas = document.createElement('canvas');
    canvas.width = CARD_WIDTH;
    canvas.height = CARD_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#faf7f2';
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    const auraRose = ctx.createRadialGradient(100, 100, 0, 100, 100, 720);
    auraRose.addColorStop(0, 'rgba(200, 138, 126, 0.3)');
    auraRose.addColorStop(1, 'rgba(200, 138, 126, 0)');
    ctx.fillStyle = auraRose;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    const auraGold = ctx.createRadialGradient(1000, 80, 0, 1000, 80, 720);
    auraGold.addColorStop(0, 'rgba(197, 160, 89, 0.24)');
    auraGold.addColorStop(1, 'rgba(197, 160, 89, 0)');
    ctx.fillStyle = auraGold;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    const auraBottom = ctx.createRadialGradient(540, 1330, 0, 540, 1330, 620);
    auraBottom.addColorStop(0, 'rgba(200, 138, 126, 0.16)');
    auraBottom.addColorStop(1, 'rgba(200, 138, 126, 0)');
    ctx.fillStyle = auraBottom;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    ctx.strokeStyle = 'rgba(197, 160, 89, 0.58)';
    ctx.lineWidth = 2.5;
    roundRect(ctx, 56, 56, CARD_WIDTH - 112, CARD_HEIGHT - 112, 46);
    ctx.stroke();

    const markGradient = ctx.createRadialGradient(530, 160, 0, 540, 180, 46);
    markGradient.addColorStop(0, '#fffdf8');
    markGradient.addColorStop(1, '#e8cbc4');
    ctx.fillStyle = markGradient;
    ctx.beginPath();
    ctx.arc(CARD_WIDTH / 2, 180, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(197, 160, 89, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#c5a059';
    drawStar(ctx, CARD_WIDTH / 2, 180, 22, 8);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '6px';
    ctx.fillStyle = '#7a5e2c';
    ctx.font = '600 22px "Nunito Sans", sans-serif';
    ctx.fillText('ЖЕНСКАЯ ЭНЕРГИЯ', CARD_WIDTH / 2, 256);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

    ctx.strokeStyle = 'rgba(197, 160, 89, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(CARD_WIDTH / 2 - 56, 308);
    ctx.lineTo(CARD_WIDTH / 2 + 56, 308);
    ctx.stroke();

    let fontSize = 72;
    let lines = [];
    do {
      ctx.font = `italic 500 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
      lines = wrapLines(ctx, text, 820);
      if (lines.length <= 5) break;
      fontSize -= 4;
    } while (fontSize > 44);

    const lineHeight = fontSize * 1.25;
    const blockHeight = lines.length * lineHeight;
    const firstLineY = 700 - blockHeight / 2 + lineHeight / 2;
    ctx.fillStyle = '#2c2523';
    lines.forEach(function (line, index) {
      ctx.fillText(line, CARD_WIDTH / 2, firstLineY + index * lineHeight);
    });

    ctx.strokeStyle = 'rgba(197, 160, 89, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(CARD_WIDTH / 2 - 48, 1172);
    ctx.lineTo(CARD_WIDTH / 2 + 48, 1172);
    ctx.stroke();

    ctx.fillStyle = '#65544e';
    ctx.font = '500 20px "Nunito Sans", sans-serif';
    ctx.fillText(window.location.host || 'женская энергия', CARD_WIDTH / 2, 1228);

    return canvas;
  }

  function generateCard(text) {
    return loadCardFonts().then(function () {
      const canvas = cardImage(text);
      if (!canvas) throw new Error('Canvas is not available');
      return new Promise(function (resolve, reject) {
        if (typeof canvas.toBlob !== 'function') {
          reject(new Error('Canvas export is not supported'));
          return;
        }
        canvas.toBlob(function (blob) {
          if (blob) resolve(blob);
          else reject(new Error('Canvas export failed'));
        }, 'image/png');
      });
    });
  }

  document.addEventListener('click', function (event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const copyButton = target.closest('[data-copy-text]');
    if (copyButton) {
      const text = copyButton.getAttribute('data-copy-text') || '';
      const originalLabel = copyButton.textContent;
      copyButton.disabled = true;

      copyText(text).then(function (copied) {
        if (!copyButton.isConnected) return;
        copyButton.disabled = false;
        copyButton.textContent = copied ? 'Скопировано' : 'Не удалось';
        setCopyStatus(copied ? 'Фраза скопирована' : 'Не удалось скопировать фразу');
        window.setTimeout(function () {
          if (copyButton.isConnected) copyButton.textContent = originalLabel;
        }, 1800);
      });
      return;
    }

    const cardButton = target.closest('[data-card-text]');
    if (!cardButton) return;

    const item = cardButton.closest('.affirmation');
    if (!item) return;

    const preview = item.querySelector('[data-card-preview]');
    const image = item.querySelector('[data-card-image]');
    const download = item.querySelector('[data-card-download]');
    const status = item.querySelector('[data-card-status]');
    const root = cardButton.closest('[data-affirmations]');
    if (!preview || !image || !download) return;

    const text = cardButton.getAttribute('data-card-text') || '';
    const originalLabel = cardButton.textContent;
    cardButton.disabled = true;
    cardButton.textContent = 'Готовим карточку…';
    if (status) status.textContent = '';

    generateCard(text)
      .then(function (blob) {
        const url = URL.createObjectURL(blob);
        if (preview.dataset.objectUrl) URL.revokeObjectURL(preview.dataset.objectUrl);
        preview.dataset.objectUrl = url;

        const prefix = root ? root.dataset.cardPrefix : 'affirmation';
        const index = cardButton.getAttribute('data-card-index') || '1';

        image.src = url;
        image.alt = `Карточка с фразой: ${text}`;
        download.href = url;
        download.download = `${prefix || 'affirmation'}-${index}.png`;
        if (status) status.textContent = 'Карточка готова';
        preview.hidden = false;
        preview.scrollIntoView({ block: 'nearest' });
      })
      .catch(function () {
        if (status) status.textContent = 'Не удалось создать карточку';
        setCopyStatus('Не удалось создать карточку');
      })
      .then(function () {
        if (!cardButton.isConnected) return;
        cardButton.disabled = false;
        cardButton.textContent = originalLabel;
      });
  });
})();
