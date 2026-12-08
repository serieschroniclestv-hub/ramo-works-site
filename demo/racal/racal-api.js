/*
 * RaCaL — booking API layer (demo build).
 *
 * One profile block + one small API. The page only talks to RaCaL.api, so the
 * same calls can later point at a real server (Google Calendar free/busy,
 * WhatsApp Business alerts, the owner's own Stripe/Square) without a redesign.
 *
 * DEMO: busy times are fixture data, Jamal's own hours/days/blocks are saved
 * in this browser's demo store (the same store the visitor page reads), requests live in this browser
 * (localStorage), and the WhatsApp alert is simulated. Nothing is sent.
 */
(function () {
  "use strict";

  // ---- The ONE profile block (white-label by swapping this) -------------
  var PROFILE = {
    slug: "jamal",
    demoLabel: "Ramo Works Customer Demo — Jamal Ahmed",
    brand: { name: "RaCaL", say: "Ray Cal", builtBy: "Ramo Works" },
    owner: {
      name: "Jamal Ahmed",
      firstName: "Jamal",
      headline: "Regional Sales Manager @ InterSolutions · Howard University · Washington, DC",
      // Replaceable: drop his LinkedIn photo at demo/racal/jamal.jpg and set this to "jamal.jpg".
      photo: "/demo/racal/jamal.jpg",
      linkedin: "https://www.linkedin.com/in/jamalrahmed",
      quote: "Through every challenge, there is an opportunity.",
      // Owner's note to visitors (what he wants to talk about). Empty until Jamal writes it.
      visitorNote: ""
    },
    // Shown on his page when filled. Only LinkedIn is known so far.
    socials: { x: "", instagram: "", facebook: "", youtube: "", tiktok: "" },
    rules: {
      timezone: "America/New_York",
      tzLabel: "ET",
      days: [1, 2, 4, 5],          // Mon, Tue, Thu, Fri. Wed / Sat / Sun never.
      startHour: 9,                // DEMO hours: Jamal has not set his own yet
      endHour: 17,
      slotMinutes: 60,
      earliestHour: 6,             // limits for the editor's hour pickers
      latestHour: 22,
      mode: "request"              // request-to-book: owner accepts or declines
    },
    bookingTypes: [{ id: "meeting", label: "Meeting", minutes: 60, price: null }],
    payments: { provider: null, note: "Stub — owner connects his own Stripe or Square later" },
    calendar: { provider: "google", connected: false },
    alerts: {
      whatsapp: {
        wired: false,
        note: "Simulated. Real send waits on WhatsApp Business verification."
      }
    }
  };

  var STORE_KEY = "racal-demo-jamal-v1";
  var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var DOW_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  // ---- date helpers (local calendar dates, YYYY-MM-DD) ------------------
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function fromIso(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function mondayOf(d) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return addDays(x, -((x.getDay() + 6) % 7));
  }
  function hourLabel(h) {
    var ap = h < 12 ? "AM" : "PM";
    var hh = h % 12 === 0 ? 12 : h % 12;
    return hh + ":00 " + ap;
  }
  function dayLong(s) {
    var d = fromIso(s);
    return DOW_LONG[d.getDay()] + ", " + MON[d.getMonth()] + " " + d.getDate();
  }
  function dayShort(s) {
    var d = fromIso(s);
    return DOW[d.getDay()] + " " + MON[d.getMonth()] + " " + d.getDate();
  }

  // ---- fixture calendar: stable "busy" hours per date -------------------
  // Stands in for Google Calendar free/busy until Jamal connects his own.
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  // Each hour is busy or free on its own, so changing his hours never
  // reshuffles the meetings already on his (demo) calendar.
  function fixtureBusy(dateIso) {
    var busy = {};
    var rate = [30, 55, 20, 40, 10, 45, 30][hash("racal:" + dateIso) % 7];
    for (var h = PROFILE.rules.earliestHour; h < PROFILE.rules.latestHour; h++) {
      if (hash("racal:" + dateIso + ":" + h) % 100 < rate) busy[h] = true;
    }
    return busy;
  }

  // ---- storage ----------------------------------------------------------
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* private mode etc. */ }
    return null;
  }
  var memory = null;
  function state() {
    if (!memory) memory = load();
    if (!memory) { memory = { requests: [], settings: { mode: PROFILE.rules.mode }, avail: defaultAvail() }; seed(memory); save(); }
    if (!memory.settings) { memory.settings = { mode: PROFILE.rules.mode }; save(); }
    if (!memory.avail) { memory.avail = defaultAvail(); save(); }
    return memory;
  }
  // Another tab (the host page or the visitor page) changed the data: re-read on next use.
  window.addEventListener("storage", function (e) { if (e.key === STORE_KEY) memory = null; });
  window.addEventListener("pageshow", function (e) { if (e.persisted) memory = null; });

  // ---- booking mode: the owner chooses ----------------------------------
  // "request" = owner approves each request. "auto" = picking an open time
  // books it on both calendars immediately. One setting, read everywhere.
  // Jamal's booking link carries his choice (?book=auto), so every visitor on
  // any phone gets the mode he picked. This static demo has no shared server;
  // a real RaCaL account would serve this setting with his profile.
  var linkMode = (/[?&]book=(auto|request)(?:&|$)/.exec(location.search) || [])[1] || null;
  function getMode() {
    if (linkMode) return linkMode;
    var s = state().settings;
    return s && s.mode === "auto" ? "auto" : "request";
  }
  // The link Jamal shares: it carries his booking mode to every visitor.
  function bookingLink(mode) {
    var base = "https://ramoworks.com/demo/racal/";
    return (mode || getMode()) === "auto" ? base + "?book=auto" : base;
  }
  function setMode(m) {
    var st = state();
    st.settings.mode = m === "auto" ? "auto" : "request";
    save();
    return st.settings.mode;
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(memory)); } catch (e) { /* ignore */ }
  }

  // ---- availability: Jamal's own rules (edited on his host page) -------
  // avail.week[dow] = { on, start, end }        dow 0 = Sun ... 6 = Sat
  // avail.blocks    = [{ id, from, to }]         whole days off, inclusive
  //                 | [{ id, from, to, start, end }]  hours off on one date
  function defaultAvail() {
    var r = PROFILE.rules, week = [];
    for (var d = 0; d < 7; d++) week.push({ on: r.days.indexOf(d) !== -1, start: r.startHour, end: r.endHour });
    return { week: week, blocks: [] };
  }
  function avail() { return state().avail; }
  function dayBlocked(dateIso) {   // a whole-day block covers this date
    return avail().blocks.some(function (b) { return b.start == null && dateIso >= b.from && dateIso <= b.to; });
  }
  function hourBlocked(dateIso, h) {
    return avail().blocks.some(function (b) { return b.start != null && b.from === dateIso && h >= b.start && h < b.end; });
  }
  function isRuleDay(dateIso) {
    return avail().week[fromIso(dateIso).getDay()].on && !dayBlocked(dateIso);
  }
  function getAvailability() {
    var a = avail();
    return {
      week: a.week.map(function (d, i) { return { dow: i, name: DOW_LONG[i], short: DOW[i], on: d.on, start: d.start, end: d.end }; }),
      blocks: a.blocks.slice().sort(function (x, y) { return x.from < y.from ? -1 : x.from > y.from ? 1 : (x.start || 0) - (y.start || 0); }),
      earliestHour: PROFILE.rules.earliestHour,
      latestHour: PROFILE.rules.latestHour
    };
  }
  function setDay(dow, patch) {
    var d = avail().week[dow];
    if (!d) return { ok: false, error: "Unknown day." };
    var next = { on: "on" in patch ? !!patch.on : d.on, start: "start" in patch ? +patch.start : d.start, end: "end" in patch ? +patch.end : d.end };
    if (next.start < PROFILE.rules.earliestHour || next.end > PROFILE.rules.latestHour) return { ok: false, error: "Hours must be between " + hourLabel(PROFILE.rules.earliestHour) + " and " + hourLabel(PROFILE.rules.latestHour) + "." };
    if (next.end <= next.start) return { ok: false, error: "End time has to be after start time." };
    avail().week[dow] = next;
    save();
    return { ok: true };
  }
  // addBlock(from, to)                -> whole days off
  // addBlock(from, from, start, end)  -> just those hours off on that date
  function addBlock(from, to, start, end) {
    if (!from) return { ok: false, error: "Pick a date first." };
    to = to || from;
    if (to < from) { var t = from; from = to; to = t; }
    var b = { id: "b" + Date.now(), from: from, to: to };
    if (start != null && start !== "") {
      if (to !== from) return { ok: false, error: "Hours off work on one date at a time. Leave the To date empty." };
      start = +start; end = +end;
      if (!(end > start)) return { ok: false, error: "End time has to be after start time." };
      b.start = start; b.end = end;
    }
    avail().blocks.push(b);
    save();
    return { ok: true, block: b };
  }
  function removeBlock(id) {
    var a = avail();
    a.blocks = a.blocks.filter(function (b) { return b.id !== id; });
    save();
    return { ok: true };
  }
  function heldHours(dateIso, requests) {
    var held = {};
    requests.forEach(function (r) {
      if (r.date === dateIso && (r.status === "pending" || r.status === "accepted")) held[r.hour] = true;
    });
    return held;
  }
  // Open hours for one date: inside his rules, not busy, not held, not in the past.
  function openHours(dateIso, requests, now) {
    now = now || new Date();
    if (!isRuleDay(dateIso)) return [];
    var today = iso(now);
    if (dateIso < today) return [];
    var busy = fixtureBusy(dateIso);
    var held = heldHours(dateIso, requests || state().requests);
    var day = avail().week[fromIso(dateIso).getDay()];
    var out = [];
    for (var h = day.start; h < day.end; h++) {
      if (busy[h] || held[h] || hourBlocked(dateIso, h)) continue;
      if (dateIso === today && h <= now.getHours()) continue;
      out.push(h);
    }
    return out;
  }

  // First week (Mon–Sun) from this week on that still has an open slot.
  function firstOpenWeekStart(now) {
    now = now || new Date();
    var start = mondayOf(now);
    for (var w = 0; w < 4; w++) {
      var ws = addDays(start, 7 * w);
      for (var i = 0; i < 7; i++) {
        if (openHours(iso(addDays(ws, i)), null, now).length) return iso(ws);
      }
    }
    return iso(start);
  }

  function getWeek(weekStartIso, now) {
    now = now || new Date();
    var ws = fromIso(weekStartIso);
    var today = iso(now);
    var days = [];
    for (var i = 0; i < 7; i++) {
      var d = addDays(ws, i);
      var s = iso(d);
      var open = openHours(s, null, now);
      var status;
      if (!isRuleDay(s)) status = "off";
      else if (s < today) status = "past";
      else if (!open.length) status = "full";
      else if (open.length <= 2) status = "low";
      else status = "open";
      days.push({
        date: s, dow: DOW[d.getDay()], dayNum: d.getDate(), month: MON[d.getMonth()],
        isToday: s === today, status: status, slots: open
      });
    }
    return days;
  }

  // ---- seed sample requests so Jamal sees it working --------------------
  function seed(st) {
    var now = new Date();
    var samples = [
      { name: "Dana Brooks", about: "Intro call: staffing support for a federal IT contract in Q1." },
      { name: "Marcus Lee", about: "Howard alum networking — want to talk about breaking into sales." },
      { name: "Priya Nair", about: "Partnership: our training firm and InterSolutions on DC accounts." }
    ];
    var picked = 0;
    var start = fromIso(firstOpenWeekStart(now));
    for (var i = 0; i < 21 && picked < samples.length; i++) {
      var s = iso(addDays(start, i));
      var open = openHours(s, st.requests, now);
      if (open.length >= 3) {
        var smp = samples[picked];
        st.requests.push({
          id: "r" + (picked + 1), date: s, hour: open[1], name: smp.name, about: smp.about,
          status: picked === 2 ? "accepted" : "pending", sample: true,
          createdAt: new Date(now.getTime() - (90 - picked * 25) * 60000).toISOString()
        });
        picked++;
      }
    }
  }

  // ---- requests ---------------------------------------------------------
  function requestSlot(input) {
    var name = (input.name || "").trim();
    var email = (input.email || "").trim();
    var phone = (input.phone || "").trim();
    var about = (input.about || "").trim();
    if (!name) return { ok: false, error: "Please add your name." };
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: "Please add your email so " + PROFILE.owner.firstName + " can reach you." };
    if (phone.replace(/\D/g, "").length < 7) return { ok: false, error: "Please add your cell number so " + PROFILE.owner.firstName + " can reach you." };
    if (!about) return { ok: false, error: "Please tell " + PROFILE.owner.firstName + " what the meeting is about." };
    var st = state();
    if (openHours(input.date, st.requests).indexOf(input.hour) === -1) {
      return { ok: false, error: "That time was just taken. Please pick another." };
    }
    var auto = getMode() === "auto";
    var req = {
      id: "r" + Date.now(), date: input.date, hour: input.hour, name: name, email: email, phone: phone, about: about,
      status: auto ? "accepted" : "pending", sample: false, createdAt: new Date().toISOString()
    };
    if (auto) { req.decidedAt = req.createdAt; req.auto = true; }
    st.requests.push(req);
    save();
    return { ok: true, request: req, alert: whatsappAlert(req) };
  }

  function decide(id, decision) {
    if (decision !== "accepted" && decision !== "declined") return { ok: false };
    var st = state();
    var r = st.requests.filter(function (x) { return x.id === id; })[0];
    if (!r || r.status !== "pending") return { ok: false };
    r.status = decision;
    r.decidedAt = new Date().toISOString();
    save();
    return { ok: true, request: r };
  }

  function listRequests() {
    var order = { pending: 0, accepted: 1, declined: 2 };
    return state().requests.slice().sort(function (a, b) {
      if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
      return b.createdAt < a.createdAt ? -1 : 1;
    });
  }

  // The WhatsApp message Jamal WOULD get (simulated — not sent). It describes
  // the booking itself, not whatever mode is set now.
  function whatsappAlert(r) {
    return {
      to: PROFILE.owner.name,
      lines: r.auto ? [
        "📅 New RaCaL booking",
        r.name + " booked " + dayShort(r.date) + " at " + hourLabel(r.hour) + " " + PROFILE.rules.tzLabel + ".",
        "About: " + r.about,
        "Booked automatically — it's on your calendar."
      ] : [
        "📅 New RaCaL request",
        r.name + " wants " + dayShort(r.date) + " at " + hourLabel(r.hour) + " " + PROFILE.rules.tzLabel + ".",
        "About: " + r.about,
        "Tap to Accept or Decline."
      ],
      simulated: true
    };
  }
  // The newest thing a visitor did that Jamal should hear about: a request
  // still waiting on him, or a booking made automatically.
  function latestAlertRequest(preferId) {
    var live = state().requests.filter(function (r) { return r.status === "pending" || r.auto; });
    var pick = live.filter(function (r) { return r.id === preferId; })[0];
    return pick || live.sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; })[0] || null;
  }

  function resetDemo() {
    var keepMode = state().settings.mode === "auto" ? "auto" : "request";   // the saved choice, not a link override
    memory = { requests: [], settings: { mode: keepMode }, avail: defaultAvail() };
    seed(memory);
    save();
  }

  window.RaCaL = {
    profile: PROFILE,
    api: {
      getWeek: getWeek,
      firstOpenWeekStart: firstOpenWeekStart,
      openHours: openHours,
      requestSlot: requestSlot,
      getMode: getMode,
      modeFromLink: function () { return linkMode; },
      setMode: setMode,
      getAvailability: getAvailability,
      setDay: setDay,
      addBlock: addBlock,
      removeBlock: removeBlock,
      decide: decide,
      listRequests: listRequests,
      whatsappAlert: whatsappAlert,
      latestAlertRequest: latestAlertRequest,
      bookingLink: bookingLink,
      resetDemo: resetDemo
    },
    fmt: { hourLabel: hourLabel, dayLong: dayLong, dayShort: dayShort, addDays: addDays, iso: iso, fromIso: fromIso }
  };
})();
