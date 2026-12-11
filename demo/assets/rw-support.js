/*
 * Ramo Works shared Support strip: Ray Support + Mo Sales.
 * One file, used on every page. Slim, collapsed by default.
 * Ray's circle is Ray's real Muse avatar (embedded below). Mo's circle is an
 * initial until Omar's real photo lands — never a generated stand-in face.
 * A face pops up only when its button is tapped.
 *
 * Use:
 *   <script src="/demo/assets/rw-support.js" data-product="ramoworks" defer></script>
 * Optional: put <div id="rw-support"></div> where the strip should go.
 * Without it, the strip goes at the very top of <body>.
 *
 * Product-aware: each product key below has its own greeting and quick answers.
 * Add a product by adding a key. Nothing here sends data anywhere.
 *
 * Real actions (2026-12-09, Omar): every card carries tappable actions that go
 * somewhere real — Ray Support reaches Omar on WhatsApp or the Ramo Works
 * home page; Mo Sales reaches Omar's booking page. A "Built by Ramo Works"
 * line sits at the bottom of each card so a forwarded demo traces back.
 */
(function () {
  var me = document.currentScript;
  var base = (me && me.src) ? me.src.replace(/[^\/]*$/, "") : "/demo/assets/";
  var key = (me && me.getAttribute("data-product")) || "ramoworks";

  var BOOK = "/demo/racal-ramoworks/";
  var BOOK_ABS = "https://ramoworks.com/demo/racal-ramoworks/";
  var HOME_ABS = "https://ramoworks.com/";
  var WHATSAPP = "https://wa.me/19133431249";

  /* Real destinations for the expanded cards. Same on every product. */
  var ACTS = {
    ray: [
      ["Text Omar on WhatsApp", WHATSAPP],
      ["Ramo Works home", HOME_ABS]
    ],
    mo: [
      ["Want a demo?", BOOK_ABS],
      ["Want a website like this?", BOOK_ABS],
      ["Ramo Works — ramoworks.com", HOME_ABS]
    ]
  };
  var BRAND = '<div class="rws-brand">Built by <a href="' + HOME_ABS + '">Ramo Works</a> · <a href="' + HOME_ABS + '">ramoworks.com</a></div>';

  var PRODUCTS = {
    ramoworks: {
      ray: {
        hello: "Hi, I'm Ray. Stuck on something on ramoworks.com, or on one of our products? Tap a question.",
        asks: [
          ["Where do I sign in?", "Tap <b>Sign in</b> at the top of the page. Hosts and owners sign in with Google, one tap, no new password. It takes you to your back end."],
          ["A demo link won't open", "Every demo lives under ramoworks.com. Try <a href=\"/demos/\">the demos page</a>. If a link still fails, <a href=\"" + BOOK + "\">book a quick call</a> and tell us which one."],
          ["How do I book a call?", "Use <a href=\"" + BOOK + "\">Book a call with Omar</a>. Pick a time, say what it's about, and Omar approves it."]
        ]
      },
      mo: {
        hello: "Hi, I'm Mo. Want one of these for your business? Here's what we build.",
        asks: [
          ["RaCaL: booking that asks first", "Your own booking link, no Calendly. Visitors request a time and say why; you approve with one tap. <a href=\"/demo/racal-product/\">See RaCaL</a>."],
          ["GameTraq: games for your venue", "Free browser games with your sponsors and music built in. <a href=\"/gametraq/\">Play GameTraq</a>."],
          ["DeckTraq: present with your voice", "One link holds the whole deck; your phone is the mic and the screen follows you. <a href=\"/demo/decktraq/\">Try DeckTraq</a>."],
          ["A website or customer portal", "One flow from idea to live site, plus a portal where your customers sign in. <a href=\"/demos/\">See the demos</a> or <a href=\"" + BOOK + "\">book a call</a>."]
        ]
      }
    }
  };
  var P = PRODUCTS[key] || PRODUCTS.ramoworks;

  var css = "" +
    ".rws{position:relative;z-index:30;background:#111110;color:#f5f2ed;font-family:inherit}" +
    ".rws-in{max-width:1120px;margin:0 auto;padding:0 16px;height:44px;display:flex;align-items:center;gap:8px}" +
    ".rws-lbl{font-size:11.5px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#a8a099;margin-right:4px}" +
    ".rws-btn{display:inline-flex;align-items:center;gap:7px;background:transparent;border:0;color:inherit;font:inherit;font-size:13.5px;font-weight:700;padding:4px 10px 4px 4px;border-radius:999px;cursor:pointer;min-height:36px}" +
    ".rws-btn:hover,.rws-btn[aria-expanded=true]{background:#2e2a26}" +
    ".rws-btn img{width:28px;height:28px;border-radius:50%;display:block;object-fit:cover}" +
    ".rws-initial{width:28px;height:28px;border-radius:50%;background:#182238;color:#f2c14e;display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;flex:none}" +
    ".rws-pop{display:none;position:absolute;left:0;right:0;top:44px;padding:8px 12px 0}" +
    ".rws-pop.show{display:block}" +
    ".rws-card{max-width:520px;margin:0 auto 0 max(0px,calc((100% - 1120px)/2 + 4px));background:#fff;color:#141311;border:1px solid #e6e0d6;border-radius:18px;box-shadow:0 18px 44px rgba(0,0,0,.28);padding:16px}" +
    "@media (prefers-color-scheme: dark){.rws-card{background:#1a1816;color:#f5f2ed;border-color:#2e2a26}}" +
    ".rws-top{display:flex;gap:12px;align-items:flex-start}" +
    ".rws-top img{width:64px;height:64px;border-radius:50%;flex:none;object-fit:cover}" +
    ".rws-top .rws-initial{width:64px;height:64px;font-size:26px}" +
    ".rws-top h3{margin:2px 0 4px;font-size:18px;line-height:1.1;font-family:inherit;letter-spacing:0}" +
    ".rws-top p{margin:0;font-size:15px;line-height:1.45;opacity:.85}" +
    ".rws-x{margin-left:auto;flex:none;background:none;border:0;color:inherit;font-size:22px;line-height:1;cursor:pointer;width:40px;height:40px;opacity:.7}" +
    ".rws-asks{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}" +
    ".rws-asks button{background:transparent;border:1.5px solid #e94e1b;color:inherit;border-radius:999px;padding:8px 13px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;min-height:40px;text-align:left}" +
    ".rws-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}" +
    ".rws-acts a{display:inline-flex;align-items:center;background:#e94e1b;color:#fff;text-decoration:none;border-radius:999px;padding:9px 15px;font-size:14.5px;font-weight:700;min-height:42px}" +
    ".rws-acts a.alt{background:transparent;color:inherit;border:1.5px solid #e94e1b}" +
    ".rws-brand{margin-top:14px;padding-top:10px;border-top:1px solid rgba(128,120,110,.35);font-size:12.5px;letter-spacing:.04em;opacity:.75}" +
    ".rws-brand a{color:#e94e1b;font-weight:700;text-decoration:none}" +
    "@media (prefers-color-scheme: dark){.rws-brand a{color:#ff6b35}}" +
    ".rws-ans{display:none;margin-top:10px;font-size:15px;line-height:1.5;background:rgba(233,78,27,.08);border-radius:12px;padding:10px 12px}" +
    ".rws-ans a{color:#e94e1b;font-weight:700}" +
    "@media (prefers-color-scheme: dark){.rws-ans a{color:#ff6b35}}";

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function card(id, name, role, face, d) {
    var acts = (ACTS[id] || []).map(function (a, i) {
      return '<a href="' + a[1] + '"' + (i === 0 ? "" : ' class="alt"') + ">" + esc(a[0]) + "</a>";
    }).join("");
    return '<div class="rws-pop" id="rws-' + id + '" role="dialog" aria-label="' + esc(name + " " + role) + '"><div class="rws-card">' +
      '<div class="rws-top">' + face + '<div><h3>' + esc(name) + " · " + esc(role) + "</h3><p>" + esc(d.hello) + "</p></div>" +
      '<button class="rws-x" type="button" aria-label="Close">×</button></div>' +
      '<div class="rws-acts">' + acts + "</div>" +
      '<div class="rws-asks">' + d.asks.map(function (a, i) { return '<button type="button" data-i="' + i + '">' + esc(a[0]) + "</button>"; }).join("") + "</div>" +
      '<div class="rws-ans" aria-live="polite"></div>' + BRAND + "</div></div>";
  }

  function mount() {
    if (document.querySelector(".rws")) return;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var ray = "data:image/jpeg;base64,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";
    var rayFace = '<img src="' + ray + '" alt="Ray">';
    var moFace = '<span class="rws-initial" aria-hidden="true">M</span>';
    var el = document.createElement("div");
    el.className = "rws";
    el.innerHTML = '<div class="rws-in"><span class="rws-lbl">Support</span>' +
      '<button class="rws-btn" type="button" data-who="ray" aria-expanded="false" aria-controls="rws-ray"><img src="' + ray + '" alt="">Ray Support</button>' +
      '<button class="rws-btn" type="button" data-who="mo" aria-expanded="false" aria-controls="rws-mo"><span class="rws-initial" aria-hidden="true">M</span>Mo Sales</button></div>' +
      card("ray", "Ray", "Support", rayFace, P.ray) + card("mo", "Mo", "Sales", moFace, P.mo);

    var slot = document.getElementById("rw-support");
    if (slot) slot.appendChild(el); else document.body.insertBefore(el, document.body.firstChild);

    var data = { ray: P.ray, mo: P.mo };
    function closeAll() {
      el.querySelectorAll(".rws-pop").forEach(function (p) { p.classList.remove("show"); });
      el.querySelectorAll(".rws-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
    }
    el.querySelectorAll(".rws-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        var who = b.getAttribute("data-who"), pop = el.querySelector("#rws-" + who);
        var open = pop.classList.contains("show");
        closeAll();
        if (!open) { pop.classList.add("show"); b.setAttribute("aria-expanded", "true"); }
      });
    });
    ["ray", "mo"].forEach(function (who) {
      var pop = el.querySelector("#rws-" + who), ans = pop.querySelector(".rws-ans");
      pop.querySelector(".rws-x").addEventListener("click", closeAll);
      pop.querySelectorAll(".rws-asks button").forEach(function (q) {
        q.addEventListener("click", function () {
          ans.innerHTML = data[who].asks[+q.getAttribute("data-i")][1];
          ans.style.display = "block";
        });
      });
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(); });
    document.addEventListener("click", function (e) { if (!el.contains(e.target)) closeAll(); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
