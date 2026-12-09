// tiny static server with Range support (audio seeking needs it). usage: node serve.js ROOT PORT
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2]), PORT = +process.argv[3] || 8738;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp' };
http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); fs.statSync(f); } catch (e) { r.writeHead(404); return r.end(); }
  const size = fs.statSync(f).size, type = T[path.extname(f)] || 'application/octet-stream', rg = q.headers.range;
  if (rg) {
    const [a, b] = rg.replace('bytes=', '').split('-'); const s = +a || 0, e = b ? +b : size - 1;
    r.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${s}-${e}/${size}`, 'content-length': e - s + 1 });
    return fs.createReadStream(f, { start: s, end: e }).pipe(r);
  }
  r.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': size });
  fs.createReadStream(f).pipe(r);
}).listen(PORT, () => console.log('serving', ROOT, PORT));
