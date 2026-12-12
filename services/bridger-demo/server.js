const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { extname, resolve, sep } = require('node:path');

const root = resolve(__dirname, '../..');
const endpoint = '/api/bridger-demo/v1/door';
const members = new Set(['K7Q2', 'R4T9', 'L2M8', 'P6W3']);
const eventId = /^[a-f0-9]{32}$/;
const eventKinds = new Set(['cleared', 'not', 'wait', 'wrong']);
const maxBatch = 100;
const maxEvents = 1000;
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
};

function respond(response, status, type, body) {
  response.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow',
    'Content-Security-Policy': "connect-src 'self'",
  });
  response.end(body);
}

function json(response, status, body) {
  respond(response, status, 'application/json; charset=utf-8', JSON.stringify(body));
}

async function readBody(request) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes <= 24_000) chunks.push(chunk);
  }
  if (bytes > 24_000) return null;
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function normalizeEvent(event) {
  if (!event || typeof event.id !== 'string' || !eventId.test(event.id)
    || !eventKinds.has(event.kind) || !Number.isSafeInteger(event.t)
    || event.t < 0 || event.t > 8_640_000_000_000_000) return null;
  if (!members.has(event.member) && !(event.kind === 'wrong' && event.member === null)) return null;

  const normalized = { id: event.id, kind: event.kind, member: event.member, t: event.t };
  if (event.kind === 'cleared') {
    if (!['in', 'out'].includes(event.dir) || !['badge', 'manual'].includes(event.how)) return null;
    normalized.dir = event.dir;
    normalized.how = event.how;
  }
  return normalized;
}

function createPreviewServer() {
  const events = new Map();
  const seen = new Set();

  function snapshot(response) {
    json(response, 200, {
      version: 1,
      events: Array.from(events.values(), event => ({ ...event, seen: seen.has(event.id) })),
    });
  }

  async function door(request, response) {
    if (request.headers['x-bridger-demo'] !== '1' || request.headers['sec-fetch-site'] === 'cross-site') {
      return json(response, 403, { error: 'Use the same-origin Bridger demo.' });
    }
    if (request.method === 'GET') return snapshot(response);
    if (request.method !== 'POST') return json(response, 405, { error: 'Method unavailable.' });
    if (request.headers['content-type'] !== 'application/json') {
      return json(response, 415, { error: 'Send application/json.' });
    }

    const batch = await readBody(request).catch(() => null);
    if (!batch || !Array.isArray(batch.events) || !Array.isArray(batch.seen)
      || batch.events.length > maxBatch || batch.seen.length > maxBatch
      || batch.seen.some(id => typeof id !== 'string' || !eventId.test(id))) {
      return json(response, 400, { error: 'Invalid event batch.' });
    }
    const additions = new Map();
    for (const event of batch.events) {
      const next = normalizeEvent(event);
      if (!next) return json(response, 400, { error: 'Invalid demo door event.' });
      const known = additions.get(next.id) || events.get(next.id);
      if (known && JSON.stringify(known) !== JSON.stringify(next)) {
        return json(response, 409, { error: 'Event ID already used.' });
      }
      if (!known) additions.set(next.id, next);
    }
    if (events.size + additions.size > maxEvents) {
      return json(response, 503, { error: 'The demo event store is full.' });
    }

    for (const [id, event] of additions) events.set(id, event);
    for (const id of batch.seen) {
      if (events.has(id) && events.get(id).kind !== 'cleared') seen.add(id);
    }
    return snapshot(response);
  }

  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      const path = decodeURIComponent(url.pathname);
      if (path === endpoint) return await door(request, response);
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return respond(response, 405, 'text/plain', 'Method unavailable.');
      }
      if (path === '/' || path === '/demo/bridger' || path === '/demo/julie-portal'
        || /^\/demo\/(?:bridger|julie-portal)\/[\w/-]+[\w-]$/.test(path)) {
        response.writeHead(302, { Location: (path === '/' ? '/demo/bridger/' : path + '/') + url.search });
        return response.end();
      }
      const asset = path.endsWith('/') ? path + 'index.html' : path;
      const file = resolve(root, '.' + asset);
      const eligible = ['bridger', 'julie-portal'].some(demo => file.startsWith(resolve(root, 'demo', demo) + sep));
      const type = contentTypes[extname(file)];
      if (!eligible || !type || asset.split('/').some(part => part.startsWith('.'))) {
        return respond(response, 404, 'text/plain', 'Page unavailable.');
      }
      let body = await readFile(file);
      if (extname(file) === '.html') {
        body = body.toString()
          .replace('<head>', '<head>\n<meta name="bridger-demo-relay" content="enabled">')
          .replace(/<script src="assets\/rw-analytics\.js" data-product="julie" defer><\/script>/, '');
      }
      return respond(response, 200, type, request.method === 'HEAD' ? undefined : body);
    } catch (error) {
      const missing = ['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code);
      const status = error instanceof URIError ? 400 : (missing ? 404 : 500);
      if (!response.headersSent) respond(response, status, 'text/plain', 'Page unavailable.');
    }
  });
}

if (require.main === module) {
  const host = process.env.BRIDGER_HOST || '127.0.0.1';
  const port = Number(process.env.PORT || 3000);
  createPreviewServer().listen(port, host, () => {
    console.log(`Bridger demo preview on http://${host}:${port}/demo/bridger/`);
  });
}

module.exports = { createPreviewServer };
