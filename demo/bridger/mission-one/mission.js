(function () {
  'use strict';

  const links = Array.from(document.querySelectorAll('[data-station]'));
  const requestedStation = new URLSearchParams(location.search).get('station');
  const selected = links.find(link => link.dataset.station === requestedStation);
  if (selected) {
    location.replace(selected.href);
    return;
  }

  const progress = document.getElementById('progress');
  const briefing = document.getElementById('briefing');
  const launch = document.getElementById('launch');

  function showProgress() {
    const completed = new Set(BSC.completedStations());
    let count = 0;
    links.forEach(link => {
      const done = completed.has(link.dataset.station);
      const status = link.querySelector('.status');
      link.classList.toggle('complete', done);
      status.textContent = done ? '✓' : '›';
      link.setAttribute('aria-label', `${link.querySelector('.station-name').textContent}${done ? ', complete' : ''}`);
      if (done) count++;
    });

    const next = links.find(link => !completed.has(link.dataset.station));
    progress.textContent = `${count} of ${links.length} stations`;
    briefing.textContent = next ? 'Bring the space station back online.' : 'The space station is back online!';
    launch.href = (next || links[0]).href;
    launch.firstChild.textContent = next ? (count ? 'Continue mission ' : 'Start mission ') : 'Play again ';
  }

  window.addEventListener('pageshow', showProgress);
  window.addEventListener('storage', showProgress);
})();
