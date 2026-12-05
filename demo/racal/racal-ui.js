/*
 * RaCaL — shared page pieces for both screens (visitor + Jamal).
 * Faces, the slim Support strip, and the DEMO-ONLY view switcher.
 * Each screen calls RaCaLUI.init({ view: "visitor" | "host" }).
 */
(function () {
  "use strict";
  var P = RaCaL.profile;
  var $ = function (id) { return document.getElementById(id); };

  // Real pictures only. Try photo.png / .jpg / .webp; if none is in the
  // folder yet, show a plain letter badge. Never a stand-in face.
  // Each picture is looked up once per page; every face slot then reuses the answer.
  var found = {}, waiting = {};
  function lookup(who, done) {
    if (who in found) return done(found[who]);
    if (waiting[who]) return waiting[who].push(done);
    waiting[who] = [done];
    var exts = ["png", "jpg", "webp"], i = 0, img = new Image();
    function finish(src) { found[who] = src; waiting[who].forEach(function (f) { f(src); }); }
    img.onload = function () { finish(img.src); };
    img.onerror = function () { if (++i < exts.length) img.src = P.support[who].photo + "." + exts[i]; else finish(null); };
    img.src = P.support[who].photo + "." + exts[0];
  }
  function face(el, who, cls) {
    var s = P.support[who];
    el.className = cls + " face-" + who;
    el.textContent = s.letter;
    lookup(who, function (src) {
      if (!src) return;
      var img = new Image();
      img.alt = s.name;
      img.src = src;
      el.textContent = "";
      el.appendChild(img);
    });
  }

  // Jamal's real photo, or his initials until jamal.jpg is in the folder.
  function avatar(el) {
    el.textContent = P.owner.name.split(" ").map(function (w) { return w[0]; }).join("");
    if (!P.owner.photo) return;
    var img = new Image();
    img.alt = P.owner.name;
    img.onload = function () { el.textContent = ""; el.appendChild(img); };
    img.src = P.owner.photo;
  }

  // What each face says, per screen (Omar, 2026-12-05 14:30 ET).
  var COPY = {
    visitor: {
      ra: { msg: "Hi, I'm RaSupport. Questions or trouble booking? Tap a day, pick a time, and tell " + P.owner.firstName + " what it's about. Stuck anywhere, ask me." },
      mo: {
        msg: "Hey, I'm MoSales. Want an account like this?",
        steps: ["Sign in with Gmail", "Connect your calendar", "Done — your own booking page"],
        cta: "Get your own RaCaL",
        ctaNote: "Demo: sign-up isn't open yet."
      }
    },
    host: {
      ra: { msg: "Hi " + P.owner.firstName + ", I'm RaSupport. Having trouble with requests, your hours or your calendar? Tell me and I'll help." },
      mo: { msg: "Hi " + P.owner.firstName + ", I'm MoSales. How can I help you with any special features or upgrades you would like?" }
    }
  };

  function strip(view) {
    var support = $("support");
    $("supportToggle").addEventListener("click", function () {
      var open = support.dataset.open !== "true";
      support.dataset.open = String(open);
      this.setAttribute("aria-expanded", String(open));
      if (!open) $("pop").classList.add("hidden");
    });
    document.querySelectorAll("[data-agent]").forEach(function (b) {
      face(b.querySelector(".face-ic"), b.dataset.agent, "face-ic");
      b.addEventListener("click", function () {
        var who = b.dataset.agent, c = COPY[view][who];
        face($("popFace"), who, "pop-face");
        $("popName").textContent = P.support[who].name;
        var html = "";
        if (c.steps) html += '<ol class="pop-steps">' + c.steps.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ol>";
        if (c.cta) html += '<button class="pop-cta" type="button" id="popCta">' + c.cta + "</button>";
        $("popMsg").innerHTML = "";
        $("popMsg").appendChild(document.createTextNode(c.msg));
        $("popMsg").insertAdjacentHTML("beforeend", html);
        if (c.cta) $("popCta").addEventListener("click", function () {
          this.outerHTML = '<p class="sub" style="margin-top:8px">' + c.ctaNote + "</p>";
        });
        $("pop").classList.remove("hidden");
      });
    });
    $("popClose").addEventListener("click", function () { $("pop").classList.add("hidden"); });
  }

  // DEMO TOOL ONLY — lets Omar flip between the two screens. Not part of
  // either real screen; a real visitor link and Jamal's real login won't have it.
  function switcher(view) {
    var pending = RaCaL.api.listRequests().filter(function (r) { return r.status === "pending"; }).length;
    var nav = document.querySelector(".demo-switch") || document.body.appendChild(document.createElement("nav"));
    nav.className = "demo-switch";
    nav.setAttribute("aria-label", "Demo tool: switch view");
    nav.innerHTML = '<span class="tag">DEMO</span>' +
      '<a href="./"' + (view === "visitor" ? ' aria-current="page"' : "") + ">See it as a visitor</a>" +
      '<a href="host.html"' + (view === "host" ? ' aria-current="page"' : "") + ">See it as " + P.owner.firstName +
      (pending ? ' <span class="badge">' + pending + "</span>" : "") + "</a>";
  }

  window.RaCaLUI = {
    init: function (opts) {
      $("demoLabel").textContent = P.demoLabel;
      strip(opts.view);
      switcher(opts.view);
      this.refresh = function () { switcher(opts.view); };
    },
    avatar: avatar,
    esc: function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  };
})();
