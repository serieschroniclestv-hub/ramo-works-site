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
    var FIRST = !!window.GT_PLAYABLE_FIRST; /* issue #13: playable first, no join dead ends */
    if (!top || (!actions && !FIRST)) return false;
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
    var jh = actions && actions.querySelector(".gd-join h3");
    if (jh) jh.innerHTML = 'Got a code? <span>Jump in.</span>';
    var jf = actions && actions.querySelector(".gd-join");
    if (jf && !jf.querySelector(".gh-jsub")){ var js = document.createElement("p"); js.className = "gh-jsub"; js.textContent = "The host shows the code in the room."; jh.parentNode.insertBefore(js, jh.nextSibling); }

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
    live.innerHTML = '<div class="gh-head"><h3>Happening around DC</h3>' +
      (liveN ? '<span class="gh-livepill"><i></i>' + liveN + " live</span>" : "") +
      '<button type="button" class="gh-more" data-go="map">Map →</button></div>' +
      '<div class="gh-strip" role="list"></div>';
    var strip = live.querySelector(".gh-strip");
    items.forEach(function(r){
      var isLive = r.g.status === "live";
      var code = !FIRST && r.g.code && /^[A-Z0-9-]{3,10}$/.test(r.g.code) ? r.g.code : "";
      var c = document.createElement("div");
      c.className = "gh-ev" + (isLive ? " is-live" : ""); c.setAttribute("role", "listitem");
      var prize = r.g.prize && r.g.prize !== "—" ? r.g.prize : "";
      c.innerHTML = '<span class="gh-when">' + (isLive ? "<i></i>Live now · " : "") + esc(r.g.time || "Tonight") + "</span>" +
        "<b>" + esc(r.g.name) + "</b>" +
        '<span class="gh-where"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>' + esc(r.pl.name) + "</span>" +
        (prize ? '<span class="gh-prize"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h3v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 14.9V18h3v3H8v-3h3v-3.1A5 5 0 0 1 8.3 12H8a4 4 0 0 1-4-4V5h3V3zm10 4v3a2 2 0 0 0 1-1.7V7h-1zM6 7v1.3A2 2 0 0 0 7 10V7H6z"/></svg>' + esc(prize) + "</span>" : "") +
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
    play.innerHTML = '<div class="gh-head"><h3>Play a game</h3><span class="gh-note">Solo games need no code</span></div><div class="gh-strip" role="list"></div>';
    var pstrip = play.querySelector(".gh-strip");
    function tile(img, title, sub, tag, btnText, act, hot){
      var t = document.createElement("div");
      t.className = "gh-game"; t.setAttribute("role", "listitem");
      t.innerHTML = '<span class="gh-art"><img src="' + esc(img) + '" alt="" loading="lazy" />' +
        '<span class="gh-tag' + (hot ? " hot" : "") + '">' + (hot ? "<i></i>" : "") + esc(tag) + "</span></span>" +
        '<span class="gh-gtxt"><b>' + esc(title) + "</b><small>" + esc(sub) + "</small></span>" +
        '<button type="button" class="gh-btn' + (hot ? "" : " navy") + '">' + esc(btnText) + "</button>";
      t.querySelector(".gh-btn").addEventListener("click", act);
      pstrip.appendChild(t);
    }
    /* One list for both DC Stories and the standalone pages. Each button
       hands off to the page's own button for that game when it has one. */
    function pageBtn(test){
      var hit = null;
      wrap.querySelectorAll("#gd-grid .gc-btn").forEach(function(b){ if (!hit && test(b.getAttribute("href") || "", b)) hit = b; });
      return hit;
    }
    function via(btn, fallbackHref){
      return function(){ if (btn) btn.click(); else if (fallbackHref) location.href = fallbackHref; };
    }
    function joinFocus(){ land(joinForm || codeIn); setTimeout(function(){ if (codeIn) codeIn.focus({preventScroll:true}); }, 450); }
    var T = "/gametraq/tiles/";
    var P = location.pathname.indexOf("/demo/gametraq") === 0 ? "/demo/gametraq/play/" : "/gametraq/play/";
    var triviaBtn = pageBtn(function(h){ return /bar-trivia|#trivia$/.test(h); });
    var cabBtn = pageBtn(function(h, b){ return /cabinet/i.test(b.textContent); });
    var duelBtn = pageBtn(function(h){ return h === "#gd-duels"; });
    tile(T + "dc-trivia.jpg", "DC Trivia", "Solo · 2 min · points", "Play now", "▶ Play", via(triviaBtn, P + "bar-trivia.html"), true);
    tile(T + "pool.jpg", "Pool", "Eight-ball · solo", "Play now", "▶ Play", via(null, P + "corner-pocket.html"), true);
    tile(T + "checkers.jpg", "Checkers", "Classic · vs computer", "Play now", "▶ Play", via(null, P + "checkers.html"), true);
    tile(T + "snake.jpg", "The Cabinet", "Snake, Breakout & more", "Play now", "▶ Open", via(cabBtn, P), true);
    tile(T + "bar-trivia.jpg", "Trivia Night", "Teams · at venues", "In the room", "Join with code", joinFocus, false);
    tile(T + "poker.jpg", "Poker Night", "Tables · at venues", "In the room", "Join with code", joinFocus, false);
    tile(T + "tic-tac-toe.jpg", "Head-to-head", "Challenge a friend", "1-on-1", "Pick a duel", via(duelBtn, null) , false);

    if (FIRST) play = null; /* the full game list below is the one place games live */

    /* same HR Music & Film mark in the top bar everywhere */
    var logo = top.querySelector(".gd-logo");
    if (logo && !logo.classList.contains("gd-logo-hr")){
      logo.classList.add("gd-logo-hr");
      logo.innerHTML = '<img src="/gametraq/assets/hrmf-logo.svg" alt="" />';
    }

    /* desktop: arrows to page through the strips */
    [live, play].filter(Boolean).forEach(function(sec){
      var st = sec.querySelector(".gh-strip"), head = sec.querySelector(".gh-head");
      var nav = document.createElement("span"); nav.className = "gh-arrows";
      nav.innerHTML = '<button type="button" aria-label="Scroll back">‹</button><button type="button" aria-label="Scroll forward">›</button>';
      var bs = nav.querySelectorAll("button");
      bs[0].addEventListener("click", function(){ st.scrollBy({left:-st.clientWidth * .8, behavior:"smooth"}); });
      bs[1].addEventListener("click", function(){ st.scrollBy({left: st.clientWidth * .8, behavior:"smooth"}); });
      head.appendChild(nav);
    });

    /* 5. order: top, join, live, play, map, duels, points, info */
    var hostForm = document.getElementById("gd-hostform");
    var anchor = (hostForm && hostForm.parentNode === wrap) ? hostForm : (actions || top);
    if (FIRST){
      /* playable games first: the game list and Coming Soon sit right under the top bar */
      var games = document.getElementById("games"), soon = document.getElementById("gt-soon");
      var after = top.nextElementSibling && top.nextElementSibling.classList.contains("gd-slot") ? top.nextElementSibling : top;
      /* keep the catalog's own layout rules (they hang off .gt-page) after the move */
      var box = document.createElement("div");
      box.className = "gt-page gt-moved"; box.style.cssText = "padding:0;max-width:none;margin:0";
      if (games) box.appendChild(games);
      if (soon && !(games && games.contains(soon))) box.appendChild(soon);
      wrap.insertBefore(box, after.nextSibling); after = box;
      anchor = after;
    }
    wrap.insertBefore(live, anchor.nextSibling);
    if (play) wrap.insertBefore(play, live.nextSibling);
    if (map){
      var mh = map.querySelector(".gtmap-head h3"); if (mh) mh.textContent = "Find a game near you";
      wrap.insertBefore(map, (play || live).nextSibling);
    }
    var duels = document.getElementById("gd-duels");
    if (duels && map) wrap.insertBefore(duels, map.nextSibling);
    if (pts) wrap.insertBefore(pts, (duels || map || play).nextSibling);
    return true;
  }

  var tries = 0;
  (function go(){ if (!build() && ++tries < 40) setTimeout(go, 250); })();
})();
