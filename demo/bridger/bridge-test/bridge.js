(function () {
  'use strict';

  const buttons = Array.from(document.querySelectorAll('.plank'));
  const planks = Array.from(document.querySelectorAll('.laid-plank'));
  const status = document.getElementById('status');
  const rover = document.getElementById('rover');
  const splash = document.getElementById('splash');
  const next = document.getElementById('next');
  const sound = document.getElementById('sound');
  const inMission = new URLSearchParams(window.location.search).get('mission') === '1';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const slots = ['left', 'middle', 'right'];
  let roverMotion;
  let splashMotion;
  let priorVolume = BSC.vol() || 0.6;

  function showSoundSetting() {
    sound.setAttribute('aria-pressed', String(BSC.vol() === 0));
  }

  sound.addEventListener('click', function () {
    const volume = BSC.vol();
    if (volume > 0) {
      priorVolume = volume;
      BSC.setVol(0);
    } else {
      BSC.setVol(priorVolume);
    }
    showSoundSetting();
  });

  window.addEventListener('storage', showSoundSetting);
  showSoundSetting();

  function resetRover() {
    if (roverMotion) roverMotion.cancel();
    if (splashMotion) splashMotion.cancel();
    rover.removeAttribute('transform');
    splash.classList.remove('is-visible');
  }

  buttons.forEach(function (button, index) {
    button.addEventListener('click', function () {
      const laid = button.getAttribute('aria-pressed') === 'false';
      button.setAttribute('aria-pressed', String(laid));
      planks[index].classList.toggle('is-laid', laid);
      resetRover();
      status.textContent = 'Lay planks, then run the rover.';
      BSC.sounds.click();
    });
  });

  document.getElementById('run').addEventListener('click', function () {
    resetRover();
    const gap = buttons.findIndex(function (button) {
      return button.getAttribute('aria-pressed') === 'false';
    });
    const crossed = gap === -1;
    const distance = crossed ? 256 : 74 + gap * 56;
    const drop = crossed ? 0 : 29;
    rover.setAttribute('transform', `translate(${distance} ${drop})`);

    if (!reducedMotion.matches) {
      const frames = [{ transform: 'translate(0px, 0px)' }];
      if (!crossed) frames.push({ transform: `translate(${distance - 13}px, 0px)`, offset: 0.73 });
      frames.push({ transform: `translate(${distance}px, ${drop}px)` });
      roverMotion = rover.animate(frames, { duration: 630, easing: 'ease-in-out' });
    }

    if (crossed) {
      const earnedStar = BSC.completeStation('bridge-test');
      status.textContent = earnedStar ? 'The rover made it! You earned a star.' : 'The rover made it!';
      next.hidden = !inMission;
      BSC.sounds.chime();
      return;
    }

    status.textContent = `Splash! Add the ${slots[gap]} plank and try again.`;
    splash.setAttribute('transform', `translate(${distance} 0)`);
    splash.classList.add('is-visible');
    if (!reducedMotion.matches) {
      splashMotion = splash.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 470, fill: 'backwards' });
    }
    BSC.sounds.soft();
  });
})();
