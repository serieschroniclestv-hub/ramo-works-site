/* Ramo Works shared tracker (rw-analytics v1). ONE file for every tracked demo page.
   Load it in <head>:  <script src="/demo/assets/rw-analytics.js" data-product="gametraq"></script>
   Pages differ only by data-product (racal, gametraq, ...).

   What it records: behavior only. Page views, taps (with the visible label), time on page,
   and named steps a page reports with RWA.track(event, label). Never names, emails, IPs,
   form text or fingerprints. The session id is random and lives only for this tab session.
   Per-link tag: ?ref=jamal (or ?to=jamal) stamps every event in that session with "jamal".

   Omar's rule for demos (issue #13, 2026-12-05 22:40Z): automatic, no consent banner.
   Updated 2026-12-07 (Omar): the disclosure does NOT print on the page — this script
   adds one small footer LINK ("Demo analytics") to /demo/analytics.html instead.

   ENDPOINT: the collector URL (see services/rw-analytics). Empty = nothing leaves the
   browser; events are kept in RWA.log for testing. Swap this constant, never the snippet.

   Privacy hardening (2026-12-09): this script is loaded same-origin and async, and every
   send is fire-and-forget (sendBeacon / no-cors fetch, all errors swallowed). If a phone's
   privacy features block the cross-domain collector, events are simply dropped — the send
   can never block, break, or change the page's rendering. */
(function () {
  "use strict";
  var ENDPOINT = "https://rw-analytics.serieschroniclestv.workers.dev/collect";
  if (window.RWA && window.RWA.v) return;
  var me = document.currentScript || {};
  var ds = me.dataset || {};
  var PRODUCT = (ds.product || "site").slice(0, 24);
  var EP = window.RW_ANALYTICS_ENDPOINT || ds.endpoint || ENDPOINT;
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function rid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  var session = ss("rwa_sid") || (ss("rwa_sid", rid()), ss("rwa_sid")) || rid();
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  var q = new URLSearchParams(location.search);
  // Owner device (Omar, 2026-12-11): opening any tracked page once with ?owner=1 marks
  // THIS device in localStorage; the tracker then records nothing from it, so the
  // owner's own testing never counts as a visitor. ?owner=0 unmarks the device.
  if (q.get("owner") === "1") ls("rw_owner", "1");
  if (q.get("owner") === "0") ls("rw_owner", null);
  var OWNER = ls("rw_owner") === "1";
  var tag = (q.get("ref") || q.get("to") || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40);
  if (tag) ss("rwa_ref", tag);
  var ref = ss("rwa_ref") || tag || "";
  var queue = [], log = [], seconds = 0, sentSeconds = 0;

  function clip(s, n) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n || 80); }
  function track(event, label, extra) {
    if (OWNER) return null;
    var ev = { ts: new Date().toISOString(), product: PRODUCT, page: location.pathname, event: clip(event, 32), label: clip(label), ref: ref, session: session };
    if (extra && typeof extra.seconds === "number") ev.seconds = Math.max(0, Math.min(3600, Math.round(extra.seconds)));
    queue.push(ev); log.push(ev); if (log.length > 300) log.shift();
    return ev;
  }
  function flush() {
    if (!queue.length) return;
    var batch = queue.splice(0, queue.length);
    if (!EP) return;
    try {
      var body = JSON.stringify({ v: 1, events: batch });
      // text/plain keeps it a "simple" request: no CORS preflight, fire and forget.
      // A blocked or failed send is silent by design: drop the events, never the page.
      var sent = false;
      try { sent = !!(navigator.sendBeacon && navigator.sendBeacon(EP, new Blob([body], { type: "text/plain" }))); } catch (e) { sent = false; }
      if (sent) return;
      fetch(EP, { method: "POST", body: body, keepalive: true, mode: "no-cors", headers: { "Content-Type": "text/plain" } }).catch(function () {});
    } catch (e) { /* never break the page */ }
  }
  function timeTick() { if (seconds > sentSeconds) { track("time", "", { seconds: seconds - sentSeconds }); sentSeconds = seconds; } }

  // Taps: links, buttons, anything that acts like one. Form field values are never read.
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("a,button,[role=button],summary,[data-rwa]") : null;
    if (!t) return;
    var label = t.getAttribute("data-rwa") || t.getAttribute("aria-label") || t.textContent || t.getAttribute("title") || t.id;
    track("click", label);
  }, true);
  setInterval(function () { if (document.visibilityState === "visible") seconds++; }, 1000);
  setInterval(flush, 5000);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") { timeTick(); flush(); } });
  window.addEventListener("pagehide", function () { timeTick(); flush(); });

  // One small footer link to the disclosure page instead of a banner or a printed line.
  function notice() {
    if (document.getElementById("rwa-notice")) return;
    var p = document.createElement("p"); p.id = "rwa-notice";
    var a = document.createElement("a"); a.href = "/demo/analytics.html"; a.textContent = "Demo analytics";
    a.style.cssText = "color:inherit;text-decoration:underline";
    p.appendChild(a);
    p.style.cssText = "font:12px/1.4 Inter,system-ui,sans-serif;opacity:.6;text-align:center;margin:10px 12px 16px";
    // Full-screen pages with no footer (the games) skip it: they are entered from a page that shows it.
    var f = document.querySelectorAll("footer"); if (!f.length) return;
    f[f.length - 1].appendChild(p);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", notice); else notice();

  track("pageview", document.title);
  (window.__rwaq || []).forEach(function (a) { track(a[0], a[1]); }); window.__rwaq = [];
  window.RWA = { v: 1, product: PRODUCT, ref: ref, session: session, endpoint: EP, track: track, flush: flush, log: log };
})();
