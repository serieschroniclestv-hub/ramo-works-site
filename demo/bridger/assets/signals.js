(function () {
  'use strict';

  const sound = document.getElementById('sound');
  let restoreVolume = BSC.vol() || 0.6;

  function updateSound() {
    const muted = BSC.vol() === 0;
    sound.setAttribute('aria-pressed', String(muted));
    sound.firstElementChild.textContent = muted ? '♪̸' : '♪';
  }

  sound.addEventListener('click', () => {
    if (BSC.vol() === 0) {
      BSC.setVol(restoreVolume);
      BSC.sounds.soft();
    } else {
      restoreVolume = BSC.vol();
      BSC.setVol(0);
    }
    updateSound();
  });
  window.addEventListener('pageshow', updateSound);
  updateSound();
})();
