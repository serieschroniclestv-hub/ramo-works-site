/* Bridger's Secret Compartment: shared sound, volume, storage and Julie log.
   Everything stays on this device (localStorage). No tracking, no network calls. */
(function (w) {
  'use strict';
  var K = 'bsc.v1.';
  function get(k, d) {
    try { var v = localStorage.getItem(K + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
  }
  function set(k, v) { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) {} }

  var ctx = null;
  function ac() {
    if (!ctx) { var C = w.AudioContext || w.webkitAudioContext; if (C) { try { ctx = new C(); } catch (e) {} } }
    if (ctx && ctx.state === 'suspended') { ctx.resume(); }
    return ctx;
  }
  function vol() { var v = get('volume', 0.6); return typeof v === 'number' ? Math.max(0, Math.min(1, v)) : 0.6; }
  function tone(freq, dur, type, when, gain) {
    var c = ac(); if (!c) return;
    var v = vol(); if (v <= 0) return;
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    var t = c.currentTime + (when || 0);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.28 * v * (gain == null ? 1 : gain), t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.05);
    w.__bscTones = (w.__bscTones || 0) + 1;
    w.__bscLastTone = { freq: freq, dur: dur, type: o.type };
  }
  var sounds = {
    click: function () { tone(880, 0.07, 'triangle', 0, 0.45); },
    soft: function () { tone(520, 0.14, 'sine', 0, 0.55); },
    chime: function () { [660, 880, 1320].forEach(function (f, i) { tone(f, 0.55, 'sine', i * 0.13); }); },
    /* Wrong badge: one short LOW tone. Sine wave, never a buzzer. */
    low: function () { tone(196, 0.35, 'sine', 0, 0.9); },
    bell: function () { [1047, 1047, 1047].forEach(function (f, i) { tone(f, 0.6, 'sine', i * 0.35, 0.8); tone(f * 2.76, 0.3, 'sine', i * 0.35, 0.2); }); }
  };

  /* Event log for Julie's portal (Bridger area). attention:true = red light. */
  function log(ev) {
    var l = get('log', []);
    ev.t = Date.now();
    l.unshift(ev);
    set('log', l.slice(0, 300));
  }
  function stars() { return get('stars', 0); }
  function addStar() { var s = stars() + 1; set('stars', s); return s; }
  function completedStations() { return get('missionOneStations', []); }
  function recordStation(id) {
    var completed = completedStations();
    if (completed.indexOf(id) !== -1) return false;
    set('missionOneStations', completed.concat(id));
    return true;
  }
  function completeStation(id) {
    if (!recordStation(id)) return false;
    addStar();
    return true;
  }

  /* Grown up lock: hold the element for 2 seconds. */
  function holdToOpen(el, fn, ms) {
    var timer = null;
    function start(e) { e.preventDefault(); el.classList.add('holding'); timer = setTimeout(function () { el.classList.remove('holding'); fn(); }, ms || 2000); }
    function stop() { el.classList.remove('holding'); clearTimeout(timer); }
    el.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { el.addEventListener(n, stop); });
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  w.BSC = { get: get, set: set, ac: ac, vol: vol, setVol: function (v) { set('volume', v); }, tone: tone, sounds: sounds, log: log, stars: stars, addStar: addStar, holdToOpen: holdToOpen, completedStations: completedStations, recordStation: recordStation, completeStation: completeStation };
})(window);
