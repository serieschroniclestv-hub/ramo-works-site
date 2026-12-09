/* GameTraq shared game shell.
   One file every game uses, so Omar's universal rules hold everywhere:
   full screen in portrait and landscape, score readout on the board, tap to pause (HUD tap, two-finger tap
   or leaving the app), no permanent Restart/Pause buttons, 3 lives where lives matter, music + sound behind
   one small toggle, resume exactly where you left off, a how-to + goal and Easy/Hard on every start screen,
   and one points balance for the player across every game (local profile until the shared DC Stories
   profile, issue #34, is wired). */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  // Shared Ramo Works tracker (demo/assets/rw-analytics.js), loaded once for every game page (issue #13, 2026-12-09).
  if (!document.querySelector('script[src*="rw-analytics.js"]')) { const t = document.createElement('script'); t.src = '/demo/assets/rw-analytics.js'; t.dataset.product = 'gametraq'; t.async = true; document.head.appendChild(t); }
  const rwa = (e, l) => { if (window.RWA) window.RWA.track(e, l); else (window.__rwaq = window.__rwaq || []).push([e, l]); };
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: play on without saving */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { } }
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- the library: every game in one list ----------
  // The library home (index.html) draws its shelf from this, the playlist hands each game its own song from
  // its place in this list, and `controls` says which control layer a game gets:
  //   tap = tap the board (board, word, memory, trivia games)  touch = drag on the board itself
  //   pad = the big thumb pad (only games that really steer)   slider = the bottom slider (Breakout)
  // Every game also takes a Bluetooth/USB controller and the keyboard through the same keys.
  const CATALOG = [
    { id: 'memory-match', name: 'Memory Match', sub: 'Historic DMV places', img: 'u-street-metro', shelf: 'Tap & think', controls: 'tap' },
    { id: 'tic-tac-dmv', name: 'Tic-Tac-DMV', sub: 'Stars vs stripes', img: 'capitol-night-2', shelf: 'Tap & think', controls: 'tap' },
    { id: 'word-hunt', name: 'Word Hunt', sub: 'DC words', img: 'fourteenth-u', shelf: 'Tap & think', controls: 'tap' },
    { id: 'bar-trivia', name: 'DC Bar Trivia', sub: '10 questions, fast', img: 'fourteenth-retail', shelf: 'Tap & think', controls: 'tap' },
    { id: 'sign-match', name: 'DMV Sign Match', sub: 'Clear the stack', img: 'penn-11th', shelf: 'Tap & think', controls: 'tap' },
    { id: 'build-the-block', name: 'Build the Block', sub: 'Presented by Ledo Pizza', img: 'rowhouses', shelf: 'Tap & think', controls: 'touch' },
    { id: 'checkers', name: 'Park Table Checkers', sub: 'Every square a neighborhood', img: 'sheridan', shelf: 'Tap & think', controls: 'tap' },
    { id: 'in-the-pocket', name: 'In the Pocket', sub: 'Go-go drum patterns', img: 'stage-band', shelf: 'Tap & think', controls: 'tap' },
    { id: 'breakout', name: 'Go-Go Breakout', sub: 'Break the sponsor wall', img: 'stage-band', shelf: 'Action', controls: 'slider' },
    { id: 'rat-leap', name: 'Rat Leap', sub: 'Jump the alley rats', img: 'rowhouses', shelf: 'Action', controls: 'tap' },
    { id: 'cross-mass', name: 'Cross Mass', sub: 'Four real DC crossings', img: 'mass-2501', shelf: 'Action', controls: 'touch' },
    { id: 'langley-launch', name: 'Langley Launch', sub: 'NASA Langley · Hidden Figures', img: 'nasa-langley', shelf: 'Action', controls: 'pad' },
    { id: 'monument-skies', name: 'Monument Skies', sub: 'Saucers over the Mall', img: 'monument-night', shelf: 'Action', controls: 'touch' },
    { id: 'record-archer', name: 'Record Archer', sub: 'Home Rule Music Festival', img: 'stage-group', shelf: 'Action', controls: 'pad' },
    { id: 'corner-pocket', name: 'Corner Pocket', sub: 'Daily pool challenge', img: 'fourteenth-retail', shelf: 'Action', controls: 'touch' },
    { id: 'dc-rat-race', name: 'DC Rat Race', sub: 'Capitol Hill · Eastern Market', img: 'capitol-night-2', shelf: 'Action', controls: 'pad' },
    { id: 'dc-stories-maze', name: 'DC Stories Maze', sub: 'U Street · don\'t get towed', img: 'u-street-metro', shelf: 'Action', controls: 'pad' },
    { id: 'wheelie-city', name: 'Wheelie City', sub: 'Ride around DC', img: 'fourteenth-u', shelf: 'Action', controls: 'touch' },
    { id: 'street-racer', name: 'DC Street Racer', sub: 'Drive around DC', img: 'adams-18th', shelf: 'Action', controls: 'pad' },
    { id: 'snake', name: 'Snake — Metro Trail', sub: 'Ride the Metro lines', img: 'u-street-metro', shelf: 'Action', controls: 'pad' },
    { id: 'record-shooter', name: 'HR Record Shooter', sub: 'Records over the DC skyline', img: 'monument-night', shelf: 'Action', controls: 'pad' }
  ];

  // ---------- audio: Omar's tracks low in the background + one shared sound-effects kit ----------
  // Two buses with their own volume: music (tracks, or the stand-in beat while a track file is missing)
  // and effects (built in code, no files). Effects play over the music; big hits dip the music for a second.
  // The player shows the SONG NAME ONLY, credited "Various Artists" (Omar's rule) — never an artist name.
  // Exception (Omar, 2026-12-08, issue 13): the MJLYST tracks show artist MJLYST + a link to the Velvet Curfew album.
  // Track files live in assets/music/ next to this file (live: gametraq/play/, demo: demo/gametraq/play/) (see demo/gametraq/assets/music/README.md); on: false skips a song. LoveOnMe is excluded by Omar.
  const MJLYST = { artist: 'MJLYST', link: 'https://music.apple.com/us/album/velvet-curfew/6807357832', linkText: 'Velvet Curfew on Apple Music' };
  const TRACKS = [
    { title: 'Bah, Humbug', src: 'assets/music/bah-humbug.mp3', on: true, ...MJLYST },
    { title: 'December Different', src: 'assets/music/december-different.mp3', on: true, ...MJLYST },
    { title: 'Looking at Me (Remix)', src: 'assets/music/looking-at-me-remix.mp3', on: true },
    { title: 'FairyTales', src: 'assets/music/fairytales.mp3', on: true },
    { title: 'Supposed To', src: 'assets/music/supposed-to.mp3', on: true },
    { title: 'Ready / Stay for the Story', src: 'assets/music/ready-stay-for-the-story.mp3', on: true },
    { title: 'SnicketRock-Lemonity', src: 'assets/music/snicketrock-lemonity.mp3', on: true },
    { title: 'ADHDing', src: 'assets/music/adhd-ing.mp3', on: true },
    { title: 'Choose Me', src: 'assets/music/choose-me.mp3', on: true },
    { title: 'Little Bit', src: 'assets/music/little-bit-family-vibe.mp3', on: true },
    { title: 'Little Bit (Party Remix)', src: 'assets/music/little-bit-party-club-remix.mp3', on: true }
  ];
  const Audio = (() => {
    let ac = null, master = null, musicBus = null, duckBus = null, sfxBus = null, timer = null, step = 0, next = 0, layers = 4;
    // music sits low under play (~25%) unless the player has set their own level
    let vm = store.get('gt_vol_music', 0.25), vs = store.get('gt_vol_sfx', 0.8);
    if (store.get('gt_music', true) === false) vm = 0; // old ♪-off setting carries over as music off
    let el = null, elSrc = null, ti = -1, seed = 0, playing = false, missing = {}, nowTitle = '', onTrack = null;
    // Where the song was, so it survives a trip out of the game (Apple Music link, phone call, app switch).
    // Kept in sessionStorage per tab: if the phone drops the page and reloads it, Play picks the same song back up.
    let pos = 0, seekTo = 0; const SS = 'gt_audio_pos';
    function savePos() {
      if (el && ti >= 0 && el.currentTime > 0) pos = el.currentTime;
      if (ti >= 0) try { sessionStorage.setItem(SS, JSON.stringify({ seed, ti, t: pos })); } catch (e) { }
    }
    const bpm = 98, s16 = 60 / bpm / 4;
    function ctx() {
      // a closed engine can't come back: build a new one, and a new song player with it (the old one is wired
      // into the dead engine). ti + pos are kept, so Play reloads the same song at the same spot.
      if (ac && ac.state === 'closed') { if (el) { savePos(); el.pause(); } ac = null; el = null; elSrc = null; beatOff(); }
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
        ac = new C(); master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
        duckBus = ac.createGain(); duckBus.connect(master);
        musicBus = ac.createGain(); musicBus.gain.value = vm; musicBus.connect(duckBus);
        sfxBus = ac.createGain(); sfxBus.gain.value = vs; sfxBus.connect(master);
      }
      // iPhone: when another app takes the sound (Apple Music, a call), Safari leaves this engine 'interrupted',
      // not 'suspended'. Only waking it on 'suspended' is what made the song die after the Apple Music link.
      // Wake it on anything but 'running'; this runs inside the player's tap, which iOS requires.
      if (ac.state !== 'running') { const r = ac.resume(); if (r && r.catch) r.catch(() => { }); }
      return ac;
    }
    function env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
    function tone(t, f, d, type, peak, f2, bus) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, 0.004, d, peak); o.connect(g); g.connect(bus || musicBus); o.start(t); o.stop(t + d + 0.05);
    }
    function noise(t, d, peak, hp, bus, lp) {
      const b = ac.createBuffer(1, Math.max(1, ac.sampleRate * d | 0), ac.sampleRate), a = b.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = lp ? 'lowpass' : 'highpass'; f.frequency.value = lp || hp;
      env(g, t, 0.002, d, peak); s.connect(f); f.connect(g); g.connect(bus || musicBus); s.start(t);
    }
    // one drum kit, two uses: the stand-in go-go pocket plays it on the music bus (only when no track file
    // can be loaded); a player's own pad taps (In the Pocket) play it on the effects bus via drum() below.
    const drum = {
      kick: (t, v = 1, b) => tone(t, 120, 0.22, 'sine', 0.55 * v, 40, b),
      snare: (t, v = 1, b) => { noise(t, 0.14, 0.22 * v, 1500, b); tone(t, 220, 0.08, 'triangle', 0.12 * v, 0, b); },
      hat: (t, v = 1, b) => noise(t, 0.035, 0.07 * v, 7000, b),
      bell: (t, v = 1, b) => { tone(t, 800, 0.09, 'square', 0.035 * v, 0, b); tone(t, 540, 0.09, 'square', 0.03 * v, 0, b); },
      conga: (t, v = 1, b, hi) => tone(t, hi ? 330 : 240, 0.16, 'sine', 0.22 * v, hi ? 280 : 200, b),
      tom: (t, v = 1, b) => tone(t, 160, 0.25, 'sine', 0.35 * v, 90, b)
    };
    const K = [1,0,0,0, 0,0,1,0, 0,0,1,0, 0,0,0,0], SN = [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
      BL = [1,0,1,0, 0,1,0,1, 1,0,1,0, 0,0,1,0], CG = [0,0,1,1, 0,0,1,0, 0,1,0,1, 0,0,1,1];
    function sched() {
      while (next < ac.currentTime + 0.12) {
        const i = step % 16, sw = (i % 2) ? s16 * 0.16 : 0, t = next + sw;
        if (K[i]) drum.kick(t, 0.5);
        if (layers >= 2) { drum.hat(t, i % 2 ? 0.5 : 0.8); if (SN[i]) drum.snare(t, 0.45); }
        if (layers >= 3 && BL[i]) drum.bell(t, 0.6);
        if (layers >= 4 && CG[i]) drum.conga(t, 0.45, musicBus, i % 4 === 3);
        step++; next += s16;
      }
    }
    function beatOn() { if (timer) return; next = ac.currentTime + 0.05; step = 0; timer = setInterval(sched, 30); nowTitle = ''; onTrack && onTrack(); }
    function beatOff() { clearInterval(timer); timer = null; }
    // ---- tracks: the playlist rotates across the library — each game opens on its own song (its place in
    // CATALOG), then rolls to the next song in order. A missing file is skipped; all missing -> stand-in beat.
    function nextTrack() {
      const left = TRACKS.map((t, i) => i).filter(i => TRACKS[i].on && !missing[i]);
      if (!left.length) { beatOn(); return; }
      let i = ti < 0 ? left[seed % left.length] : (left.find(x => x > ti) ?? left[0]);
      // Omar, 2026-12-09 (issue 13): December Different starts quiet, so no game opens on it. Lead with
      // Bah, Humbug instead; the normal roll then plays December Different second.
      if (ti < 0 && TRACKS[i].title === 'December Different') { const bh = TRACKS.findIndex(t => t.title === 'Bah, Humbug'); if (left.includes(bh)) i = bh; }
      ti = i; pos = 0; el.src = TRACKS[i].src; nowTitle = TRACKS[i].title; onTrack && onTrack(); savePos();
      playEl();
    }
    // play the song player; if the phone refuses because the engine is still waking, retry once it is awake
    function playEl() {
      if (seekTo > 0) { const s = seekTo; seekTo = 0; const go = () => { try { el.currentTime = s; } catch (e) { } }; el.readyState >= 1 ? go() : el.addEventListener('loadedmetadata', go, { once: true }); }
      const p = el.play();
      if (p && p.catch) p.catch(() => { if (!ac || !playing) return; const r = ac.resume(); if (r && r.then) r.then(() => { if (playing && el && el.paused) el.play().catch(() => { }); }, () => { }); });
    }
    function trackEl() {
      if (el) return;
      el = new window.Audio(); el.preload = 'auto'; el.crossOrigin = 'anonymous';
      el.addEventListener('ended', () => { if (playing) nextTrack(); });
      el.addEventListener('pause', savePos);
      el.addEventListener('error', () => { if (ti >= 0) missing[ti] = true; if (playing) nextTrack(); });
      try { elSrc = ac.createMediaElementSource(el); elSrc.connect(musicBus); } catch (e) { el.volume = vm; }
    }
    // ---- effects kit (effects bus): one set for every game
    const FX = {
      tap: t => tone(t, 660, 0.05, 'triangle', 0.12, 0, sfxBus),
      ui: t => tone(t, 1040, 0.04, 'sine', 0.1, 0, sfxBus),
      point: t => { tone(t, 880, 0.07, 'square', 0.06, 0, sfxBus); tone(t + 0.06, 1320, 0.09, 'square', 0.05, 0, sfxBus); },
      coin: t => { tone(t, 988, 0.06, 'square', 0.06, 0, sfxBus); tone(t + 0.07, 1480, 0.14, 'square', 0.06, 0, sfxBus); },
      bounce: t => tone(t, 520, 0.07, 'sine', 0.22, 780, sfxBus),                                  // paddle
      wall: t => tone(t, 300, 0.04, 'triangle', 0.1, 0, sfxBus),                                   // side wall
      brick: t => { noise(t, 0.07, 0.16, 1800, sfxBus); tone(t, 720, 0.06, 'square', 0.05, 360, sfxBus); }, // brick break
      hit: t => { noise(t, 0.08, 0.12, 900, sfxBus); tone(t, 300, 0.08, 'square', 0.06, 150, sfxBus); },
      shoot: t => tone(t, 1400, 0.12, 'sawtooth', 0.05, 220, sfxBus),                              // laser
      explode: t => { noise(t, 0.45, 0.3, 0, sfxBus, 900); tone(t, 110, 0.4, 'sine', 0.3, 40, sfxBus); },
      crash: t => { noise(t, 0.35, 0.3, 300, sfxBus); tone(t, 180, 0.3, 'square', 0.08, 60, sfxBus); },
      horn: t => { tone(t, 392, 0.32, 'square', 0.06, 0, sfxBus); tone(t, 494, 0.32, 'square', 0.05, 0, sfxBus); },
      engine: t => { tone(t, 70, 0.6, 'sawtooth', 0.07, 160, sfxBus); tone(t, 140, 0.6, 'square', 0.03, 300, sfxBus); },
      jump: t => tone(t, 300, 0.15, 'triangle', 0.12, 700, sfxBus),
      bad: t => tone(t, 200, 0.25, 'sawtooth', 0.08, 90, sfxBus),                                  // life lost
      die: t => { tone(t, 400, 0.5, 'sawtooth', 0.09, 60, sfxBus); noise(t, 0.3, 0.1, 400, sfxBus); },
      win: t => [523, 659, 784, 1046].forEach((f, i) => tone(t + i * 0.09, f, 0.16, 'square', 0.06, 0, sfxBus))
    };
    const BIG = { crash: 1, bad: 1, die: 1, win: 1 }; // life lost, crash, game over, wall/level cleared
    function duck() { const t = ac.currentTime, g = duckBus.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.3, t + 0.05); g.setValueAtTime(0.3, t + 0.7); g.linearRampToValueAtTime(1, t + 1.2); }
    return {
      TRACKS,
      get on() { return vm > 0 || vs > 0; },
      get musicVol() { return vm; }, get sfxVol() { return vs; },
      get nowPlaying() { return nowTitle; },
      get nowTrack() { return nowTitle && ti >= 0 ? TRACKS[ti] : null; },
      set onTrack(f) { onTrack = f; },
      get track() { return ti; },
      get probe() { return { title: nowTitle, playing: !!(el && !el.paused), t: el ? el.currentTime : 0, ctx: ac ? ac.state : 'none', music: vm, sfx: vs, beat: !!timer }; },
      seed(n) {
        seed = Math.max(0, n | 0);
        // same tab, same game, page reloaded (e.g. the phone dropped it while Apple Music was open): pick the song back up
        try { const s = JSON.parse(sessionStorage.getItem(SS) || 'null'); if (s && s.seed === seed && TRACKS[s.ti] && TRACKS[s.ti].on) { ti = s.ti; pos = +s.t || 0; nowTitle = TRACKS[ti].title; } } catch (e) { }
      },
      unlock() { ctx(); },
      start() {
        if (!ctx() || playing) return; playing = true; if (vm <= 0) return;
        trackEl();
        if (ti >= 0 && !missing[ti]) {
          // back from another app: if the phone emptied the song player, reload the SAME song and seek to where it was
          if (!el.src || el.error || el.networkState === 3) { el.src = TRACKS[ti].src; seekTo = pos; nowTitle = TRACKS[ti].title; onTrack && onTrack(); }
          playEl();
        } else nextTrack();
      },
      stop() { playing = false; beatOff(); if (el) { el.pause(); savePos(); } },
      save: savePos,
      setMusic(v) { vm = Math.max(0, Math.min(1, v)); store.set('gt_vol_music', vm); store.set('gt_music', vm > 0);
        if (!ac) return; musicBus.gain.setTargetAtTime(vm, ac.currentTime, 0.03); if (el && !elSrc) el.volume = vm;
        if (playing) { if (vm <= 0) { beatOff(); if (el) el.pause(); } else if (!timer && (!el || el.paused)) { playing = false; this.start(); } } },
      setSfx(v) { vs = Math.max(0, Math.min(1, v)); store.set('gt_vol_sfx', vs); if (ac) sfxBus.gain.setTargetAtTime(vs, ac.currentTime, 0.03); },
      toggle() { this.setMusic(vm > 0 ? 0 : 0.25); return vm > 0; },
      layers(n) { layers = Math.max(1, Math.min(4, n)); },
      drum(name, v) { if (vs <= 0 || !ctx() || !drum[name]) return; drum[name](ac.currentTime + 0.001, v || 1, sfxBus); }, // player's pads = effects
      sfx(name) {
        if (vs <= 0 || !ctx() || !FX[name]) return;
        FX[name](ac.currentTime + 0.001);
        if (BIG[name] && vm > 0) duck();
      }
    };
  })();

  // ---------- shell state ----------
  let G = null, root, stage, canvas, ctx2d, hud, padEl, knob, music, toastEl, ovStart, ovPause, ovOver, ovQ;
  let W = 0, H = 0, dpr = 1, running = false, paused = false, over = false, last = 0, score = 0, lives = 0, diff = 'easy', opts = {};
  let started = false, saveTick = 0, hudStr = '', hudChipHTML = '', pointers = new Map(), toastT = 0, asking = false;
  const profile = () => store.get('gt_profile', { points: 0, best: {}, played: {} });
  const saveKey = () => 'gt_save_' + G.id;

  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  function layout() {
    W = stage ? stage.clientWidth : root.clientWidth; H = stage ? stage.clientHeight : root.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
    root.classList.toggle('land', W > H);
    if (canvas) { canvas.width = W * dpr | 0; canvas.height = H * dpr | 0; ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0); }
    if (G && G.resize) G.resize(W, H);
  }

  function hudItems() {
    const it = [['SCORE', score.toLocaleString()]];
    if (G.hud && started) it.push(...G.hud());
    if (G.lives) it.push(['LIVES', '<span class="hearts">' + '♥'.repeat(Math.max(0, lives)) + '<i>' + '♥'.repeat(Math.max(0, G.lives - lives)) + '</i></span>']);
    it.push(['BEST', (profile().best[G.id] || 0).toLocaleString()]);
    return it.map(([l, v]) => `<div class="it"><small>${l}</small>${v}</div>`).join('');
  }
  function refreshHud() { const s = hudItems(); if (s !== hudStr) { hudStr = s; hud.innerHTML = s + hudChipHTML; } }
  // Narrow-screen sponsor chip: games that opt in (G.hudChip) keep ONE sponsor logo in the
  // HUD row when the in-field chip has no room. Same sponsors, same 15s cycle as GTS.autoChip;
  // gt.css only shows it at <=430px and hides the in-field chip there, so exactly one badge shows.
  function startHudChip() {
    if (!window.GTS || !GTS.logos) return;
    const draw = () => { const L = GTS.logos(); if (!L.length) return; const s = L[(Date.now() / 15000 | 0) % L.length];
      hudChipHTML = `<span class="hud-chip" role="img" aria-label="Sponsored by ${esc(s.alt || 'a sponsor')}"><img src="${s.img.src}" alt=""></span>`;
      if (hud) hud.innerHTML = hudStr + hudChipHTML; };
    draw(); setInterval(() => { if (!document.hidden) draw(); }, 15000);
  }

  function frame(t) {
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    if (running && !paused && !over && !asking) {
      G.update && G.update(dt);
      saveTick += dt; if (saveTick > 2) { saveTick = 0; persist(); }
    }
    if (canvas && G.draw && started) { ctx2d.save(); G.draw(ctx2d, W, H, dt); ctx2d.restore(); }
    refreshHud();
    if (toastT > 0 && (toastT -= dt) <= 0) toastEl.hidden = true;
    requestAnimationFrame(frame);
  }

  function persist() {
    if (!running || over || !G.save) return;
    try { store.set(saveKey(), { v: 1, diff, opts, score, lives, state: G.save(), at: Date.now() }); } catch (e) { }
  }

  // ---------- start screen ----------
  function buildStart() {
    const saved = store.get(saveKey(), null);
    let h = `<img class="hrmf-mark" src="../assets/hrmf-logo.svg" alt="Home Rule Music &amp; Film"><div class="kicker">${esc(G.kicker || 'GameTraq · Home Rule')}</div><div class="ttl">${G.title}</div>`;
    if (G.sub) h += `<div class="sub">${G.sub}</div>`;
    h += `<div class="howto"><b>Goal:</b> ${G.goal}<ul>${G.how.map(x => '<li>' + x + '</li>').join('')}</ul></div>`;
    (G.options || []).forEach(o => {
      opts[o.key] = opts[o.key] || o.choices[0].v;
      h += `<div class="lbl">${esc(o.label)}</div><div class="seg" style="--n:${Math.min(o.choices.length, 4)}" data-opt="${o.key}">` +
        o.choices.map(c => `<button type="button" data-v="${c.v}" aria-pressed="${opts[o.key] === c.v}">${c.img ? `<img src="${c.img}" alt="">` : ''}<strong>${c.label}</strong>${c.desc ? `<span>${c.desc}</span>` : ''}</button>`).join('') + '</div>';
    });
    h += `<div class="lbl">PICK YOUR LEVEL</div><div class="seg" data-opt="__diff">
      <button type="button" data-v="easy" aria-pressed="${diff === 'easy'}"><strong>EASY</strong><span>${G.easy || 'Learn the ropes'}</span></button>
      <button type="button" data-v="hard" aria-pressed="${diff === 'hard'}"><strong>HARD</strong><span>${G.hard || 'Faster and tougher'}</span></button></div>`;
    if (saved && saved.state) h += `<button class="big" type="button" data-act="resume">▶ RESUME · ${Number(saved.score || 0).toLocaleString()}</button>`;
    h += `<button class="big${saved && saved.state ? ' alt' : ''}" type="button" data-act="play">▶ ${saved && saved.state ? 'NEW GAME' : 'PLAY'}</button>`;
    if (window.GTS) h += GTS.badgeHTML();
    h += `<div class="note">Music: songs from Home Rule (Various Artists) and MJLYST. Tap ♪ to set music and effects volume.</div>`;
    ovStart.innerHTML = h;
    if (G.bg) ovStart.style.backgroundImage = `linear-gradient(180deg,rgba(10,8,18,.55),rgba(10,8,18,.3) 30%,rgba(10,8,18,.95) 62%),url("${G.bg}")`;
    ovStart.style.backgroundSize = 'cover'; ovStart.style.backgroundPosition = 'center';
    ovStart.hidden = false;
  }

  function onStartClick(e) {
    const b = e.target.closest('button'); if (!b) return;
    const seg = b.closest('.seg');
    if (seg) {
      seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      if (seg.dataset.opt === '__diff') diff = b.dataset.v; else opts[seg.dataset.opt] = b.dataset.v;
      Audio.sfx('tap'); return;
    }
    if (b.dataset.act === 'play') begin(null);
    if (b.dataset.act === 'resume') begin(store.get(saveKey(), null));
  }

  function begin(saved) {
    Audio.unlock();
    ovStart.hidden = true; ovOver.hidden = true; ovPause.hidden = true;
    over = false; paused = false; root.classList.remove('gt-paused'); running = true; asking = false; started = true;
    if (saved) { diff = saved.diff; opts = saved.opts || {}; score = saved.score || 0; lives = saved.lives; }
    else { score = 0; lives = G.lives || 0; store.del(saveKey()); }
    layout();
    G.start(diff, opts, saved ? saved.state : null);
    rwa('game_played', G.id);
    if (padEl) padEl.hidden = false;
    Audio.layers(G.layers0 || 4); if (!G.noMusic) Audio.start();
    const p = profile(); p.played[G.id] = (p.played[G.id] || 0) + (saved ? 0 : 1); store.set('gt_profile', p);
    if (!saved && G.intro) GT.fact(G.intro, 4.5);
  }

  // ---------- pause / resume ----------
  function pause() {
    if (!running || over || paused || asking) return;
    paused = true; root.classList.add('gt-paused'); persist(); Audio.stop();
    ovPause.innerHTML = `<div class="kicker">${esc(G.title.replace(/<[^>]+>/g, ' '))}</div><div class="ttl">PAUSED</div><div class="sub">Your spot and your score are saved.</div>
      <button class="big" type="button" data-act="go">▶ KEEP PLAYING</button><button class="big alt" type="button" data-act="leave">SAVE &amp; LEAVE</button>`;
    ovPause.hidden = false;
  }
  function unpause() { paused = false; root.classList.remove('gt-paused'); ovPause.hidden = true; last = 0; if (!G.noMusic) Audio.start(); }

  // ---------- game over ----------
  function gameOver(o = {}) {
    if (over) return; over = true; running = false; store.del(saveKey()); Audio.stop();
    Audio.sfx(o.win ? 'win' : 'die');
    const p = profile(), prev = p.best[G.id] || 0, isBest = score > prev;
    if (isBest) p.best[G.id] = score;
    const earned = Math.max(0, Math.round(score / (G.pointsDiv || 10)));
    p.points += earned; store.set('gt_profile', p);
    const show = () => {
      ovOver.innerHTML = `<img class="hrmf-mark" src="../assets/hrmf-logo.svg" alt="Home Rule Music &amp; Film"><div class="kicker">${esc(G.title.replace(/<[^>]+>/g, ' '))}</div><div class="ttl">${o.title || (o.win ? 'CLEARED!' : 'GAME OVER')}</div>
        ${o.msg ? `<div class="sub">${o.msg}</div>` : ''}<div class="score-big">${score.toLocaleString()}</div>
        <div class="sub">${isBest ? '<b style="color:#ffd23f">New best!</b> · ' : 'Best ' + Math.max(prev, score).toLocaleString() + ' · '}+${earned} GameTraq points · balance ${p.points.toLocaleString()}</div>
        <button class="big" type="button" data-act="again">▶ PLAY AGAIN</button><button class="big alt" type="button" data-act="menu">CHANGE LEVEL</button>
        ${window.GTS ? GTS.badgeHTML() : ''}<a class="note" href="/gametraq" style="color:#fff">← GameTraq home</a>`;
      ovOver.hidden = false;
    };
    if (o.bonus) setTimeout(() => GT.ask(o.bonus).then(show), 500); else setTimeout(show, 450);
  }

  // ---------- public API for games ----------
  const GT = window.GT = {
    store, esc, audio: Audio,
    get W() { return W; }, get H() { return H; }, get score() { return score; }, get lives() { return lives; },
    get diff() { return diff; }, get hard() { return diff === 'hard'; }, get opts() { return opts; },
    get running() { return running && !paused && !over && !asking; },
    get stage() { return stage; },
    add(n) { score = Math.max(0, score + Math.round(n)); },
    setScore(n) { score = n; },
    sfx: n => Audio.sfx(n),
    loseLife() { if (!G.lives) return 1; lives--; Audio.sfx(lives > 0 ? 'bad' : 'die'); if (lives <= 0) { gameOver(); return 0; } return lives; },
    gainLife() { if (G.lives && lives < G.lives) lives++; },
    gameOver, pause,
    fact(text, secs = 3.5, head = 'DID YOU KNOW?') { toastEl.innerHTML = `<b>${head}</b>${text}`; toastEl.hidden = false; toastT = secs; },
    // bonus question: pauses the game, resolves true/false
    ask(q) {
      return new Promise(res => {
        asking = true;
        ovQ.innerHTML = `<div class="qcard"><h3>${q.head || 'BONUS QUESTION'}${q.pts ? ' · +' + q.pts : ''}</h3><p>${q.q}</p>${q.a.map((a, i) => `<button type="button" data-i="${i}">${a}</button>`).join('')}<button type="button" data-i="skip" style="border:0;background:none;text-align:center;opacity:.6;font-size:13px">Skip</button></div>`;
        ovQ.hidden = false;
        ovQ.onclick = e => {
          const b = e.target.closest('button'); if (!b) return;
          ovQ.onclick = null;
          const ok = b.dataset.i !== 'skip' && +b.dataset.i === q.correct;
          if (b.dataset.i !== 'skip') { b.classList.add(ok ? 'right' : 'wrong'); ovQ.querySelectorAll('button')[q.correct].classList.add('right'); }
          if (ok && q.pts) score += q.pts;
          Audio.sfx(ok ? 'point' : 'tap');
          setTimeout(() => { ovQ.hidden = true; asking = false; last = 0; res(ok); }, b.dataset.i === 'skip' ? 0 : 900);
        };
      });
    },
    // test hooks: Playwright drives these to prove the full loop
    _test: {
      state: () => ({ running, paused, over, score, lives, asking }),
      kill() { if (G.lives) { lives = 1; GT.loseLife(); } else gameOver(); },
      leave() { persist(); location.reload(); }
    },
    boot(game) {
      G = game;
      rwa('game_opened', G.id);
      const ci = CATALOG.findIndex(c => c.id === G.id);
      Audio.seed(ci >= 0 ? ci : [...G.id].reduce((h, ch) => h + ch.charCodeAt(0), 0)); // this game's song in the rotation
      document.title = (G.title.replace(/<[^>]+>/g, ' ') + ' — GameTraq');
      root = el('div'); root.id = 'gt'; document.body.appendChild(root);
      // Home Rule Festival + sponsor banner: one slim rotating strip at the very top of every game
      const fest = el('div'); fest.id = 'festbar'; fest.setAttribute('aria-label', 'Home Rule Music Festival and sponsors');
      fest.innerHTML = window.GTS ? GTS.barHTML() :
        '<div class="fbar-card fbar-on"><img class="fbar-logo" src="https://ramoworks.com/demo/gametraq/play/assets/logo-hrmf.png" alt="Home Rule"><div class="fbar-txt"><div class="fbar-t1">Home Rule Music Festival</div><div class="fbar-t2">June 19, 2027 \u00b7 The Parks at Walter Reed</div><a class="fbar-link" href="https://ramoworks.com/dcstories">Learn more \u00b7 Be a vendor \u00b7 Become a sponsor</a></div></div>' +
        '<div class="fbar-card"><img class="fbar-logo" src="https://ramoworks.com/demo/gametraq/play/assets/logo-ledos.png" alt="Ledo Pizza"><div class="fbar-txt"><div class="fbar-kick">Ledo Pizza \u00b7 Georgia Ave</div><div class="fbar-fact">Ledo Pizza has been Maryland\u2019s square-pizza original since 1955 \u2014 they say corners are meant to be cut.</div></div></div>' +
        '<div class="fbar-card"><div class="fbar-mark">EATON HOTEL<span>WASHINGTON DC</span></div><div class="fbar-txt"><div class="fbar-kick">Eaton DC</div><div class="fbar-fact">Eaton DC \u2014 the downtown hotel built around art, radio and community.</div></div></div>';
      root.appendChild(fest);
      const fbCards = fest.children; let fbI = 0;
      setInterval(() => { if (document.hidden || root.classList.contains('gt-paused')) return; fbCards[fbI].classList.remove('fbar-on'); fbI = (fbI + 1) % fbCards.length; fbCards[fbI].classList.add('fbar-on'); }, 6000);
      stage = el('div'); stage.id = 'stage'; root.appendChild(stage);
      if (G.canvas !== false) { canvas = el('canvas'); stage.appendChild(canvas); ctx2d = canvas.getContext('2d'); }
      hud = el('div', 'hud'); root.appendChild(hud);
      music = el('button', 'mbtn' + (Audio.on ? '' : ' off'), '♪'); music.type = 'button'; music.setAttribute('aria-label', 'Music on or off'); root.appendChild(music);
      const back = el('button', 'bbtn', '←'); back.type = 'button'; back.setAttribute('aria-label', 'Back to GameTraq home'); root.appendChild(back);
      back.addEventListener('click', e => { e.stopPropagation(); persist(); location.href = '/gametraq'; });
      toastEl = el('div', 'toast'); toastEl.hidden = true; root.appendChild(toastEl);
      if (G.pad === 'steer' || G.pad === 'jump') {
        padEl = el('div', 'pad', G.padLabel || (G.pad === 'jump' ? 'TAP TO JUMP' : 'DRAG TO STEER'));
        knob = el('div', 'knob'); knob.style.opacity = 0; padEl.appendChild(knob); padEl.hidden = true; root.appendChild(padEl);
        let pid = null;
        const vec = e => { const r = padEl.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1;
          knob.style.left = (e.clientX - r.left - 31) + 'px'; knob.style.top = (e.clientY - r.top - 31) + 'px'; return [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)), (e.clientX - r.left) / r.width]; };
        padEl.addEventListener('pointerdown', e => { if (!GT.running) return; e.preventDefault(); pid = e.pointerId; padEl.setPointerCapture(pid); knob.style.opacity = 1; const v = vec(e); G.padDown && G.padDown(...v); G.padMove && G.padMove(...v); });
        padEl.addEventListener('pointermove', e => { if (e.pointerId !== pid) return; const v = vec(e); G.padMove && G.padMove(...v); });
        const end = e => { if (e.pointerId !== pid) return; pid = null; knob.style.opacity = 0; G.padUp && G.padUp(); };
        padEl.addEventListener('pointerup', end); padEl.addEventListener('pointercancel', end);
      }
      ovStart = el('div', 'ov'); ovPause = el('div', 'ov center'); ovOver = el('div', 'ov center'); ovQ = el('div', 'ov center');
      [ovPause, ovOver, ovQ].forEach(o => o.hidden = true);
      root.append(ovStart, ovPause, ovOver, ovQ);
      if (window.GTS) { const bug = el('a', 'gts-bug'); bug.href = GTS.PRESENTING.url; bug.target = '_blank'; bug.rel = 'noopener'; bug.setAttribute('aria-label', 'Easyday Premium Gummies — learn more'); bug.innerHTML = `<img src="${GTS.PRESENTING.logo}" alt="">`; root.appendChild(bug); }
      if (G.hudChip) { root.classList.add('has-hudchip'); startHudChip(); }
      if (G.credit) { const c = el('div', 'credit', G.credit); root.appendChild(c); }

      ovStart.addEventListener('click', onStartClick);
      ovPause.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.act === 'leave') { persist(); location.href = '/gametraq'; } else unpause(); });
      ovOver.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.act === 'again') begin(null); else { ovOver.hidden = true; buildStart(); } });
      // ♪ opens the sound panel: now playing (song name only, Various Artists) + music and effects volume
      const snd = el('div', 'sndp'); snd.hidden = true; root.appendChild(snd);
      snd.innerHTML = `<div class="np"><small>NOW PLAYING</small><b id="gtNp">—</b><span id="gtNpBy">Various Artists</span></div>
        <label>Music <input type="range" min="0" max="100" step="5" id="gtVm"></label>
        <label>Effects <input type="range" min="0" max="100" step="5" id="gtVs"></label>
        <button type="button" id="gtSndX">Done</button>`;
      const np = $('#gtNp', snd), npBy = $('#gtNpBy', snd), vmIn = $('#gtVm', snd), vsIn = $('#gtVs', snd);
      const syncBtn = () => music.classList.toggle('off', !Audio.on);
      // credit line (♪ panel holds the tappable album link): "Various Artists" for Omar's songs; the artist + album link only where a track carries one (MJLYST)
      const credit = (withLink = true) => { const t = Audio.musicVol > 0 && Audio.nowTrack; return t && t.artist ? `${esc(t.artist)}${t.link && withLink ? ` · <a class="np-link" href="${esc(t.link)}" target="_blank" rel="noopener">${esc(t.linkText || 'Listen')} ↗</a>` : ''}` : 'Various Artists'; };
      const showNp = () => { np.textContent = Audio.musicVol <= 0 ? 'Music off' : (Audio.nowPlaying || 'Go-go beat'); npBy.innerHTML = credit(); };
      // on-screen "Now Playing" card: each time a song starts it shows the title for a few seconds, then fades
      const npCard = el('div', 'npcard'); npCard.setAttribute('role', 'status'); npCard.setAttribute('aria-live', 'polite'); root.appendChild(npCard);
      let npT = 0;
      Audio.onTrack = () => {
        showNp(); if (!Audio.nowPlaying || Audio.musicVol <= 0) return;
        npCard.innerHTML = `<small>♪ NOW PLAYING</small><b>${esc(Audio.nowPlaying)}</b><span>${credit(false)}</span>`; // no link here: the card floats over play, so a tap must not leave the game
        npCard.classList.add('on'); clearTimeout(npT); npT = setTimeout(() => npCard.classList.remove('on'), 5000);
      };
      ['pointerdown', 'click', 'keydown'].forEach(t => snd.addEventListener(t, e => e.stopPropagation()));
      vmIn.addEventListener('input', () => { Audio.unlock(); Audio.setMusic(vmIn.value / 100); if (GT.running && !G.noMusic) Audio.start(); else if (!GT.running) Audio.stop(); showNp(); syncBtn(); });
      vsIn.addEventListener('input', () => { Audio.setSfx(vsIn.value / 100); syncBtn(); });
      vsIn.addEventListener('change', () => Audio.sfx('point'));
      $('#gtSndX', snd).addEventListener('click', () => { snd.hidden = true; });
      music.addEventListener('click', e => { e.stopPropagation(); Audio.unlock(); vmIn.value = Math.round(Audio.musicVol * 100); vsIn.value = Math.round(Audio.sfxVol * 100); showNp(); snd.hidden = !snd.hidden; });
      hud.addEventListener('pointerdown', () => pause());

      const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      stage.addEventListener('pointerdown', e => {
        pointers.set(e.pointerId, 1);
        if (pointers.size >= 2 && G.twoFingerPause !== false) { pause(); return; }
        if (!GT.running) return; G.down && G.down(...local(e), e);
      });
      stage.addEventListener('pointermove', e => { if (GT.running && G.move) G.move(...local(e), e); });
      const up = e => { pointers.delete(e.pointerId); if (GT.running && G.up) G.up(...local(e), e); };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      window.addEventListener('keydown', e => {
        if (e.key === 'p' || e.key === 'Escape') { paused ? unpause() : pause(); return; }
        if (GT.running && G.key) G.key(e.key, true, e);
      });
      window.addEventListener('keyup', e => { if (GT.running && G.key) G.key(e.key, false, e); });
      document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
      window.addEventListener('pagehide', () => { persist(); Audio.save(); });
      window.addEventListener('resize', layout);
      layout(); buildStart(); requestAnimationFrame(frame);
    }
  };

  // ---------- small helpers games share ----------
  GT.img = src => { const i = new Image(); i.src = src; return i; };
  GT.cover = (c, img, x, y, w, h, fx = .5, fy = .5) => {
    if (!img.complete || !img.naturalWidth) return false;
    const r = w / h, iw = img.naturalWidth, ih = img.naturalHeight; let sw = iw, sh = ih;
    if (iw / ih > r) sw = ih * r; else sh = iw / r;
    c.drawImage(img, (iw - sw) * fx, (ih - sh) * fy, sw, sh, x, y, w, h); return true;
  };
  GT.rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  GT.rand = (a, b) => a + Math.random() * (b - a);
  GT.pick = a => a[Math.random() * a.length | 0];
  GT.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  GT.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
})();
