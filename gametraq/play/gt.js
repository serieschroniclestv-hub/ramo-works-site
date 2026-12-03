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
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: play on without saving */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { } }
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- audio: a stand-in go-go pocket + sound effects, low in the background ----------
  const Audio = (() => {
    let ac = null, master = null, on = store.get('gt_music', true), timer = null, step = 0, next = 0, layers = 4;
    const bpm = 98, s16 = 60 / bpm / 4;
    function ctx() {
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
        ac = new C(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
      }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    }
    function env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
    function tone(t, f, d, type, peak, f2) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, 0.004, d, peak); o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.05);
    }
    function noise(t, d, peak, hp) {
      const b = ac.createBuffer(1, Math.max(1, ac.sampleRate * d | 0), ac.sampleRate), a = b.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = hp;
      env(g, t, 0.002, d, peak); s.connect(f); f.connect(g); g.connect(master); s.start(t);
    }
    const drum = {
      kick: (t, v = 1) => tone(t, 120, 0.22, 'sine', 0.55 * v, 40),
      snare: (t, v = 1) => { noise(t, 0.14, 0.22 * v, 1500); tone(t, 220, 0.08, 'triangle', 0.12 * v); },
      hat: (t, v = 1) => noise(t, 0.035, 0.07 * v, 7000),
      bell: (t, v = 1) => { tone(t, 800, 0.09, 'square', 0.035 * v); tone(t, 540, 0.09, 'square', 0.03 * v); },
      conga: (t, v = 1, hi) => tone(t, hi ? 330 : 240, 0.16, 'sine', 0.22 * v, hi ? 280 : 200),
      tom: (t, v = 1) => tone(t, 160, 0.25, 'sine', 0.35 * v, 90)
    };
    // the go-go "pocket": kick, swung snare/hat, cowbell, congas; layers 1..4
    const K = [1,0,0,0, 0,0,1,0, 0,0,1,0, 0,0,0,0], SN = [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
      BL = [1,0,1,0, 0,1,0,1, 1,0,1,0, 0,0,1,0], CG = [0,0,1,1, 0,0,1,0, 0,1,0,1, 0,0,1,1];
    function sched() {
      while (next < ac.currentTime + 0.12) {
        const i = step % 16, sw = (i % 2) ? s16 * 0.16 : 0, t = next + sw;
        if (K[i]) drum.kick(t, 0.5);
        if (layers >= 2) { drum.hat(t, i % 2 ? 0.5 : 0.8); if (SN[i]) drum.snare(t, 0.45); }
        if (layers >= 3 && BL[i]) drum.bell(t, 0.6);
        if (layers >= 4 && CG[i]) drum.conga(t, 0.45, i % 4 === 3);
        step++; next += s16;
      }
    }
    return {
      get on() { return on; },
      unlock() { ctx(); },
      start() { if (!on || !ctx()) return; if (timer) return; next = ac.currentTime + 0.05; step = 0; timer = setInterval(sched, 30); },
      stop() { clearInterval(timer); timer = null; },
      toggle() { on = !on; store.set('gt_music', on); on ? this.start() : this.stop(); return on; },
      layers(n) { layers = Math.max(1, Math.min(4, n)); },
      drum(name, v) { if (!ctx() || !drum[name]) return; drum[name](ac.currentTime + 0.001, v || 1); },
      sfx(name) {
        if (!on || !ctx()) return; const t = ac.currentTime + 0.001;
        ({
          tap: () => tone(t, 660, 0.05, 'triangle', 0.12),
          point: () => { tone(t, 880, 0.07, 'square', 0.06); tone(t + 0.06, 1320, 0.09, 'square', 0.05); },
          hit: () => { noise(t, 0.08, 0.12, 900); tone(t, 300, 0.08, 'square', 0.06, 150); },
          shoot: () => tone(t, 900, 0.08, 'square', 0.04, 300),
          jump: () => tone(t, 300, 0.15, 'triangle', 0.12, 700),
          bad: () => tone(t, 200, 0.25, 'sawtooth', 0.08, 90),
          die: () => { tone(t, 400, 0.5, 'sawtooth', 0.09, 60); noise(t, 0.3, 0.1, 400); },
          win: () => [523, 659, 784, 1046].forEach((f, i) => tone(t + i * 0.09, f, 0.16, 'square', 0.06))
        }[name] || (() => { }))();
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
    h += `<div class="note">Music is a stand-in go-go beat until Home Rule's own tracks are added. Tap ♪ to turn it off.</div>`;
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
      music.addEventListener('click', e => { e.stopPropagation(); Audio.unlock(); const on = Audio.toggle(); music.classList.toggle('off', !on); if (on && (!GT.running || G.noMusic)) Audio.stop(); });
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
      window.addEventListener('pagehide', persist);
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
