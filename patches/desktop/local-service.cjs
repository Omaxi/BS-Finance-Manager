'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const Database = require('better-sqlite3');

const HOST = '127.0.0.1';
const PORT = 43127;
const APP_ROOT = path.resolve(__dirname, '..');
const DATA_DIR = process.env.BSFM_DATA_DIR || path.join(os.homedir(), 'Documents', 'BlackStone-Finance-Manager');
const DB_PATH = path.join(DATA_DIR, 'blackstone.db');
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('synchronous = FULL');
db.pragma('foreign_keys = ON');
db.exec(`
  CREATE TABLE IF NOT EXISTS app_storage (
    storage_key TEXT PRIMARY KEY,
    storage_value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );
  CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );
  INSERT OR IGNORE INTO schema_migrations(version) VALUES (1);
`);
const readItem = db.prepare('SELECT storage_value FROM app_storage WHERE storage_key = ?');
const writeItem = db.prepare(`INSERT INTO app_storage(storage_key, storage_value, updated_at)
 VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
 ON CONFLICT(storage_key) DO UPDATE SET storage_value=excluded.storage_value, updated_at=excluded.updated_at`);
const deleteItem = db.prepare('DELETE FROM app_storage WHERE storage_key = ?');

function send(res, status, data, type) {
  const body = type && !type.startsWith('application/json') ? data : JSON.stringify(data);
  res.writeHead(status, {'Content-Type': type || 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body), 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer'});
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) { reject(new Error('Request too large')); req.destroy(); }
    });
    req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch (_) { reject(new Error('Invalid JSON')); } });
    req.on('error', reject);
  });
}
function mime(file) {
  return ({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
    '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
    '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml',
    '.ico':'image/x-icon','.webp':'image/webp','.woff2':'font/woff2'})[path.extname(file).toLowerCase()] || 'application/octet-stream';
}
const server = http.createServer(async (req, res) => {
  try {
    const host = String(req.headers.host || '').toLowerCase();
    if (host !== `${HOST}:${PORT}` && host !== HOST) return send(res, 403, {error:'Invalid local host'});
    const url = new URL(req.url, `http://${HOST}:${PORT}`);
    if (url.pathname === '/api/health' && req.method === 'GET')
      return send(res, 200, {ok:true, storage:'sqlite', database:DB_PATH});
    if (url.pathname === '/api/storage/get' && req.method === 'GET') {
      const key = url.searchParams.get('key');
      if (!key) return send(res, 400, {error:'Storage key required'});
      const row = readItem.get(key);
      return send(res, 200, {value:row ? row.storage_value : null});
    }
    if (url.pathname === '/api/storage/item' && req.method === 'PUT') {
      const body = await readBody(req);
      if (typeof body.key !== 'string' || !body.key || typeof body.value !== 'string')
        return send(res, 400, {error:'Valid key and value required'});
      writeItem.run(body.key, body.value);
      return send(res, 200, {ok:true});
    }
    if (url.pathname === '/api/storage/item' && req.method === 'DELETE') {
      const key = url.searchParams.get('key');
      if (!key) return send(res, 400, {error:'Storage key required'});
      deleteItem.run(key);
      return send(res, 200, {ok:true});
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, {error:'Method not allowed'});
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/index.html';
    const filePath = path.resolve(APP_ROOT, '.' + pathname);
    // Normalize with the platform's path separator before applying the allow-list.
    // Windows returns backslashes from path.relative(); POSIX returns forward slashes.
    const relative = path.relative(APP_ROOT, filePath).split(path.sep).join('/');
    const publicFile = relative === 'index.html' || relative.startsWith('js/') || relative.startsWith('css/');
    if (!publicFile) return send(res, 403, {error:'Forbidden path'});
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return send(res,404,{error:'Not found'});
    const body = fs.readFileSync(filePath);
    res.writeHead(200, {'Content-Type':mime(filePath),'Content-Length':body.length,
      'Cache-Control':filePath.endsWith('.html')?'no-cache':'public, max-age=3600','X-Content-Type-Options':'nosniff'});
    if (req.method === 'HEAD') return res.end();
    res.end(body);
  } catch (error) {
    console.error('SQLite service error:', error);
    if (!res.headersSent) send(res,500,{error:'Local database service error'});
    else res.end();
  }
});
server.listen(PORT, HOST, () => console.log(`SQLite service: http://${HOST}:${PORT}\nDatabase: ${DB_PATH}`));
function shutdown() {
  try { db.pragma('wal_checkpoint(TRUNCATE)'); } catch (_) {}
  try { db.close(); } catch (_) {}
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
