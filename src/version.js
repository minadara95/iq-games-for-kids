const fs = require('fs');
const path = require('path');
const { PUBLIC_DIR } = require('./paths');

// Adds the file's last change to its address (/assets/js/home.js?v=...). Caches between
// the server and the browser, such as Cloudflare, then fetch a changed file at once.
function versioned(url) {
  try {
    const { mtimeMs } = fs.statSync(path.join(PUBLIC_DIR, decodeURIComponent(url)));
    return `${url}?v=${Math.floor(mtimeMs / 1000).toString(36)}`;
  } catch (_) {
    return url;
  }
}

function versionAssets(html) {
  return html.replace(/\b(src|href)="(\/[^"?#]+\.(?:css|js|png|ico|webp))"/g, (_, attribute, url) => `${attribute}="${versioned(url)}"`);
}

module.exports = { versioned, versionAssets };
