(function () {
  'use strict';

  const morse = {
    A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..',
    J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
    S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
    '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....',
    '6': '-....', '7': '--...', '8': '---..', '9': '----.'
  };
  const unit = 185;
  const mission = new URLSearchParams(location.search).get('mission') === '1';
  const message = document.getElementById('message');
  const code = document.getElementById('code');
  const lamp = document.getElementById('lamp');
  const signal = document.getElementById('signal');
  const status = document.getElementById('status');
  const save = document.getElementById('save');
  const next = document.getElementById('next');
  const inbox = document.getElementById('inbox');
  const older = document.getElementById('older');
  const newer = document.getElementById('newer');
  const radioKey = 'familyRadioPracticeInbox';
  const instruction = 'Hold to play your message in Morse.';
  let radioIndex = 0;
  let active = false;
  let pointerId = null;
  let timer = 0;
  let radioMessage = '';

  function clean(value) {
    return value.toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 10);
  }

  function marks(pattern) {
    return pattern.replace(/\./g, '·').replace(/-/g, '−');
  }

  function drawMessage() {
    message.value = clean(message.value);
    signal.disabled = !message.value.trim();
    code.replaceChildren(...Array.from(message.value.trim(), character => {
      const token = document.createElement('span');
      token.textContent = character === ' ' ? '/' : marks(morse[character]);
      if (character !== ' ') token.setAttribute('aria-label', character + ' in Morse');
      return token;
    }));
  }

  function stop() {
    clearTimeout(timer);
    pointerId = null;
    active = false;
    lamp.classList.remove('lit');
    signal.classList.remove('active');
    code.querySelector('.current')?.classList.remove('current');
  }

  function release() {
    if (!active) return;
    stop();
    status.textContent = 'Signal paused. Hold to start again.';
  }

  function finish(value) {
    stop();
    radioMessage = value;
    save.hidden = false;
    save.disabled = false;
    next.hidden = !mission;
    if (BSC.completeStation('morse-signaler')) {
      status.textContent = 'Signal complete. You earned a star!';
    } else {
      status.textContent = 'Signal complete.';
    }
  }

  function start() {
    if (active || signal.disabled) return;
    const value = message.value.trim().replace(/ +/g, ' ');
    message.value = value;
    drawMessage();
    BSC.ac();
    active = true;
    signal.classList.add('active');
    status.textContent = 'Sending your Morse signal…';
    const pulses = [];
    for (const [index, character] of Array.from(value).entries()) {
      if (character === ' ') continue;
      const pattern = morse[character];
      for (const [part, mark] of Array.from(pattern).entries()) {
        const gap = part < pattern.length - 1 ? 1 : value[index + 1] === ' ' ? 7 : 3;
        pulses.push({ index, duration: mark === '.' ? 1 : 3, gap });
      }
    }

    function play(index) {
      const pulse = pulses[index];
      code.querySelector('.current')?.classList.remove('current');
      code.children[pulse.index].classList.add('current');
      lamp.classList.add('lit');
      BSC.tone(520, pulse.duration * unit / 1000, 'sine', 0, 0.55);
      timer = window.setTimeout(() => {
        lamp.classList.remove('lit');
        if (index === pulses.length - 1) {
          finish(value);
        } else {
          timer = window.setTimeout(() => play(index + 1), pulse.gap * unit);
        }
      }, pulse.duration * unit);
    }

    play(0);
  }

  function history() {
    const stored = BSC.get(radioKey, []);
    return Array.isArray(stored) ? stored.filter(item => typeof item === 'string' && /^[A-Z0-9 ]{1,10}$/.test(item)) : [];
  }

  function showHistory() {
    const messages = history();
    radioIndex = Math.max(0, Math.min(radioIndex, messages.length - 1));
    const saved = messages[radioIndex];
    document.getElementById('received-text').textContent = saved || 'Your inbox is empty.';
    document.getElementById('received-code').textContent = saved
      ? Array.from(saved, character => character === ' ' ? '/' : marks(morse[character])).join(' ')
      : '';
    document.getElementById('received-count').textContent = saved ? `${radioIndex + 1} of ${messages.length} messages` : 'Save a signal to see it here.';
    older.disabled = radioIndex >= messages.length - 1;
    newer.disabled = radioIndex === 0;
  }

  signal.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || active) return;
    event.preventDefault();
    pointerId = event.pointerId;
    signal.setPointerCapture(pointerId);
    start();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    signal.addEventListener(type, event => {
      if (event.pointerId === pointerId) release();
    });
  }
  signal.addEventListener('contextmenu', event => event.preventDefault());
  signal.addEventListener('keydown', event => {
    if (event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) start();
  });
  signal.addEventListener('keyup', event => {
    if (event.key === ' ') release();
  });
  // Enter and assistive-technology clicks work as start/stop toggles.
  signal.addEventListener('click', event => {
    if (event.detail !== 0) return;
    if (active) release();
    else start();
  });
  signal.addEventListener('blur', release);
  window.addEventListener('pagehide', release);
  message.addEventListener('input', () => {
    stop();
    drawMessage();
    save.hidden = true;
    status.textContent = instruction;
  });
  document.getElementById('radio').addEventListener('click', () => {
    release();
    radioIndex = 0;
    showHistory();
    inbox.showModal();
  });
  save.addEventListener('click', () => {
    BSC.set(radioKey, [radioMessage, ...history()].slice(0, 12));
    save.disabled = true;
    status.textContent = 'Saved to the Family Radio practice inbox.';
    BSC.sounds.soft();
  });
  older.addEventListener('click', () => { radioIndex++; showHistory(); });
  newer.addEventListener('click', () => { radioIndex--; showHistory(); });

  drawMessage();
})();
