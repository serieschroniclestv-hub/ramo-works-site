/* GameTraq home — one-screen layout (Omar, 2026-12-03).
   Shared by DC Stories (GameTraq tab) and the standalone GameTraq pages.
   Opens on everything at a glance, in this order:
     1. slim top bar   — logo, GameTraq, your points, Sign in
     2. Join a game     — code + name, one tap (host link under it)
     3. Live now in DC  — swipe strip: what's on right now / tonight
     4. Play now        — swipe strip of the games
     5. the map, 1-on-1, your points, how it works (unchanged, further down)
   Nothing is rebuilt: every button here hands off to the page's own button,
   form, map pin or link, so all the existing behaviour keeps working. The
   older blocks this replaces (Jump back in, Tonight list, the big game grid)
   are only hidden, never removed. */
(function(){
  "use strict";
  function esc(s){ return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;"); }
  function land(el){ if (el) el.scrollIntoView({behavior:"smooth", block:"start"}); }

  function build(){
    var root = document.getElementById("gtdash") || document.querySelector("#panel-games #games");
    if (!root || root.classList.contains("gt-home")) return !!root;
    var wrap = root.querySelector(".wrap");
    var top = wrap && wrap.querySelector(".gd-top");
    var actions = wrap && wrap.querySelector(".gd-actions");
    if (!top || !actions) return false;
    var rooms = window.__gtRooms || window.__placesList;
    if (!rooms) return false;
    root.classList.add("gt-home");

    /* 1. points pill in the top bar */
    var pts = wrap.querySelector(".gd-points");
    var pill = document.createElement("button");
    pill.type = "button"; pill.className = "gh-pts";
    pill.innerHTML = '<span aria-hidden="true">★</span> <b>0</b> pts';
    var prof = top.querySelector(".gd-profile");
    (prof || top).insertBefore(pill, prof ? prof.firstChild : null);
    function syncPts(){
      var b = pts && pts.querySelector(".gp-num b");
      var m = b ? (b.textContent.match(/-?\d[\d,]*/) || ["0"])[0] : "0";
      pill.querySelector("b").textContent = m;
      pill.setAttribute("aria-label", "Your points: " + m + " — see points and the leaderboard");
    }
    syncPts(); setInterval(syncPts, 1500);
    pill.addEventListener("click", function(){ land(pts); });

    /* 2. join card wording */
    var jh = actions.querySelector(".gd-join h3");
    if (jh) jh.textContent = "Got a code? Jump in.";

    /* 3. Live now strip */
    var codeIn = document.getElementById("gd-code"), nameIn = document.getElementById("gd-join-name");
    var joinForm = document.getElementById("gd-join");
    var map = document.getElementById("gtmap");
    var items = [];
    rooms.forEach(function(pl){ (pl.games || []).forEach(function(g){ items.push({pl:pl, g:g}); }); });
    items.sort(function(a, b){ return (a.g.status === "live" ? 0 : 1) - (b.g.status === "live" ? 0 : 1); });
    items = items.slice(0, 8);
    var liveN = items.filter(function(r){ return r.g.status === "live"; }).length;

    var live = document.createElement("div");
    live.className = "gh-sec gh-live";
    live.innerHTML = '<div class="gh-head"><h3>Live now around DC</h3>' +
      (liveN ? '<span class="gh-livepill"><i></i>' + liveN + " live</span>" : "") +
      '<button type="button" class="gh-more" data-go="map">Map →</button></div>' +
      '<div class="gh-strip" role="list"></div>';
    var strip = live.querySelector(".gh-strip");
    items.forEach(function(r){
      var isLive = r.g.status === "live";
      var code = r.g.code && /^[A-Z0-9-]{3,10}$/.test(r.g.code) ? r.g.code : "";
      var c = document.createElement("div");
      c.className = "gh-ev" + (isLive ? " is-live" : ""); c.setAttribute("role", "listitem");
      var prize = r.g.prize && r.g.prize !== "—" ? r.g.prize : "";
      c.innerHTML = '<span class="gh-when">' + (isLive ? "<i></i>Live now · " : "") + esc(r.g.time || "Tonight") + "</span>" +
        "<b>" + esc(r.g.name) + "</b>" +
        '<span class="gh-where">' + esc(r.pl.name) + "</span>" +
        (prize ? '<span class="gh-prize">🏆 ' + esc(prize) + "</span>" : "") +
        '<button type="button" class="gh-btn' + (code ? "" : " ghost") + '">' + (code ? "Join · " + esc(code) : "See it on the map") + "</button>";
      c.querySelector(".gh-btn").addEventListener("click", function(){
        if (code && codeIn){
          codeIn.value = code; land(joinForm || codeIn);
          setTimeout(function(){ if (nameIn) nameIn.focus({preventScroll:true}); }, 450);
        } else {
          var pin = map && map.querySelector('.gtmap-pin[data-room="' + r.pl.id + '"]');
          if (pin){ if (pin.hidden){ var all = map.querySelector('[data-gtmap="all"]'); if (all) all.click(); } pin.click(); }
          land(map);
        }
      });
      strip.appendChild(c);
    });
    live.querySelector('[data-go="map"]').addEventListener("click", function(){ land(map); });

    /* 4. Play now strip — built from the page's own game cards + playable duels */
    var play = document.createElement("div");
    play.className = "gh-sec gh-play";
    play.innerHTML = '<div class="gh-head"><h3>Play now</h3><span class="gh-note">No code needed for solo games</span></div><div class="gh-strip" role="list"></div>';
    var pstrip = play.querySelector(".gh-strip");
    function tile(img, title, tag, btnText, orig, hot){
      var t = document.createElement("div");
      t.className = "gh-game"; t.setAttribute("role", "listitem");
      t.innerHTML = '<span class="gh-art">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" />' : "") +
        (tag ? '<span class="gh-tag' + (hot ? " hot" : "") + '">' + esc(tag) + "</span>" : "") + "</span>" +
        "<b>" + esc(title) + "</b>" +
        '<button type="button" class="gh-btn' + (hot ? "" : " navy") + '">' + esc(btnText) + "</button>";
      t.querySelector(".gh-btn").addEventListener("click", function(){ orig.click(); });
      pstrip.appendChild(t);
    }
    var duelArt = "";
    wrap.querySelectorAll("#gd-grid .gd-card").forEach(function(card){
      var img = card.querySelector(".gc-art img"), h = card.querySelector("h3"), btn = card.querySelector(".gc-btn"), tag = card.querySelector(".gc-tag");
      if (!h || !btn) return;
      var hot = !!(tag && !tag.classList.contains("soon") && !tag.classList.contains("duel"));
      var label = btn.textContent.replace(/[▶↓]/g, "").trim();
      if (/^Play /.test(label)) label = "▶ Play";
      if (/duel/i.test(label)) { label = "Pick a duel"; duelArt = img ? img.getAttribute("src") : ""; }
      if (/cabinet/i.test(label)) label = "▶ Open";
      if (/join with a code/i.test(label)) label = "Join with code";
      tile(img ? img.getAttribute("src") : "", h.textContent, tag ? tag.textContent.trim() : "", label, btn, hot);
    });
    wrap.querySelectorAll("#gd-duels .gd-duel").forEach(function(d){
      var go = d.querySelector(".du-go.play"); if (!go) return;
      var name = d.querySelector("b"); if (!name) return;
      tile(duelArt, name.textContent.replace(/ — .*/, ""), "Play right now", "▶ Play", d, true);
    });

    /* 5. order: top, join, live, play, map, duels, points, info */
    var hostForm = document.getElementById("gd-hostform");
    var anchor = (hostForm && hostForm.parentNode === wrap) ? hostForm : actions;
    wrap.insertBefore(live, anchor.nextSibling);
    wrap.insertBefore(play, live.nextSibling);
    if (map){
      var mh = map.querySelector(".gtmap-head h3"); if (mh) mh.textContent = "The map — every room tonight";
      wrap.insertBefore(map, play.nextSibling);
    }
    var duels = document.getElementById("gd-duels");
    if (duels && map) wrap.insertBefore(duels, map.nextSibling);
    if (pts) wrap.insertBefore(pts, (duels || map || play).nextSibling);
    return true;
  }

  var tries = 0;
  (function go(){ if (!build() && ++tries < 40) setTimeout(go, 250); })();
})();
