(function () {
  'use strict';

  const columns = 3;
  const start = 0;
  const finish = 11;
  const directions = ['up', 'right', 'down', 'left'];
  const positions = ['left', 'middle', 'right'];
  const offsets = [[-1, 0], [0, 1], [1, 0], [0, -1]];
  const pipeShapes = [
    { bend: 2, size: 'narrow', width: '24%', startTurn: 1 }, null, null,
    { bend: 1, size: 'wide', width: '33%', startTurn: 3 },
    { bend: 1, size: 'narrow', width: '24%', startTurn: 0 }, null,
    null, { bend: 1, size: 'wide', width: '33%', startTurn: 2 },
    { bend: 1, size: 'wide', width: '33%', startTurn: 1 },
    null, null, { bend: 2, size: 'narrow', width: '24%', startTurn: 1 },
  ];
  const inMission = new URLSearchParams(location.search).get('mission') === '1';
  const machine = document.getElementById('machine');
  const grid = document.getElementById('pipes');
  const status = document.getElementById('status');
  const run = document.getElementById('run');
  const next = document.getElementById('next');
  const reset = document.getElementById('reset');
  const back = document.getElementById('back');
  const opening = status.textContent;
  let complete = false;

  if (inMission) {
    back.href = '../mission-one/';
    back.setAttribute('aria-label', 'Back to Mission One');
  }

  const pipes = pipeShapes.map((shape, index) => {
    if (!shape) {
      const blank = document.createElement('div');
      blank.className = 'blank';
      blank.setAttribute('aria-hidden', 'true');
      grid.append(blank);
      return null;
    }

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pipe';
    button.innerHTML = '<span class="tube" aria-hidden="true"><i class="arm"></i><i class="arm"></i><i class="hub"></i></span>';
    button.style.setProperty('--gauge', shape.width);
    button.style.setProperty('--bend', `${shape.bend * 90}deg`);
    grid.append(button);

    const pipe = { ...shape, button, turn: shape.startTurn };
    button.addEventListener('click', () => {
      if (complete) return;
      pipe.turn += 1;
      BSC.sounds.click();
      renderPipe(pipe, index);
      const route = traceWater();
      status.textContent = route.connected ? 'Pipes connected. Run the water!' : opening;
    });
    return pipe;
  });

  function openings(pipe) {
    return [pipe.turn % 4, (pipe.turn + pipe.bend) % 4];
  }

  function renderPipe(pipe, index) {
    const position = `Row ${Math.floor(index / columns) + 1}, ${positions[index % columns]}`;
    const shape = pipe.bend === 2 ? 'straight' : 'curved';
    const [first, second] = openings(pipe).map((direction) => directions[direction]);
    pipe.button.style.setProperty('--turn', `${pipe.turn * 90}deg`);
    pipe.button.setAttribute('aria-label', `${position}. ${pipe.size} ${shape} pipe, open ${first} and ${second}. Turn clockwise.`);
  }

  function traceWater() {
    const reached = new Set();
    let index = start;
    let entry = 0;
    let connected = false;

    while (pipes[index] && !reached.has(index)) {
      const ends = openings(pipes[index]);
      if (!ends.includes(entry)) break;
      reached.add(index);
      pipes[index].button.dataset.inlet = ends[0] === entry ? 'first' : 'second';
      const exit = ends.find((end) => end !== entry);
      const [rowOffset, columnOffset] = offsets[exit];
      const row = Math.floor(index / columns) + rowOffset;
      const column = index % columns + columnOffset;

      if (index === finish && exit === 2) {
        connected = true;
        break;
      }
      if (column < 0 || column >= columns) break;
      index = row * columns + column;
      entry = (exit + 2) % 4;
    }

    pipes.forEach((pipe, index) => pipe?.button.classList.toggle('connected', reached.has(index)));
    return { connected, reached };
  }

  function resetPuzzle() {
    complete = false;
    machine.classList.remove('running');
    pipes.forEach((pipe, index) => {
      if (!pipe) return;
      pipe.turn = pipe.startTurn;
      pipe.button.disabled = false;
      renderPipe(pipe, index);
    });
    traceWater();
    status.textContent = opening;
    run.hidden = false;
    run.textContent = 'Run water';
    next.hidden = true;
  }

  run.addEventListener('click', () => {
    if (complete) {
      resetPuzzle();
      return;
    }

    const route = traceWater();
    if (!route.connected) {
      BSC.sounds.soft();
      status.textContent = route.reached.size
        ? 'The water found a gap. Turn another pipe and try again.'
        : 'Turn the first pipe so it opens up to the water.';
      return;
    }

    complete = true;
    machine.classList.add('running');
    const earned = BSC.completeStation('water-pipe');
    BSC.sounds.chime();
    status.textContent = earned ? 'Robot charged! You earned a star.' : 'Robot charged!';
    pipes.forEach((pipe) => { if (pipe) pipe.button.disabled = true; });
    if (inMission) {
      run.hidden = true;
      next.hidden = false;
      next.focus();
    } else {
      run.textContent = 'Play again';
    }
  });

  reset.addEventListener('click', () => {
    BSC.sounds.click();
    resetPuzzle();
  });

  resetPuzzle();
}());
