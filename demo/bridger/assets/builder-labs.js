(function () {
  'use strict';

  const station = document.body.dataset.lab;
  const isMixer = station === 'element-mixer';
  const needs = isMixer ? 2 : 1;
  const recipes = {
    'dust+ice': { name: 'Comet Crystal', note: 'Moon Dust + Ice', color: '#abf5ff' },
    'dust+light': { name: 'Solar Glass', note: 'Moon Dust + Sunlight', color: '#ffe097' },
    'dust+moss': { name: 'Moon Soil', note: 'Moon Dust + Moss', color: '#e8b481' },
    'ice+light': { name: 'Halo Mist', note: 'Ice + Sunlight', color: '#d4baff' },
    'ice+moss': { name: 'Frost Fern', note: 'Ice + Moss', color: '#a4ebdb' },
    'light+moss': { name: 'Glow Leaf', note: 'Sunlight + Moss', color: '#baf68e' }
  };
  const experiments = {
    heat: { name: 'Warm Bubbles', note: 'Heat made the potion bubble.', color: '#ffc381' },
    freeze: { name: 'Ice Flakes', note: 'Freeze made tiny ice flakes.', color: '#a7e7ff' },
    shake: { name: 'Mint Foam', note: 'Shake made the foam rise.', color: '#adf4c5' },
    spark: { name: 'Violet Sparks', note: 'Spark made little violet stars.', color: '#e8adff' }
  };
  const outcomes = isMixer ? recipes : experiments;
  const storageKey = isMixer ? 'elementDiscoveries' : 'potionNotebook';
  const inMission = new URLSearchParams(location.search).get('mission') === '1';
  const choices = Array.from(document.querySelectorAll('.choice'));
  const run = document.getElementById('run');
  const next = document.getElementById('next');
  const chamber = document.getElementById('chamber');
  const outcomeText = document.getElementById('outcome');
  const hint = document.getElementById('hint');
  const sockets = Array.from(document.querySelectorAll('.socket'));
  const book = document.getElementById('book');
  const openBook = document.getElementById('open-book');
  const entries = document.getElementById('entries');
  const count = document.getElementById('count');
  const sound = document.getElementById('sound');
  let selected = [];

  function updateSound() {
    const enabled = BSC.vol() > 0;
    sound.textContent = enabled ? 'Sound on' : 'Sound off';
    sound.setAttribute('aria-pressed', String(enabled));
  }

  sound.addEventListener('click', function () {
    const level = BSC.vol();
    if (level > 0) {
      BSC.set('builderLabsVolume', level);
      BSC.setVol(0);
    } else {
      BSC.setVol(BSC.get('builderLabsVolume', 0.6));
      BSC.sounds.soft();
    }
    updateSound();
  });

  function updateSelection() {
    choices.forEach(choice => choice.setAttribute('aria-pressed', String(selected.includes(choice))));
    sockets.forEach((socket, index) => {
      const choice = selected[index];
      socket.textContent = choice ? choice.querySelector('i').textContent : '';
      socket.style.setProperty('--item', choice ? choice.style.getPropertyValue('--choice') : '');
    });

    run.disabled = selected.length < needs;
    delete chamber.dataset.result;
    chamber.style.removeProperty('--result');
    outcomeText.textContent = isMixer ? 'Ready to mix' : 'Potion ready';
    if (run.disabled) {
      hint.textContent = isMixer && selected.length > 0 ? 'Pick one more ingredient.' : (isMixer ? 'Pick two ingredients.' : 'Pick a tool.');
    } else {
      hint.textContent = selected.map(choice => choice.querySelector('span').textContent).join(' + ');
    }
  }

  choices.forEach(choice => {
    choice.addEventListener('click', function () {
      if (selected.includes(choice)) {
        selected = selected.filter(item => item !== choice);
      } else {
        selected = selected.concat(choice).slice(-needs);
      }
      BSC.sounds.click();
      updateSelection();
    });
  });

  function savedKeys() {
    const saved = BSC.get(storageKey, []);
    if (!Array.isArray(saved)) return [];
    return Array.from(new Set(saved.filter(key => Object.hasOwn(outcomes, key))));
  }

  function updateBook() {
    const found = savedKeys();
    const total = Object.keys(outcomes).length;
    const title = document.getElementById('book-title').textContent;
    count.textContent = `${found.length} / ${total}`;
    openBook.setAttribute('aria-label', `${title}, ${found.length} of ${total} recorded`);
    entries.replaceChildren();

    if (!found.length) {
      const item = document.createElement('li');
      item.textContent = isMixer ? 'Mix ingredients to record your first discovery.' : 'Test a potion to record your first result.';
      entries.append(item);
      return;
    }

    found.forEach(key => {
      const record = outcomes[key];
      const item = document.createElement('li');
      const name = document.createElement('strong');
      const note = document.createElement('span');
      name.textContent = record.name;
      note.textContent = record.note;
      item.style.setProperty('--record', record.color);
      item.append(name, note);
      entries.append(item);
    });
  }

  run.addEventListener('click', function () {
    const key = selected.map(choice => choice.value).sort().join('+');
    const result = outcomes[key];
    if (!result) return;

    chamber.dataset.result = key;
    chamber.style.setProperty('--result', result.color);
    outcomeText.textContent = result.name;
    hint.textContent = isMixer ? 'In your Discovery Book.' : result.note;

    const found = savedKeys();
    if (!found.includes(key)) BSC.set(storageKey, found.concat(key));
    BSC.completeStation(station);
    BSC.sounds.chime();
    next.hidden = !inMission;
    updateBook();
  });

  openBook.addEventListener('click', function () {
    updateBook();
    book.showModal();
  });

  window.addEventListener('pageshow', function () {
    next.hidden = !inMission || !BSC.completedStations().includes(station);
    updateSound();
    updateBook();
  });
})();
