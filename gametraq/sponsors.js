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
    '.gts-bug{position:absolute;z-index:31;right:52px;top:calc(var(--fest-h,54px) + 8px);width:34px;height:34px;border-radius:50%;opacity:.92;box-shadow:0 4px 12px rgba(0,0,0,.45)}' +
    '.gts-bug img{width:100%;height:100%;display:block}';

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
    ageOk: function () { return !!passed(); }, checkAge: gate,
    requireAge: function () { if (!passed()) gate(location.href, true); }
  };
  addCSS();
})();
