// In the Pocket: the player's drum pads play on the EFFECTS bus (Effects slider), not the music bus.
// Also checks the 9-song playlist. Run from the repo root:  node demo/gametraq/play/tests/drum-bus.js
// Serves the site root itself on :8771. Records which shared bus each new sound connects to.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => server.listen(8771, r));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.addInitScript(() => {
    window.__gains = []; window.__edges = [];
    const cg = AudioContext.prototype.createGain;
    AudioContext.prototype.createGain = function () { const g = cg.call(this); g.__id = window.__gains.length; window.__gains.push(g); return g; };
    const c = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (t, ...r) { if (this.__id != null && t && t.__id != null) window.__edges.push([this.__id, t.__id]); return c.call(this, t, ...r); };
  });
  await p.goto('http://localhost:8771/demo/gametraq/play/in-the-pocket.html');
  const out = await p.evaluate(() => {
    GT.audio.unlock(); // shared buses, in order: master 0, duck 1, music 2, effects 3
    const busOf = start => [...new Set(window.__edges.filter(([a]) => a >= start).map(([, t]) => t))].filter(t => t <= 3);
    let s = window.__gains.length; ['kick', 'snare', 'hat', 'tom'].forEach(n => GT.audio.drum(n, 1));
    const pads = busOf(s);
    GT.audio.setSfx(0); s = window.__gains.length; GT.audio.drum('kick', 1); const whenOff = window.__gains.length - s; GT.audio.setSfx(0.8);
    return { pads, whenOff, tracks: GT.audio.TRACKS.filter(t => t.on).map(t => t.title) };
  });
  const res = [
    [out.pads.length === 1 && out.pads[0] === 3, 'Pads play on the effects bus', 'buses ' + out.pads],
    [out.whenOff === 0, 'Effects at 0 = pads silent'],
    [out.tracks.length === 9 && out.tracks.includes('Little Bit') && out.tracks.includes('Little Bit (Party Remix)'), '9 songs on, both Little Bit included', out.tracks.join(', ')]
  ];
  res.forEach(([ok, n, i]) => console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${i ? '  (' + i + ')' : ''}`));
  await b.close(); server.close(); process.exit(res.every(r => r[0]) ? 0 : 1);
})().catch(e => { console.error(e); server.close(); process.exit(1); });
