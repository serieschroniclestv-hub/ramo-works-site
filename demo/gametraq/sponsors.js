/* GameTraq sponsors + the 21+ check on Easyday links.
   One file for the portal (gametraq/index.html) and every game in gametraq/play/.
   - GTS.SPONSORS: the rotating top bar, in order. Edit this list to add or drop a sponsor.
   - GTS.PRESENTING: the presenting sponsor shown on start, game-over and in-play badges.
   - GameTraq is open to everyone. Only a tap on an Easyday link asks for a birth
     date before opening their site; a "yes" is remembered on this device for 30 days. */
(function () {
  var A = '/demo/gametraq/play/assets/';
  var PRESENTING = {
    name: 'Easyday Premium Gummies',
    logo: A + 'logo-easyday.png',
    url: '/gametraq/easyday/',
    site: 'https://easydayedibles.com/quiz',
    line: 'Free gummy pilot at DC dispensaries',
    cta: 'Get a free gummy'
  };
  var SPONSORS = [
    { logo: A + 'logo-hrmf.png', alt: 'Home Rule', t1: 'Home Rule Music Festival', t2: 'June 19, 2027 · The Parks at Walter Reed', link: 'https://ramoworks.com/dcstories', cta: 'Learn more · Be a vendor · Become a sponsor' },
    { logo: PRESENTING.logo, alt: 'Easyday', t1: 'Easyday Premium Gummies', t2: 'Presenting sponsor · 21+', link: PRESENTING.url, cta: 'Learn more · Free gummy pilot' },
    { logo: A + 'logo-ledos.png', alt: 'Ledo Pizza', kick: 'Ledo Pizza · Georgia Ave', fact: 'Ledo Pizza has been Maryland’s square-pizza original since 1955 — they say corners are meant to be cut.' },
    { mark: 'EATON HOTEL<span>WASHINGTON DC</span>', kick: 'Eaton DC', fact: 'Eaton DC — the downtown hotel built around art, radio and community.' },
    { logo: A + 'logo-hr-records.png', alt: 'Home Rule Records', kick: 'Home Rule Records', fact: 'DC sounds, DC artists — the label behind the festival stage.' },
    { logo: A + 'logo-whur.png', alt: 'WHUR 96.3', kick: 'WHUR 96.3 FM', fact: 'Howard University’s radio station, on the air in DC since 1971.' },
    { logo: A + 'logo-wpfw.png', alt: 'WPFW 89.3', kick: 'WPFW 89.3 FM', fact: 'Jazz and justice radio for Washington, DC.' },
    { logo: A + 'logo-capitalbop.png', alt: 'CapitalBop', kick: 'CapitalBop', fact: 'Live jazz across DC — shows, listings and the city’s jazz community.' },
    { logo: A + 'logo-events-dc.png', alt: 'Events DC', kick: 'Events DC', fact: 'The people behind DC’s big stages, conventions and city events.' },
    { logo: A + 'logo-monumental.png', alt: 'Monumental Sports', kick: 'Monumental Sports', fact: 'Home of DC’s pro teams — the Wizards, Capitals and Mystics.' },
    { logo: A + 'logo-aarp-dc.png', alt: 'AARP DC', kick: 'AARP DC', fact: 'Serving DC residents 50+ with events, advocacy and community.' }
  ];

  function card(s, on) {
    var art = s.mark ? '<div class="fbar-mark">' + s.mark + '</div>' : '<img class="fbar-logo" src="' + s.logo + '" alt="' + s.alt + '">';
    var txt = s.t1
      ? '<div class="fbar-t1">' + s.t1 + '</div><div class="fbar-t2">' + s.t2 + '</div>'
      : '<div class="fbar-kick">' + s.kick + '</div><div class="fbar-fact">' + s.fact + '</div>';
    if (s.link) txt += '<a class="fbar-link" href="' + s.link + '" target="_blank" rel="noopener">' + s.cta + '</a>';
    return '<div class="fbar-card' + (on ? ' fbar-on' : '') + '">' + art + '<div class="fbar-txt">' + txt + '</div></div>';
  }
  function barHTML() { return SPONSORS.map(function (s, i) { return card(s, i === 0); }).join(''); }
  function rotate(box, isPaused) {
    var c = box.children, i = 0;
    if (c.length < 2) return;
    setInterval(function () {
      if (document.hidden || (isPaused && isPaused())) return;
      c[i].classList.remove('fbar-on'); i = (i + 1) % c.length; c[i].classList.add('fbar-on');
    }, 5000);
  }
  function mountBar(box) { if (!box) return; box.innerHTML = barHTML(); rotate(box); }
  function badgeHTML(cls) {
    return '<a class="' + (cls || 'gts-badge') + '" href="' + PRESENTING.url + '" target="_blank" rel="noopener">' +
      '<img src="' + PRESENTING.logo + '" alt="Easyday Premium Gummies"><span><small>Presented by</small><b>Easyday Premium Gummies</b><em>' + PRESENTING.cta + ' →</em></span></a>';
  }


  /* ---------- sponsor logos INSIDE the games ----------
     GTS.drawLogo(ctx, i, x, y, w, h, opts) paints sponsor i (wraps around the
     list) on a light sticker plate, fitted inside the box — for canvas games.
     GTS.logoChip(i, label) returns a small "Sponsored by [logo]" element for
     the DOM games. Both only ever sit in free space or on game scenery. */
  var LOGOS = null;
  function logos() {
    if (!LOGOS) {
      var seen = {};
      LOGOS = SPONSORS.filter(function (s) { if (!s.logo || seen[s.logo]) return false; seen[s.logo] = 1; return true; })
        .map(function (s) { var im = new Image(); im.decoding = 'async'; im.src = s.logo; return { img: im, alt: s.alt || '' }; });
    }
    return LOGOS;
  }
  function pick(i) { var L = logos(); return L[((i | 0) % L.length + L.length) % L.length]; }
  function drawLogo(c, i, x, y, w, h, o) {
    o = o || {}; var L = pick(i), im = L.img;
    if (!im.complete || !im.naturalWidth || w < 8 || h < 8) return false;
    var pad = o.pad == null ? Math.max(2, Math.min(w, h) * .1) : o.pad;
    var ar = im.naturalWidth / im.naturalHeight, bw = w - pad * 2, bh = bw / ar;
    if (bh > h - pad * 2) { bh = h - pad * 2; bw = bh * ar; }
    c.save();
    if (o.alpha != null) c.globalAlpha = o.alpha;
    if (o.rot) { c.translate(x + w / 2, y + h / 2); c.rotate(o.rot); x = -w / 2; y = -h / 2; }
    if (o.plate !== false) {
      var pw = o.fit ? bw + pad * 2 : w, ph = o.fit ? bh + pad * 2 : h, px = x + (w - pw) / 2, py = y + (h - ph) / 2, r = o.r == null ? Math.min(6, ph / 4) : o.r;
      c.fillStyle = o.plate || '#f4f2ee';
      c.beginPath(); c.moveTo(px + r, py); c.arcTo(px + pw, py, px + pw, py + ph, r); c.arcTo(px + pw, py + ph, px, py + ph, r);
      c.arcTo(px, py + ph, px, py, r); c.arcTo(px, py, px + pw, py, r); c.closePath(); c.fill();
      if (o.edge) { c.strokeStyle = o.edge; c.lineWidth = 1; c.stroke(); }
    }
    c.drawImage(im, x + (w - bw) / 2, y + (h - bh) / 2, bw, bh);
    c.restore();
    return true;
  }
  /* GTS.autoChip(root, label): keeps a "Sponsored by" chip in the open space
     below (or else above) a DOM game's content. It is positioned absolutely,
     so it never moves or shrinks the board, and it is skipped when there is
     not enough room. The sponsor changes every 15 seconds. */
  function autoChip(root, label) {
    if (!root || root.__gtsChip) return; root.__gtsChip = 1;
    var chip = null, queued = false, base = Math.random() * 10 | 0;
    function place() {
      queued = false; if (!root.isConnected) return;
      if (chip && chip.parentNode) chip.parentNode.removeChild(chip);
      var r = root.getBoundingClientRect(), cs = getComputedStyle(root), top = 1e9, bot = -1e9;
      for (var k = 0; k < root.children.length; k++) {
        var e = root.children[k]; if (e === chip) continue;
        var b = e.getBoundingClientRect(); if (!b.height || getComputedStyle(e).position === 'absolute') continue;
        top = Math.min(top, b.top); bot = Math.max(bot, b.bottom);
      }
      if (bot < -1e8 || !r.height) return;
      var freeDn = r.bottom - 10 - bot, freeUp = top - (r.top + parseFloat(cs.paddingTop || 0)), H = 38, y;
      if (freeDn >= H + 8) y = bot - r.top + (freeDn - H) / 2;
      else if (freeUp >= H + 8) y = parseFloat(cs.paddingTop || 0) + (freeUp - H) / 2;
      else return;
      chip = logoChip(base + (Date.now() / 15000 | 0), label);
      chip.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);margin:0;z-index:1;top:' + Math.round(y) + 'px';
      root.appendChild(chip);
    }
    function later() { if (!queued) { queued = true; requestAnimationFrame(place); } }
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i], mine = true, j;
        for (j = 0; j < m.addedNodes.length; j++) if (m.addedNodes[j] !== chip) mine = false;
        for (j = 0; j < m.removedNodes.length; j++) if (!(m.removedNodes[j].classList && m.removedNodes[j].classList.contains('gts-chip'))) mine = false;
        if (!mine) { later(); return; }
      }
    }).observe(root, { childList: true });
    window.addEventListener('resize', later);
    setInterval(function () { if (!document.hidden) later(); }, 15000);
    later();
  }
  function logoChip(i, label) {
    var L = pick(i), d = document.createElement('div');
    d.className = 'gts-chip';
    d.innerHTML = '<small>' + (label || 'Sponsored by') + '</small><span><img alt=""></span>';
    var img = d.querySelector('img'); img.src = L.img.src; img.alt = L.alt;
    return d;
  }

  /* ---------- 21+ check before leaving for Easyday's site ---------- */
  var OK_KEY = 'gt_age_ok', DAYS30 = 30 * 864e5;
  function passed() { try { var t = +localStorage.getItem(OK_KEY); return t && Date.now() - t < DAYS30; } catch (e) { return false; } }
  var CSS =
    '#gtsGate{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(6,8,12,.94);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);font-family:Archivo,Inter,system-ui,sans-serif;color:#f5f7fa}' +
    '#gtsGate .g-card{width:min(420px,100%);background:#151922;border:1px solid #2a3140;border-radius:18px;padding:26px 22px 20px;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.6)}' +
    '#gtsGate .g-logos{display:flex;justify-content:center;align-items:center;gap:14px;margin-bottom:12px}' +
    '#gtsGate .g-logos img{width:104px;height:104px;object-fit:contain}' +
    '#gtsGate h2{margin:4px 0 6px;font:900 1.45rem "Archivo Black",Archivo,sans-serif;letter-spacing:-.01em}' +
    '#gtsGate p{margin:0 0 14px;color:#aab4c3;font-size:.95rem;line-height:1.4}' +
    '#gtsGate .g-lbl{display:block;text-align:left;font-size:.72rem;font-weight:800;letter-spacing:.16em;color:#aab4c3;margin:0 0 6px}' +
    '#gtsGate .g-dob{display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:8px;margin-bottom:14px}' +
    '#gtsGate select{width:100%;min-height:48px;border-radius:10px;border:1px solid #2a3140;background:#0b0d12;color:#f5f7fa;font:700 1rem inherit;padding:0 10px}' +
    '#gtsGate .g-btns{display:grid;grid-template-columns:1.4fr 1fr;gap:10px}' +
    '#gtsGate button{min-height:50px;border-radius:12px;font:800 1rem Archivo,Inter,sans-serif;cursor:pointer}' +
    '#gtsGate .g-yes{background:#e53224;border:1px solid #e53224;color:#fff}' +
    '#gtsGate .g-no{background:transparent;border:1px solid #2a3140;color:#f5f7fa}' +
    '#gtsGate .g-msg{min-height:1.2em;margin:12px 0 0;color:#ffb02e;font-weight:700;font-size:.9rem}' +
    '#gtsGate .g-back{margin-top:14px;min-height:40px;background:none;border:0;color:#aab4c3;font-weight:700;font-size:.9rem;text-decoration:underline}' +
    '#gtsGate.g-denied .g-form{display:none}' +
    'html.gts-locked,html.gts-locked body{overflow:hidden!important}' +
    /* presenting-sponsor badge used on start / game-over screens */
    '.gts-badge{display:flex;align-items:center;gap:10px;text-decoration:none;color:#fff;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);border-radius:14px;padding:6px 14px 6px 6px;margin:2px auto 4px;max-width:340px}' +
    '.gts-badge img{width:46px;height:46px;flex:none}' +
    '.gts-badge span{display:flex;flex-direction:column;text-align:left;line-height:1.15}' +
    '.gts-badge small{font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:#cfd6e0}' +
    '.gts-badge b{font-size:14px}' +
    '.gts-badge em{font-style:normal;font-size:11px;font-weight:800;color:#ffd23f}' +
    /* small always-on logo while playing */
    '.gts-bug{position:absolute;z-index:31;right:10px;top:calc(var(--fest-h,54px) + 48px);width:34px;height:34px;border-radius:50%;opacity:.92;box-shadow:0 4px 12px rgba(0,0,0,.45)}' +
    '.gts-bug img{width:100%;height:100%;display:block}' +
    /* in-game "Sponsored by" chip (DOM games) — sits in free space only */
    '.gts-chip{display:inline-flex;align-items:center;gap:8px;margin:8px auto 0;padding:4px 6px 4px 10px;border-radius:999px;background:rgba(10,14,24,.82);border:1px solid rgba(255,255,255,.18);color:#e3e8ef;pointer-events:none;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.25)}' +
    '.gts-chip small{font:800 9.5px/1 Archivo,Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase}' +
    '.gts-chip span{display:flex;align-items:center;justify-content:center;height:26px;min-width:44px;padding:2px 6px;border-radius:7px;background:#f4f2ee}' +
    '.gts-chip img{height:22px;max-width:84px;object-fit:contain;display:block}';

  function addCSS() { var s = document.createElement('style'); s.id = 'gtsCSS'; s.textContent = CSS; document.head.appendChild(s); }
  function opts(from, to, label, pad) {
    var h = '<option value="">' + label + '</option>';
    if (from <= to) for (var i = from; i <= to; i++) h += '<option value="' + i + '">' + (pad && i < 10 ? '0' + i : i) + '</option>';
    else for (var j = from; j >= to; j--) h += '<option value="' + j + '">' + j + '</option>';
    return h;
  }
  /* The age check only stands between a visitor and Easyday's own website.
     GameTraq itself stays open to everyone. */
  function isEasyday(href) { return /(^|\/\/)(www\.)?easydayedibles\.com/i.test(href || '') || /\/gametraq\/easyday\/?($|[?#]|index\.html)/.test(href || ''); }
  function go(url) {
    if (!/^https?:\/\//.test(url) || url.indexOf(location.origin) === 0) { location.href = url; return; }  // our own pilot page: same tab
    var w = window.open(url, '_blank'); if (w) { try { w.opener = null; } catch (e) { } } else location.href = url;
  }
  function gate(url, onPage) {
    if (document.getElementById('gtsGate')) return;
    var yr = new Date().getFullYear();
    var g = document.createElement('div');
    g.id = 'gtsGate'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); g.setAttribute('aria-labelledby', 'gtsGateTitle');
    g.innerHTML =
      '<div class="g-card">' +
        '<div class="g-logos"><img src="' + PRESENTING.logo + '" alt="Easyday Premium Gummies"></div>' +
        '<h2 id="gtsGateTitle">Are you 21 or older?</h2>' +
        '<p class="g-sub">' + (onPage ? 'This page is about Easyday Premium Gummies and is for adults 21 and older.' : 'You’re heading to Easyday Premium Gummies. This part is for adults 21 and older.') + '</p>' +
        '<div class="g-form">' +
          '<span class="g-lbl">YOUR BIRTH DATE</span>' +
          '<div class="g-dob"><select id="gtsM" aria-label="Birth month">' + opts(1, 12, 'MM', true) + '</select>' +
          '<select id="gtsD" aria-label="Birth day">' + opts(1, 31, 'DD', true) + '</select>' +
          '<select id="gtsY" aria-label="Birth year">' + opts(yr, yr - 100, 'YYYY') + '</select></div>' +
          '<div class="g-btns"><button type="button" class="g-yes" id="gtsYes">Yes, I’m 21+</button><button type="button" class="g-no" id="gtsNo">No</button></div>' +
        '</div>' +
        '<p class="g-msg" id="gtsMsg" aria-live="polite"></p>' +
        '<button type="button" class="g-back" id="gtsBack">← Back to GameTraq</button>' +
      '</div>';
    function close() { g.remove(); document.documentElement.classList.remove('gts-locked'); }
    function back() { if (onPage) location.href = '/gametraq/'; else close(); }
    function refuse() {
      g.classList.add('g-denied');
      g.querySelector('#gtsGateTitle').textContent = 'Sorry — Easyday is 21+';
      g.querySelector('.g-sub').textContent = 'You can keep playing every GameTraq game. The Easyday pages are only for adults 21 and older.';
      g.querySelector('#gtsMsg').textContent = '';
    }
    if (!document.body) { document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(g); g.querySelector('#gtsM').focus(); }); }
    else document.body.appendChild(g);
    document.documentElement.classList.add('gts-locked');
    if (!onPage) g.addEventListener('click', function (e) { if (e.target === g) close(); });
    g.querySelector('#gtsBack').addEventListener('click', back);
    g.querySelector('#gtsNo').addEventListener('click', refuse);
    g.querySelector('#gtsYes').addEventListener('click', function () {
      var m = +g.querySelector('#gtsM').value, d = +g.querySelector('#gtsD').value, y = +g.querySelector('#gtsY').value;
      var msg = g.querySelector('#gtsMsg');
      if (!m || !d || !y) { msg.textContent = 'Please pick your full birth date.'; return; }
      var born = new Date(y, m - 1, d);
      if (born.getMonth() !== m - 1) { msg.textContent = 'That date doesn’t exist — please check it.'; return; }
      var now = new Date(), age = now.getFullYear() - y;
      if (now.getMonth() < m - 1 || (now.getMonth() === m - 1 && now.getDate() < d)) age--;
      if (age < 21) { refuse(); return; }
      try { localStorage.setItem(OK_KEY, String(Date.now())); } catch (e) { }
      close();
      if (!onPage) go(url);
    });
    g.querySelector('#gtsM').focus();
  }
  // Any Easyday link anywhere on the page goes through the check first.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || !isEasyday(a.getAttribute('href'))) return;
    e.preventDefault(); e.stopPropagation();
    if (passed()) go(a.href); else gate(a.href);
  }, true);

  window.GTS = {
    SPONSORS: SPONSORS, PRESENTING: PRESENTING,
    barHTML: barHTML, rotate: rotate, mountBar: mountBar, badgeHTML: badgeHTML,
    logos: logos, drawLogo: drawLogo, logoChip: logoChip, autoChip: autoChip,
    ageOk: function () { return !!passed(); }, checkAge: gate,
    requireAge: function () { if (!passed()) gate(location.href, true); }
  };
  addCSS();
  logos(); // start loading the logos before play begins
})();
