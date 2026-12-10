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
    slug: "ramoworks",
    demoLabel: "RaCaL by Ramo Works",
    brand: { name: "RaCaL", say: "Ray Cal", builtBy: "Ramo Works" },
    owner: {
      name: "Omar Ahmed",
      firstName: "Omar",
      headline: "Founder · Ramo Works · Washington, DC",
      // Omar's photo (omar.jpg) lands via upload; initials show until then.
      photo: "",
      linkedin: "https://www.linkedin.com/in/omarhomerule",
      quote: "",
      // Owner's note to visitors. Empty until Omar writes it.
      visitorNote: ""
    },
    // Shown on his page when filled. Only LinkedIn is known so far.
    socials: { x: "", instagram: "", facebook: "", youtube: "", tiktok: "" },
    rules: {
      timezone: "America/New_York",
      tzLabel: "ET",
      days: [0, 1, 2, 3, 4, 5, 6],   // Omar takes calls any day, 8 AM-10 PM ET (requests only - he approves each one).
      startHour: 8,                // Omar's window: 8 AM-10 PM ET (set by Omar 2026-12-09)
      endHour: 22,
      slotMinutes: 60,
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

  var STORE_KEY = "racal-demo-ramoworks-v1";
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
  // Stands in for Google Calendar free/busy until Julie connects her own.
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function fixtureBusy(dateIso) {
    var hours = [];
    for (var h = PROFILE.rules.startHour; h < PROFILE.rules.endHour; h++) hours.push(h);
    var seed = hash("racal:" + dateIso);
    var busyCount = [3, 6, 2, 4, 1, 5, 3][seed % 7];
    var busy = {};
    for (var i = 0; i < busyCount; i++) {
      seed = Math.imul(seed ^ (seed >>> 13), 1103515245) >>> 0;
      busy[hours[seed % hours.length]] = true;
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
    if (!memory) { memory = { requests: [], settings: { mode: PROFILE.rules.mode } }; seed(memory); save(); }
    if (!memory.settings) { memory.settings = { mode: PROFILE.rules.mode }; save(); }
    return memory;
  }

  // ---- booking mode: the owner chooses ----------------------------------
  // "request" = owner approves each request. "auto" = picking an open time
  // books it on both calendars immediately. One setting, read everywhere.
  function getMode() {
    var s = state().settings;
    return s && s.mode === "auto" ? "auto" : "request";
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

  // ---- availability -----------------------------------------------------
  function isRuleDay(dateIso) {
    return PROFILE.rules.days.indexOf(fromIso(dateIso).getDay()) !== -1;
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
    var out = [];
    for (var h = PROFILE.rules.startHour; h < PROFILE.rules.endHour; h++) {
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

  // ---- seed sample requests so Julie sees it working --------------------
  function seed(st) {
    var now = new Date();
    var samples = [
      { name: "Marcus Reed", about: "Launching a new therapy next year — want your read on positioning before we set price." },
      { name: "Angela Brooks", about: "Reimbursement question: what will policymakers need to see for coverage?" },
      { name: "Devon Carter", about: "Intro call — our team is preparing a formulary dossier and needs guidance." }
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
    if (auto) req.decidedAt = req.createdAt;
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

  // The WhatsApp message Julie WOULD get (simulated — not sent).
  function whatsappAlert(r) {
    return {
      to: PROFILE.owner.name,
      lines: [
        "📅 New RaCaL request",
        r.name + " wants " + dayShort(r.date) + " at " + hourLabel(r.hour) + " " + PROFILE.rules.tzLabel + ".",
        "About: " + r.about,
        getMode() === "auto" ? "Booked automatically — it's on your calendar." : "Tap to Accept or Decline."
      ],
      simulated: true
    };
  }

  function resetDemo() {
    var keepMode = getMode();
    memory = { requests: [], settings: { mode: keepMode } };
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
      setMode: setMode,
      decide: decide,
      listRequests: listRequests,
      whatsappAlert: whatsappAlert,
      resetDemo: resetDemo
    },
    fmt: { hourLabel: hourLabel, dayLong: dayLong, dayShort: dayShort, addDays: addDays, iso: iso, fromIso: fromIso }
  };
})();
