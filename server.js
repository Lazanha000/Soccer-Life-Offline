const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const HOST = '0.0.0.0';
const DIST_DIR = path.resolve(__dirname, 'dist');
const WWW_DIR = path.resolve(__dirname, 'www');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.mp3': 'audio/mpeg',
  '.txt': 'text/plain; charset=utf-8',
};

function safeResolve(baseDir, reqPath) {
  const clean = reqPath.split('?')[0].split('#')[0];
  let rel = decodeURIComponent(clean).replace(/^\/+/, '');
  if (!rel) rel = 'index.html';
  const resolved = path.resolve(baseDir, rel);
  if (!resolved.startsWith(baseDir + path.sep) && resolved !== baseDir) {
    return null;
  }
  return resolved;
}

const server = http.createServer((req, res) => {
  const urlPath = req.url || '/';
  let filePath = safeResolve(DIST_DIR, urlPath);
  if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    const fallback = safeResolve(WWW_DIR, urlPath);
    if (fallback && fs.existsSync(fallback) && !fs.statSync(fallback).isDirectory()) {
      filePath = fallback;
    } else if (urlPath === '/' || !path.extname(urlPath.split('?')[0])) {
      filePath = path.join(DIST_DIR, 'index.html');
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`Soccer Life server listening on http://${HOST}:${PORT}`);
});
