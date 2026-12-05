/*
 * RaCaL — booking API layer (demo build).
 *
 * One profile block + one small API. The page only talks to RaCaL.api, so the
 * same calls can later point at a real server (Google Calendar free/busy,
 * WhatsApp Business alerts, the owner's own Stripe/Square) without a redesign.
 *
 * DEMO: availability is fixture data, requests live in this browser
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
      // His REAL photo only. The page tries this file; until it exists, his initials show.
      photo: "jamal.jpg",
      linkedin: "https://www.linkedin.com/in/jamalrahmed",
      quote: "Through every challenge, there is an opportunity.",
      // Owner's note to visitors (what he wants to talk about). Empty until Jamal writes it.
      visitorNote: ""
    },
    // Shown on his page when filled. Only LinkedIn is known so far.
    socials: { x: "", instagram: "", facebook: "", youtube: "", tiktok: "" },
    // Support strip faces. Real pictures only: the page tries each file and
    // falls back to a plain letter badge until the file is in demo/racal/.
    support: {
      ra: { name: "RaSupport", photo: "ray", letter: "R" },   // Ray, in Chiefs gear
      mo: { name: "MoSales", photo: "mo", letter: "M" }       // Mo, Omar's cartoon
    },
    // Starting rules. Jamal changes them himself in his view (availability editor);
    // his changes are saved and are exactly what visitors see.
    rules: {
      timezone: "America/New_York",
      tzLabel: "ET",
      days: [1, 2, 4, 5],          // Mon, Tue, Thu, Fri. Wed / Sat / Sun off.
      startHour: 9,                // DEMO hours: Jamal has not set his own yet
      endHour: 17,
      slotMinutes: 60,
      earliestHour: 6,             // limits for the hour pickers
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

  var STORE_KEY = "racal-demo-jamal-v2";   // v2: adds Jamal's availability rules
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
    if (!memory) { memory = { requests: [] }; }
    if (!memory.avail) { memory.avail = defaultAvail(); }
    if (!memory.seeded) { memory.seeded = true; seed(memory); save(); }
    return memory;
  }
  // Another tab (or the other screen) changed the data: re-read on next use.
  window.addEventListener("storage", function (e) { if (e.key === STORE_KEY) memory = null; });
  window.addEventListener("pageshow", function (e) { if (e.persisted) memory = null; });
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(memory)); } catch (e) { /* ignore */ }
  }

  // ---- availability: Jamal's own rules ---------------------------------
  // avail.week[dow] = { on, start, end }   (dow 0 = Sun … 6 = Sat)
  // avail.blocks    = [{ id, from, to }]    whole days off, inclusive
  function defaultAvail() {
    var r = PROFILE.rules, week = [];
    for (var d = 0; d < 7; d++) week.push({ on: r.days.indexOf(d) !== -1, start: r.startHour, end: r.endHour });
    return { week: week, blocks: [] };
  }
  function avail() { return state().avail; }
  function blockFor(dateIso) {
    return avail().blocks.filter(function (b) { return dateIso >= b.from && dateIso <= b.to; })[0] || null;
  }
  function isRuleDay(dateIso) {
    return avail().week[fromIso(dateIso).getDay()].on && !blockFor(dateIso);
  }

  function getAvailability() {
    var a = avail();
    return {
      week: a.week.map(function (d, i) { return { dow: i, name: DOW_LONG[i], short: DOW[i], on: d.on, start: d.start, end: d.end }; }),
      blocks: a.blocks.slice().sort(function (x, y) { return x.from < y.from ? -1 : 1; }),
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
  function addBlock(from, to) {
    if (!from) return { ok: false, error: "Pick a date first." };
    to = to || from;
    if (to < from) { var t = from; from = to; to = t; }
    var b = { id: "b" + Date.now(), from: from, to: to };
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
      if (busy[h] || held[h]) continue;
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
      if (blockFor(s)) status = "blocked";
      else if (!isRuleDay(s)) status = "off";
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
    var about = (input.about || "").trim();
    if (!name) return { ok: false, error: "Please add your name." };
    if (!about) return { ok: false, error: "Please tell " + PROFILE.owner.firstName + " what the meeting is about." };
    var st = state();
    if (openHours(input.date, st.requests).indexOf(input.hour) === -1) {
      return { ok: false, error: "That time was just taken. Please pick another." };
    }
    var req = {
      id: "r" + Date.now(), date: input.date, hour: input.hour, name: name, about: about,
      status: "pending", sample: false, createdAt: new Date().toISOString()
    };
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

  // The WhatsApp message Jamal WOULD get (simulated — not sent).
  function whatsappAlert(r) {
    return {
      to: PROFILE.owner.name,
      lines: [
        "📅 New RaCaL request",
        r.name + " wants " + dayShort(r.date) + " at " + hourLabel(r.hour) + " " + PROFILE.rules.tzLabel + ".",
        "About: " + r.about,
        "Tap to Accept or Decline."
      ],
      simulated: true
    };
  }

  function resetDemo() {
    memory = { requests: [], avail: defaultAvail(), seeded: true };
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
      decide: decide,
      listRequests: listRequests,
      whatsappAlert: whatsappAlert,
      getAvailability: getAvailability,
      setDay: setDay,
      addBlock: addBlock,
      removeBlock: removeBlock,
      resetDemo: resetDemo
    },
    fmt: { hourLabel: hourLabel, dayLong: dayLong, dayShort: dayShort, addDays: addDays, iso: iso, fromIso: fromIso }
  };
})();
