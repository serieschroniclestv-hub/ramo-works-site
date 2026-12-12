/* GameTraq dashboard — behaviour (Omar, 2026-12-03).
   The DC Stories GameTraq look, standalone. Everything here is wired to
   THIS page's own systems, so nothing is duplicated:
   - profile: the page's own Sign in / profile + settings panel (moved in);
   - points: the page's own points pill and missions panel (moved in);
   - join/host: same rooms + same saved hosted rooms (localStorage
     "gtHubRooms") as the hub bar this dashboard replaces;
   - Tonight + the GameTraq Map: the game rooms below (a snapshot of the
     same rooms DC Stories shows; standalone — no link to DC Stories). */
(function(){
  "use strict";
  var ROOMS = [{"id":"venue-u","name":"U Street Tavern","where":"U Street NW · Venue · Example venue — tonight's lineup below","x":45,"y":45,"mark":"V","games":[{"name":"Trivia Night","genre":"DC Trivia","time":"7:00 PM","prize":"$75 venue tab — 1st place team","spots":"31 in now · 17 spots left","status":"live","code":"USTR-2417","seats":"Up to 12 teams · 48 players"},{"name":"Sports Night Trivia","genre":"Sports","time":"Sunday 4:00 PM","prize":"$50 gift card — winning table","spots":"Sign-up opens Sunday at noon","status":"upcoming","code":"Shown in the room at check-in","seats":"Up to 40 players"},{"name":"Poker Tournament — Texas Hold'em","time":"9:30 PM","prize":"$100 gift card for the winner","spots":"19 signed up · 8 seats left","status":"upcoming","code":"Shown in the room at check-in","seats":"27 players · 3 tables of 9"},{"name":"Arcade Cabinet — Memory Match","time":"All night","prize":"High score wins a free appetizer","spots":"No sign-up needed","status":"upcoming","code":"—","seats":"Open play on the venue screen"}]},{"id":"venue-k","name":"Kennedy Street Social","where":"Kennedy Street NW · Venue · Example venue — tonight's lineup below","x":47,"y":13,"mark":"V","games":[{"name":"DC Trivia — Solo Timed Rounds","genre":"DC Trivia","time":"8:00 PM","prize":"$40 venue tab + a record from HR Records","spots":"18 in now · 12 spots left","status":"live","code":"KENN-1082","seats":"Up to 30 players"},{"name":"Movie Night — Classic Film Trivia & Screening","genre":"Movie History","time":"Thursday 8:00 PM","prize":"Winners pick next week's film + free popcorn for the table","spots":"14 signed up · 22 spots left","status":"upcoming","code":"Shown in the room at check-in","seats":"Up to 36 players"},{"name":"Listening Night","time":"6:30 PM","prize":"—","spots":"Walk in","status":"upcoming","code":"—","seats":"Open room"},{"name":"Memory Match Tournament — DC Edition","time":"9:00 PM","prize":"Winner picks the closing record","spots":"11 signed up · 5 spots left","status":"upcoming","code":"Shown in the room at check-in","seats":"16 players · bracket of 16"}]},{"id":"festival-grounds","name":"The Parks at Walter Reed — Festival Grounds","where":"The Parks at Walter Reed · Georgia Avenue NW · Home of the Home Rule Music Festival","x":38,"y":10,"mark":"F","games":[{"name":"Home Rule Music Festival — next edition","genre":"Festival","time":"Sat · June 19, 2027","prize":"Free — no ticket needed","spots":"Save the date","status":"upcoming","code":"—","seats":"Open grounds · all are welcome"}]},{"id":"natspark","name":"Nationals Park","where":"1500 South Capitol Street SE · Navy Yard","x":62,"y":82,"mark":"NP","games":[{"name":"Game Day Trivia","genre":"Sports","time":"Home stands · 6:00 PM","prize":"Team store gift card","spots":"Sign-up at the gate","status":"upcoming","code":"Shown at check-in","seats":"Up to 80 players"}]},{"id":"capone","name":"Capital One Arena","where":"601 F Street NW · Gallery Place / Chinatown","x":50,"y":47,"mark":"CO","games":[{"name":"Arena Night Trivia","genre":"Sports","time":"Game nights · 6:30 PM","prize":"Merch gift card — top scorer","spots":"Sign-up in the concourse","status":"upcoming","code":"Shown at check-in","seats":"Up to 60 players"}]},{"id":"audifield","name":"Audi Field","where":"100 Potomac Avenue SW · Buzzard Point","x":58,"y":86,"mark":"AF","games":[{"name":"Matchday Quiz — Soccer Night","genre":"Sports","time":"Match days · 5:30 PM","prize":"Scarf for the winning row","spots":"Sign-up at the fan zone","status":"upcoming","code":"Shown at check-in","seats":"Up to 60 players"}]},{"id":"kraken","name":"Kraken Courts — Pickleball","where":"514 Rhode Island Avenue NE · Bryant Street, Edgewood","x":60,"y":28,"mark":"PK","games":[{"name":"Pickleball Social + Trivia","genre":"Sports","time":"Wednesday 6:00 PM","prize":"Free court hour — winning pair","spots":"Book a court to enter","status":"upcoming","code":"Shown at check-in","seats":"24 players · courts + lounge"}]},{"id":"servicebar","name":"Franklin Hall","where":"U Street Corridor · Beer hall","x":46,"y":37,"mark":"FH","games":[{"name":"District Trivia Night","genre":"General Knowledge","time":"Tuesday 7:00 PM","prize":"Per the host — see the room","spots":"Weekly on Tuesdays","status":"upcoming","code":"Shown in the room at check-in","seats":"Teams — sign up in the room"}]},{"id":"dilldinkers","name":"Dill Dinkers — North Bethesda","where":"4942 Boiling Brook Pkwy · North Bethesda, MD · Partner intent — BB&B Pickleball","x":24,"y":5,"mark":"DD","games":[{"name":"Pickleball Open Play + Trivia Social","genre":"Sports","time":"See club schedule","prize":"Per the club","spots":"Session-based — check the club","status":"upcoming","code":"Shown at check-in","seats":"11 courts · book ahead"}]},{"id":"northweststadium","name":"Northwest Stadium — Landover","where":"1600 Ring Road · Landover, MD · Current Commanders home","x":92,"y":30,"mark":"NW","games":[{"name":"Game Day Trivia","genre":"Sports","time":"Game days · pre-game","prize":"Per the host","spots":"See game-day listings","status":"upcoming","code":"Shown at check-in","seats":"Fan zone"}]},{"id":"carefirst","name":"CareFirst Arena","where":"St. Elizabeths campus · Congress Heights, SE DC","x":76,"y":84,"mark":"CF","games":[{"name":"Go-Go Night Trivia","genre":"Music","time":"Game nights","prize":"Per the host","spots":"See game-night listings","status":"upcoming","code":"Shown at check-in","seats":"Arena concourse"}]},{"id":"setlc","name":"Southeast Tennis and Learning Center","where":"701 Mississippi Avenue SE · Congress Heights","x":80,"y":88,"mark":"PK","games":[{"name":"Community Pickleball Tournament","genre":"Sports","time":"Annual · see DPR listings","prize":"Per DPR","spots":"Session-based — confirm with DPR","status":"upcoming","code":"Shown at check-in","seats":"Tournament draw"}]}];
  window.__gtRooms = ROOMS;
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;"); }
  function land(el){ if (el) el.scrollIntoView({behavior:"smooth", block:"start"}); }

  /* ---------- profile: mirror the page's own profile ---------- */
  var avatar = $("gd-avatar"), nameEl = $("gd-player-name"), subEl = $("gd-player-sub");
  var signinBtn = $("gd-signin"), editBtn = $("gd-edit");
  var pagePanel = $("profilePanel"), pageSignIn = $("signInBtn"), pageId = $("profileId");
  var pageName = $("profileName"), pageAvatar = $("profileAvatar");
  var slot = $("gd-profile-slot");
  if (pagePanel && slot) slot.appendChild(pagePanel);          // keeps its listeners
  function storedName(){ try { return (localStorage.getItem("gametraq_username") || "").trim(); } catch(e){ return ""; } }
  function syncProfile(){
    var signed = !!(pageId && !pageId.hidden);
    var n = signed && pageName ? pageName.textContent.trim() : "";
    if (!n && signed) n = storedName() || "Player";
    if (signed){
      nameEl.textContent = n;
      subEl.textContent = "Signed in on this device · points ride with you";
      signinBtn.hidden = true; editBtn.hidden = false;
      var img = pageAvatar && pageAvatar.querySelector("img");
      if (img){ avatar.innerHTML = ""; var i2 = document.createElement("img"); i2.src = img.src; i2.alt = ""; avatar.appendChild(i2); }
      else avatar.textContent = n.charAt(0).toUpperCase();
      var jn = $("gd-join-name"); if (jn && !jn.value) jn.value = n;
    }
  }
  function openProfile(){
    if (pageId && !pageId.hidden) pageId.click();
    else if (pageSignIn) pageSignIn.click();
    else if (pagePanel) pagePanel.hidden = false;
    if (pagePanel) pagePanel.scrollIntoView({behavior:"smooth", block:"nearest"});
  }
  signinBtn.addEventListener("click", openProfile);
  editBtn.addEventListener("click", openProfile);
  if (window.MutationObserver){
    var mo = new MutationObserver(syncProfile);
    [pageId, pageName, pageAvatar].forEach(function(el){ if (el) mo.observe(el, {attributes:true, childList:true, characterData:true, subtree:true}); });
  }
  syncProfile();

  /* ---------- points: mirror the page's own points ---------- */
  var pv = $("gd-points-val"), pageVal = $("pointsPillVal"), pagePill = $("pointsPill"), ptsPanel = $("pointsPanel");
  if (ptsPanel && $("gd-points-slot")) $("gd-points-slot").appendChild(ptsPanel);
  function syncPoints(){ if (pv && pageVal && pv.textContent !== pageVal.textContent) pv.textContent = pageVal.textContent; }
  syncPoints(); setInterval(syncPoints, 1500);
  var gp = $("gd-points");
  function openPoints(e){
    if (e && e.target && e.target.closest && e.target.closest("a")) return;   // "Leaderboard ↓" still jumps
    if (pagePill) pagePill.click(); else if (ptsPanel) ptsPanel.hidden = false;
  }
  if (gp){
    gp.addEventListener("click", openPoints);
    gp.addEventListener("keydown", function(e){ if (e.key === "Enter" || e.key === " "){ e.preventDefault(); openPoints(); } });
  }

  /* ---------- join with a code / host a game ---------- */
  var SAMPLE = { UST42:1, HST7:1, WLT8:1 };
  ROOMS.forEach(function(r){ (r.games || []).forEach(function(g){ if (g.code && /^[A-Z0-9-]{3,10}$/.test(g.code)) SAMPLE[g.code] = r.name; }); });
  function hosted(){ try { return JSON.parse(localStorage.getItem("gtHubRooms") || "{}"); } catch(e){ return {}; } }
  var joinForm = $("gd-join"), joinNote = $("gd-join-note");
  /* pages that show room play as Coming Soon have no join or host form (issue #13) */
  if (joinForm) joinForm.addEventListener("submit", function(e){
    e.preventDefault();
    var code = $("gd-code").value.trim().toUpperCase();
    var n = $("gd-join-name").value.trim();
    joinNote.style.color = "#ffb3ab";
    if (!code){ joinNote.textContent = "Type the code the host is showing in the room."; return; }
    if (!n){ joinNote.textContent = "Add the name you want on the board."; return; }
    if (!SAMPLE[code] && !hosted()[code]){ joinNote.textContent = "That code doesn't match a room. Check the code and try again."; return; }
    joinNote.style.color = "#9fe8b1";
    joinNote.textContent = "You're in, " + n + " — room " + code + ". Watch for your name on the board when the host starts.";
    if (!(pageId && !pageId.hidden)){ nameEl.textContent = n; subEl.textContent = "In room " + code + " · on the board"; avatar.textContent = n.charAt(0).toUpperCase(); }
  });
  var hostForm = $("gd-hostform"), hostNote = $("gd-host-note");
  if (hostForm && $("gd-host")) $("gd-host").addEventListener("click", function(e){
    e.preventDefault();
    hostForm.hidden = !hostForm.hidden;
    if (!hostForm.hidden){ land(hostForm); setTimeout(function(){ $("gd-host-name").focus({preventScroll:true}); }, 350); }
  });
  if (hostForm) hostForm.addEventListener("submit", function(e){
    e.preventDefault();
    var name = $("gd-host-name").value.trim();
    if (!name){ hostNote.style.color = "#ffb3ab"; hostNote.textContent = "Type your name first."; return; }
    var base = name.replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 3) || "GTQ";
    while (base.length < 3) base += "X";
    var code = base + Math.floor(10 + Math.random() * 89);
    var rooms = hosted(); rooms[code] = name;
    try { localStorage.setItem("gtHubRooms", JSON.stringify(rooms)); } catch(err){}
    hostNote.style.color = "#9fe8b1";
    hostNote.textContent = "Room created, " + name + " — your code is " + code + ". Share it; players join with Join with a code.";
  });

  /* ---------- kind filters on "Pick your game" ---------- */
  var chips = document.querySelectorAll("#gtdash .gd-chip[data-gfilter]");
  var cards = document.querySelectorAll("#gd-grid .gd-card");
  chips.forEach(function(chip){
    chip.addEventListener("click", function(){
      var f = chip.getAttribute("data-gfilter");
      chips.forEach(function(c){ c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
      cards.forEach(function(card){
        var kinds = (card.getAttribute("data-kind") || "").split(" ");
        card.hidden = !(f === "all" || kinds.indexOf(f) !== -1);
      });
      var duels = $("gd-duels");
      if (duels) duels.style.display = (f === "all" || f === "duel") ? "" : "none";
    });
  });
  /* in-page links inside the dashboard land smoothly */
  document.querySelectorAll('#gtdash a[href^="#"]').forEach(function(a){
    if (a.id === "gd-host") return;
    a.addEventListener("click", function(e){
      var t = document.getElementById(a.getAttribute("href").slice(1));
      if (!t) return;
      e.preventDefault(); land(t);
      if (t.id === "gd-join") setTimeout(function(){ $("gd-code").focus({preventScroll:true}); }, 400);
    });
  });

  /* ---------- the GameTraq Map ---------- */
  var board = $("gtmap-board"), detail = $("gtmap-detail"), emptyMsg = $("gtmap-empty");
  function kindsFor(pl){
    var kinds = [], live = false;
    (pl.games || []).forEach(function(g){
      if (g.status === "live") live = true;
      var t = ((g.genre || "") + " " + (g.name || "")).toLowerCase();
      if (/trivia|quiz/.test(t) && kinds.indexOf("trivia") === -1) kinds.push("trivia");
      if (/sport|pickleball|soccer|arena|matchday|game day/.test(t) && kinds.indexOf("sports") === -1) kinds.push("sports");
      if (/poker|tonk|spades|cards/.test(t) && kinds.indexOf("cards") === -1) kinds.push("cards");
      if (/arcade|memory match/.test(t) && kinds.indexOf("arcade") === -1) kinds.push("arcade");
    });
    if (live) kinds.push("live");
    return kinds;
  }
  var pins = [], activePin = null;
  function selectRoom(pl, pin, pop){
    if (activePin) activePin.classList.remove("active");
    activePin = pin;
    if (pin){ pin.classList.add("active"); if (pop){ pin.classList.remove("pop"); void pin.offsetWidth; pin.classList.add("pop"); } }
    var live = (pl.games || []).some(function(g){ return g.status === "live"; });
    var html = '<p class="gtd-kicker">' + (live ? "● Live now" : "Game room") + " · GameTraq Map</p>" +
      "<h4>" + esc(pl.name) + "</h4>" + '<p class="gtd-where">' + esc(pl.where) + "</p>";
    (pl.games || []).slice(0, 3).forEach(function(g){
      html += '<div class="gtd-game"><b>' + esc(g.name) + (g.status === "live" ? ' <span style="color:#ff8a7d">· LIVE</span>' : "") + "</b>" +
        "<span>" + esc(g.time) + (g.prize && g.prize !== "—" ? " · Prize: " + esc(g.prize) : "") + "</span>" +
        (g.spots ? "<span>" + esc(g.spots) + "</span>" : "") + "</div>";
    });
    var realCode = null;
    (pl.games || []).forEach(function(g){ if (!realCode && g.code && SAMPLE[g.code]) realCode = g.code; });
    if (realCode && joinForm) html += '<div class="gtd-actions"><button type="button" class="gtd-btn" id="gtd-join">Join with code ' + esc(realCode) + "</button></div>";
    else if (realCode) html += '<p class="gtd-where" style="margin-top:8px"><b>Joining rooms from your phone: gameplay coming soon.</b></p>';
    detail.innerHTML = html;
    detail.classList.add("active");
    var jb = $("gtd-join");
    if (jb) jb.addEventListener("click", function(){
      $("gd-code").value = realCode; land(joinForm);
      setTimeout(function(){ $("gd-join-name").focus({preventScroll:true}); }, 400);
    });
  }
  var rooms = ROOMS.filter(function(pl){ return pl.games && pl.games.length; });
  rooms.forEach(function(pl){
    var pin = document.createElement("button");
    pin.type = "button";
    pin.className = "gtmap-pin" + (kindsFor(pl).indexOf("live") !== -1 ? " live" : "");
    pin.style.left = pl.x + "%"; pin.style.top = pl.y + "%";
    pin.setAttribute("aria-label", pl.name + " — tap for tonight's games");
    pin.setAttribute("data-kinds", kindsFor(pl).join(" "));
    pin.setAttribute("data-room", pl.id);
    var s = document.createElement("span"); s.textContent = pl.mark || "V"; pin.appendChild(s);
    pin.addEventListener("click", function(){ selectRoom(pl, pin, true); });
    board.appendChild(pin); pins.push(pin);
  });
  var gtChips = document.querySelectorAll("#gtdash .gtmap-chip[data-gtmap]");
  gtChips.forEach(function(chip){
    chip.addEventListener("click", function(){
      var f = chip.getAttribute("data-gtmap");
      gtChips.forEach(function(c){ c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
      var shown = 0;
      pins.forEach(function(pin){
        var ok = f === "all" || (pin.getAttribute("data-kinds") || "").split(" ").indexOf(f) !== -1;
        pin.hidden = !ok; if (ok) shown++;
      });
      if (emptyMsg) emptyMsg.hidden = shown !== 0;
    });
  });
  function pinFor(id){ for (var i = 0; i < pins.length; i++) if (pins[i].getAttribute("data-room") === id) return pins[i]; return null; }
  function roomFor(id){ for (var i = 0; i < rooms.length; i++) if (rooms[i].id === id) return rooms[i]; return null; }
  $("gt-surprise").addEventListener("click", function(){
    var visible = pins.filter(function(p){ return !p.hidden; });
    if (!visible.length) visible = pins;
    if (!visible.length) return;
    var pin = visible[Math.floor(Math.random() * visible.length)];
    var pl = roomFor(pin.getAttribute("data-room"));
    if (pl){ selectRoom(pl, pin, true); detail.scrollIntoView({block:"nearest", behavior:"smooth"}); }
  });
  var firstLive = null;
  rooms.forEach(function(pl){ if (!firstLive && kindsFor(pl).indexOf("live") !== -1) firstLive = pl; });
  if (firstLive) selectRoom(firstLive, pinFor(firstLive.id), false);

  /* ---------- Tonight in the room — live first, then the rest ---------- */
  var list = $("gd-tonight-list"), rows = [];
  rooms.forEach(function(pl){ (pl.games || []).forEach(function(g){ rows.push({pl:pl, g:g}); }); });
  rows.sort(function(a, b){ return (a.g.status === "live" ? 0 : 1) - (b.g.status === "live" ? 0 : 1); });
  rows.slice(0, 4).forEach(function(r){
    var live = r.g.status === "live";
    var a = document.createElement("a");
    a.className = "gd-trow"; a.href = "#gtmap";
    var bits = [r.pl.name]; if (r.g.genre) bits.push("Genre: " + r.g.genre); if (r.g.prize && r.g.prize !== "—") bits.push("Prize: " + r.g.prize); if (r.g.seats) bits.push(r.g.seats);
    a.setAttribute("aria-label", r.g.name + " — " + bits.join(", ") + ", " + (r.g.time || "") + (live ? ", live now" : ""));
    a.innerHTML = '<span class="tt-time">' + esc(r.g.time) + '</span><span class="tt-main"><b>' + esc(r.g.name) + "</b><span>" + esc(bits.join(" · ")) + "</span></span>" +
      '<span class="tt-badge' + (live ? " live" : "") + '">' + (live ? "● Live now" : "Tonight") + "</span>";
    a.addEventListener("click", function(e){
      e.preventDefault();
      selectRoom(r.pl, pinFor(r.pl.id), true);
      land($("gtmap"));
    });
    list.appendChild(a);
  });
  var liveRooms = rooms.filter(function(pl){ return kindsFor(pl).indexOf("live") !== -1; }).length;
  if (liveRooms > 0){ $("gd-live-pill").hidden = false; $("gd-live-n").textContent = liveRooms + (liveRooms === 1 ? " game live now" : " games live now"); }

  /* the bottom bar's "Home" goes to the dashboard */
  var home = document.querySelector('.bottom-nav a[href="#top"]');
  if (home) home.setAttribute("href", "#gtdash");
})();
