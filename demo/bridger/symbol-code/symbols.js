(function () {
  'use strict';

  // These are the six designs available in the badge maker.
  const glyphs = {
    heart: '♥︎',
    rocket: '🚀',
    star: '★',
    bolt: 'ϟ',
    moon: '☾',
    key: '⚿'
  };
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const defaultOrder = Object.keys(glyphs);
  const orderKey = 'symbolCodeAlphabet';
  const storedOrder = BSC.get(orderKey, []);
  const order = Array.isArray(storedOrder) && storedOrder.length === defaultOrder.length
    && defaultOrder.every(name => storedOrder.includes(name)) ? storedOrder : defaultOrder;
  const mission = new URLSearchParams(location.search).get('mission') === '1';
  const palette = document.getElementById('palette');
  const message = document.getElementById('message');
  const encoded = document.getElementById('encoded');
  const status = document.getElementById('status');
  const paletteHint = document.getElementById('palette-hint');
  const encode = document.getElementById('encode');
  const key = document.getElementById('key');
  const next = document.getElementById('next');
  const swapHint = 'Tap two badge symbols to swap their places.';
  let selected = null;
  let lastMessage = '';

  function glyph(name) {
    const icon = document.createElement('span');
    icon.className = 'glyph';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = glyphs[name];
    return icon;
  }

  function pair(letter) {
    const index = alphabet.indexOf(letter);
    const names = [order[Math.floor(index / order.length)], order[index % order.length]];
    const result = document.createElement('span');
    result.className = 'pair';
    result.setAttribute('role', 'img');
    result.setAttribute('aria-label', names.join(', '));
    result.append(...names.map(glyph));
    return result;
  }

  function drawCode() {
    if (!lastMessage) {
      const ready = document.createElement('p');
      ready.textContent = 'Ready to code.';
      encoded.replaceChildren(ready);
      return;
    }
    encoded.replaceChildren(...Array.from(lastMessage, letter => {
      if (letter !== ' ') return pair(letter);
      const gap = document.createElement('span');
      gap.className = 'word-break';
      gap.setAttribute('aria-label', 'space');
      return gap;
    }));
  }

  function showPalette() {
    Array.from(palette.children).forEach((button, index) => {
      const name = order[index];
      button.replaceChildren(glyph(name));
      button.setAttribute('aria-label', `${name}, position ${index + 1}`);
      button.setAttribute('aria-pressed', String(index === selected));
    });
  }

  function swap(index) {
    if (selected === null) {
      selected = index;
      paletteHint.textContent = 'Tap another badge symbol to swap.';
    } else {
      if (selected !== index) {
        [order[index], order[selected]] = [order[selected], order[index]];
        BSC.set(orderKey, order);
        drawCode();
      }
      selected = null;
      paletteHint.textContent = swapHint;
    }
    BSC.sounds.click();
    showPalette();
  }

  function drawKey() {
    document.getElementById('alphabet').replaceChildren(...Array.from(alphabet, letter => {
      const entry = document.createElement('div');
      const label = document.createElement('dt');
      const code = document.createElement('dd');
      label.textContent = letter;
      code.append(pair(letter));
      entry.append(label, code);
      return entry;
    }));
  }

  for (let index = 0; index < order.length; index++) {
    const button = document.createElement('button');
    button.className = 'symbol';
    button.type = 'button';
    button.addEventListener('click', () => swap(index));
    palette.append(button);
  }
  showPalette();

  message.addEventListener('input', () => {
    message.value = message.value.toUpperCase().replace(/[^A-Z ]/g, '').slice(0, 8);
    encode.disabled = !message.value.trim();
    lastMessage = '';
    drawCode();
    status.textContent = 'Write a message using letters A to Z.';
  });
  message.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !encode.disabled) encode.click();
  });
  encode.addEventListener('click', () => {
    lastMessage = message.value.trim().replace(/ +/g, ' ');
    if (!lastMessage) return;
    drawCode();
    next.hidden = !mission;
    if (BSC.completeStation('symbol-code')) {
      status.textContent = 'Code ready. You earned a star!';
      BSC.sounds.chime();
    } else {
      status.textContent = 'Code ready.';
      BSC.sounds.soft();
    }
  });
  document.getElementById('open-key').addEventListener('click', () => {
    drawKey();
    key.showModal();
  });
})();
