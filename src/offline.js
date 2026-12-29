const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { PUBLIC_DIR } = require('./paths');
const { renderPage } = require('./render');
const { scanGames } = require('./scan-games');
const { versioned } = require('./version');

const SKIP = /(^|\/)sw\.js$|\.txt$/;
const revision = (content) => crypto.createHash('sha1').update(content).digest('hex').slice(0, 12);

function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full) : [full];
  });
}

// Everything a device must save to play without internet. Assets come first, so a page
// is never saved before the files it needs.
function offlineFiles() {
  const assets = [];
  const pages = [];
  for (const file of listFiles(PUBLIC_DIR)) {
    const url = `/${path.relative(PUBLIC_DIR, file).split(path.sep).map(encodeURIComponent).join('/')}`;
    if (SKIP.test(url)) continue;
    if (url.endsWith('.html')) {
      const rev = revision(renderPage(file, fs.readFileSync(file, 'utf8')));
      pages.push({ url: url === '/index.html' ? '/' : url, rev });
    } else {
      const address = versioned(url);
      assets.push({ url: address, rev: address });
    }
  }
  pages.push({ url: '/api/games', rev: revision(JSON.stringify(scanGames())) });
  return { worker: versioned('/sw.js'), files: [...assets, ...pages] };
}

module.exports = { offlineFiles };
