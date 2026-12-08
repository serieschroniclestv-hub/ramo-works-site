/* GameTraq demo — one connected home (issue #13, Omar 2026-12-05). Demo only.
   1. Games first: the "Play a game" strip sits right under Join, before any events.
   2. Events become ONE bar ("Events around DC"), collapsed by default. Tap to open, tap to close.
      Inside: the Happening-around-DC strip, Tonight in the room, and the GameTraq Map.
   3. Back from a game lands on the exact spot you left in the list (the game's Back sets gt_back).
   Runs after the shared home.js (live /gametraq/dash/home.js is untouched). */
(function () {
  "use strict";
  var SS = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }, del: function (k) { try { sessionStorage.removeItem(k); } catch (e) {} } };
  var css = document.createElement("style");
  css.textContent =
    ".gt-ev{margin:14px 0 6px;border:1px solid rgba(255,255,255,.14);border-radius:16px;background:rgba(255,255,255,.04);overflow:hidden}" +
    ".gt-ev-bar{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;padding:12px 16px;background:none;border:0;color:inherit;font:800 18px/1.2 Archivo,Inter,system-ui,sans-serif;text-align:left;cursor:pointer}" +
    ".gt-ev-bar small{font:600 13px Inter,system-ui,sans-serif;opacity:.7;display:block;margin-top:2px}" +
    ".gt-ev-bar .gt-ev-live{font:800 12px Inter,system-ui,sans-serif;background:#d21f3c;color:#fff;border-radius:999px;padding:3px 9px;white-space:nowrap}" +
    ".gt-ev-bar .gt-ev-chev{margin-left:auto;font-size:20px;transition:transform .2s}" +
    ".gt-ev-bar[aria-expanded=true] .gt-ev-chev{transform:rotate(180deg)}" +
    ".gt-ev-body{padding:0 12px 12px}.gt-ev-body[hidden]{display:none}" +
    ".gt-rec{margin:14px 0 4px}.gt-rec h3{font:800 18px Archivo,Inter,system-ui,sans-serif;margin:0 0 8px}" +
    ".gt-rec-row{display:flex;gap:10px;overflow-x:auto;padding-bottom:6px}" +
    ".gt-rec-row a{flex:0 0 auto;display:flex;flex-direction:column;gap:2px;min-width:132px;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);color:inherit;text-decoration:none;font:800 15px Inter,system-ui,sans-serif}" +
    ".gt-rec-row a small{font:800 11px Inter,system-ui,sans-serif;letter-spacing:.06em;color:#26c25a}";
  document.head.appendChild(css);

  function build() {
    var live = document.querySelector(".gh-live"), play = document.querySelector(".gh-play");
    if (!live || !play || document.querySelector(".gt-ev")) return !!document.querySelector(".gt-ev");
    var parts = [live, document.querySelector(".gd-tonight"), document.getElementById("gtmap")].filter(Boolean);
    var liveN = (live.querySelector(".gh-livepill") || {}).textContent || "";
    var box = document.createElement("section"); box.className = "gt-ev"; box.setAttribute("aria-label", "Events around DC");
    box.innerHTML = '<button type="button" class="gt-ev-bar" data-rwa="Events around DC (bar)" aria-expanded="false" aria-controls="gt-ev-body"><span>Events around DC<small>Tonight\'s rooms, live games and the map</small></span>' +
      (liveN ? '<span class="gt-ev-live">' + liveN.trim() + "</span>" : "") + '<span class="gt-ev-chev" aria-hidden="true">⌄</span></button><div class="gt-ev-body" id="gt-ev-body" hidden></div>';
    var body = box.querySelector(".gt-ev-body"), bar = box.querySelector(".gt-ev-bar");
    play.parentNode.insertBefore(play, live);          // games first
    play.parentNode.insertBefore(box, play.nextSibling); // then the one Events bar
    recent(play);
    parts.forEach(function (p) { body.appendChild(p); });
    function set(open) { bar.setAttribute("aria-expanded", String(open)); body.hidden = !open; SS.set("gt_events_open", open ? "1" : "0"); }
    bar.addEventListener("click", function () { set(body.hidden); });
    set(SS.get("gt_events_open") === "1");
    // Anything that points into the events (Map → links, #gtmap anchors) opens the bar first.
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"],[data-go="map"]');
      if (!a) return; var id = a.getAttribute("href") ? a.getAttribute("href").slice(1) : "gtmap";
      var t = id && document.getElementById(id); if (t && body.contains(t) && body.hidden) set(true);
    }, true);
    window.GTEvents = { open: function () { set(true); }, close: function () { set(false); } };
    return true;
  }

  // Jump back in: the games you played last on this phone, with RESUME where a game was saved mid-play
  // (this used to live on the separate Pick a game page).
  function recent(before) {
    var p = null; try { p = JSON.parse(localStorage.getItem("gt_profile") || "null"); } catch (e) {}
    var ids = (p && p.recent || []).filter(function (id) { return /^[a-z0-9-]+$/.test(id); }).slice(0, 8);
    if (!ids.length) return;
    var sec = document.createElement("div"); sec.className = "gt-rec";
    sec.innerHTML = '<h3>Jump back in</h3><div class="gt-rec-row" id="recent" role="list"></div>';
    var row = sec.querySelector(".gt-rec-row");
    ids.forEach(function (id) {
      var save = null; try { save = JSON.parse(localStorage.getItem("gt_save_" + id) || "null"); } catch (e) {}
      var a = document.createElement("a"); a.setAttribute("role", "listitem");
      var resume = save && save.state; a.href = "play/" + id + ".html" + (resume ? "?resume=1" : "");
      var name = id.replace(/-/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
      a.innerHTML = "<small>" + (resume ? "▶ RESUME · " + Number(save.score || 0).toLocaleString() : "PLAY AGAIN") + "</small>" + name;
      row.appendChild(a);
    });
    before.parentNode.insertBefore(sec, before);
  }

  // Remember where you were in the list; restore it when a game's Back brings you home.
  window.addEventListener("pagehide", function () { SS.set("gt_home_y", String(Math.round(window.scrollY))); });
  var back = SS.get("gt_back") === "1", y = +SS.get("gt_home_y") || 0;
  if (back) { SS.del("gt_back"); if ("scrollRestoration" in history) history.scrollRestoration = "manual"; }
  var moved = false; ["touchstart", "wheel", "keydown"].forEach(function (t) { window.addEventListener(t, function () { moved = true; }, { once: true, passive: true }); });
  function restore() { if (back && y && !moved) window.scrollTo(0, y); }

  var tries = 0;
  (function wait() {
    if (build() || ++tries > 60) { restore(); [150, 500, 1200].forEach(function (ms) { setTimeout(restore, ms); }); return; }
    setTimeout(wait, 100);
  })();
})();
