const http = require('http');
const fs = require('fs');
const path = require('path');
const { PUBLIC_DIR } = require('./paths');
const { scanGames } = require('./scan-games');
const { renderPage } = require('./render');
const { offlineFiles } = require('./offline');

const PORT = Number(process.env.PORT) || 3001;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload, null, 2));
}

function serveFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }
    // Browsers must ask again each time, so an update shows up on the next visit
    res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-cache' });
    res.end(ext === '.html' ? renderPage(filePath, data.toString('utf8')) : data);
  });
}

const server = http.createServer((req, res) => {
  const requestUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
  let pathname;
  try {
    pathname = decodeURIComponent(requestUrl.pathname);
  } catch (_) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('400 Bad Request');
    return;
  }

  if (pathname === '/api/games') {
    const categories = scanGames();
    const totalGames = categories.reduce((sum, cat) => sum + cat.games.length, 0);
    sendJson(res, 200, { totalGames, categories });
    return;
  }

  if (pathname === '/api/offline') {
    sendJson(res, 200, offlineFiles());
    return;
  }

  if (pathname === '/' || pathname === '/index.html') {
    serveFile(res, path.join(PUBLIC_DIR, 'index.html'));
    return;
  }

  // Safely serve files inside public/ only (e.g. /games/<category>/<file>.html)
  const resolvedPath = path.normalize(path.join(PUBLIC_DIR, pathname));
  const relative = path.relative(PUBLIC_DIR, resolvedPath);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('403 Forbidden');
    return;
  }

  fs.stat(resolvedPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }
    serveFile(res, resolvedPath);
  });
});

server.listen(PORT, () => {
  const categories = scanGames();
  const totalGames = categories.reduce((sum, cat) => sum + cat.games.length, 0);
  console.log(`IQ Games server is running at http://localhost:${PORT}`);
  console.log(`Loaded ${totalGames} games across ${categories.length} categories.`);
});
