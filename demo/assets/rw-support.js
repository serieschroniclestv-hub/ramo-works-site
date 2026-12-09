/*
 * Ramo Works shared Support strip: Ray Support + Mo Sales.
 * One file, used on every page. Slim, collapsed by default, one real face per role.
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
    ".rws-btn img{width:28px;height:28px;border-radius:50%;display:block}" +
    ".rws-pop{display:none;position:absolute;left:0;right:0;top:44px;padding:8px 12px 0}" +
    ".rws-pop.show{display:block}" +
    ".rws-card{max-width:520px;margin:0 auto 0 max(0px,calc((100% - 1120px)/2 + 4px));background:#fff;color:#141311;border:1px solid #e6e0d6;border-radius:18px;box-shadow:0 18px 44px rgba(0,0,0,.28);padding:16px}" +
    "@media (prefers-color-scheme: dark){.rws-card{background:#1a1816;color:#f5f2ed;border-color:#2e2a26}}" +
    ".rws-top{display:flex;gap:12px;align-items:flex-start}" +
    ".rws-top img{width:64px;height:64px;border-radius:50%;flex:none}" +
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

  function card(id, name, role, img, d) {
    var acts = (ACTS[id] || []).map(function (a, i) {
      return '<a href="' + a[1] + '"' + (i === 0 ? "" : ' class="alt"') + ">" + esc(a[0]) + "</a>";
    }).join("");
    return '<div class="rws-pop" id="rws-' + id + '" role="dialog" aria-label="' + esc(name + " " + role) + '"><div class="rws-card">' +
      '<div class="rws-top"><img src="' + img + '" alt="' + esc(name) + '"><div><h3>' + esc(name) + " · " + esc(role) + "</h3><p>" + esc(d.hello) + "</p></div>" +
      '<button class="rws-x" type="button" aria-label="Close">×</button></div>' +
      '<div class="rws-acts">' + acts + "</div>" +
      '<div class="rws-asks">' + d.asks.map(function (a, i) { return '<button type="button" data-i="' + i + '">' + esc(a[0]) + "</button>"; }).join("") + "</div>" +
      '<div class="rws-ans" aria-live="polite"></div>' + BRAND + "</div></div>";
  }

  function mount() {
    if (document.querySelector(".rws")) return;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var ray = base + "ray.webp", mo = base + "mo.webp";
    var el = document.createElement("div");
    el.className = "rws";
    el.innerHTML = '<div class="rws-in"><span class="rws-lbl">Support</span>' +
      '<button class="rws-btn" type="button" data-who="ray" aria-expanded="false" aria-controls="rws-ray"><img src="' + ray + '" alt="">Ray Support</button>' +
      '<button class="rws-btn" type="button" data-who="mo" aria-expanded="false" aria-controls="rws-mo"><img src="' + mo + '" alt="">Mo Sales</button></div>' +
      card("ray", "Ray", "Support", ray, P.ray) + card("mo", "Mo", "Sales", mo, P.mo);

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
