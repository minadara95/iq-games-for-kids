const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3001;
const ROOT_DIR = __dirname;
const GAMES_DIR = path.join(ROOT_DIR, 'games');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

const CATEGORY_META = {
  arcade: {
    label: 'Arcade',
    emoji: '🕹️',
    description: 'Classic action games reimagined in colorful 3D worlds with levels and goals.',
  },
  racing: {
    label: 'Racing',
    emoji: '🏎️',
    description: 'Drive, dodge dinosaurs, and collect golden stars on colorful 3D tracks.',
  },
  sports: {
    label: 'Sports',
    emoji: '⚽',
    description: 'Fun 3D fishing, football, and golf challenges for young champions.',
  },
  exploration: {
    label: 'Exploration',
    emoji: '🌍',
    description: 'Peaceful open worlds in the sky, under the ocean, and across sunny hills.',
  },
  creative: {
    label: 'Creative',
    emoji: '🎨',
    description: 'Build, bake, frost, and decorate colorful 3D creations your own way.',
  },
  learning: {
    label: 'Learning',
    emoji: '🧠',
    description: 'Interactive 3D toys and puzzles that build curiosity and spatial thinking.',
  },
};

const GAME_META = {
  'wonder_snake_3d.html': {
    emoji: '🐍',
    description: 'Eat fruits and golden stars, dodge obstacles, and reach the Rainbow Portal across 6 3D levels.',
  },
  '3d_map_goaround.html': {
    emoji: '🚗',
    description: 'Roam freely in 360°, drive a Turbo Kart, jump around, and collect 50 stars across 3 voxel worlds.',
  },
  'racing.html': {
    emoji: '🏁',
    description: 'Switch lanes, dodge friendly dinosaurs, and race to collect 50 golden stars.',
  },
  'wonder_fishing_3d.html': {
    emoji: '🎣',
    description: 'Cast your line, hook rare fish, fill your Dex, and conquer scenic fishing coves.',
  },
  'wonder_football_3d.html': {
    emoji: '⚽',
    description: 'Aim your kick power and arc to score goals across fun 3D stadium levels.',
  },
  'wonder_golf_3d.html': {
    emoji: '⛳',
    description: 'Drag to aim and putt across colorful mini-golf courses with smooth 3D physics.',
  },
  'sky_wonder_world.html': {
    emoji: '🦋',
    description: 'Soar above the clouds with butterflies, eagles, and hot air balloons while collecting stars.',
  },
  'underwater_wonder_world.html': {
    emoji: '🐬',
    description: 'Dive into a vibrant coral reef with whales, dolphins, and crabs to gather golden starfish.',
  },
  'wonder_world_sandbox.html': {
    emoji: '🌳',
    description: 'Wander a peaceful living world, climb rolling hills, splash by the lake, and meet animals.',
  },
  'wonder_bakery_3d.html': {
    emoji: '🎂',
    description: 'Bake rising 3D cakes, swirl creamy frosting, tap to place toppings, and fulfill 5 bakery orders.',
  },
  'wonder_bot_3d.html': {
    emoji: '🤖',
    description: 'Snap together legs, cores, arms, and heads with bouncy 3D physics to complete 5 robot blueprints.',
  },
  'explore_3d_shapes.html': {
    emoji: '🧊',
    description: 'Spin, unfold, and explore 3D geometry shapes with faces, edges, vertices, and sound.',
  },
};

function formatTitleFromFilename(filename) {
  return filename
    .replace(/\.html$/i, '')
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => (part.toLowerCase() === '3d' ? '3D' : part.charAt(0).toUpperCase() + part.slice(1)))
    .join(' ');
}

function extractHtmlTitle(filePath, fallback) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const match = content.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (match && match[1]) {
      return match[1].replace(/\s+/g, ' ').replace(/&amp;/g, '&').trim();
    }
  } catch (_) {
    // Ignore read errors and fall back to filename
  }
  return fallback;
}

function scanGames() {
  const categories = [];
  if (!fs.existsSync(GAMES_DIR)) return categories;

  const entries = fs.readdirSync(GAMES_DIR, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const categoryId = entry.name;
    const categoryDir = path.join(GAMES_DIR, categoryId);
    const meta = CATEGORY_META[categoryId] || {
      label: formatTitleFromFilename(categoryId),
      emoji: '🎮',
      description: 'Fun interactive browser games.',
    };

    const htmlFiles = fs
      .readdirSync(categoryDir, { withFileTypes: true })
      .filter((f) => f.isFile() && f.name.toLowerCase().endsWith('.html'))
      .map((f) => f.name)
      .sort();

    const games = htmlFiles.map((fileName) => {
      const fullPath = path.join(categoryDir, fileName);
      const custom = GAME_META[fileName] || {};
      const title = extractHtmlTitle(fullPath, formatTitleFromFilename(fileName));

      return {
        id: `${categoryId}/${fileName}`,
        title,
        fileName,
        category: categoryId,
        categoryLabel: meta.label,
        emoji: custom.emoji || meta.emoji,
        description: custom.description || 'Tap play to jump straight into this 3D game.',
        url: `/games/${encodeURIComponent(categoryId)}/${encodeURIComponent(fileName)}`,
      };
    });

    if (games.length > 0) {
      categories.push({
        id: categoryId,
        label: meta.label,
        emoji: meta.emoji,
        description: meta.description,
        games,
      });
    }
  }

  const order = Object.keys(CATEGORY_META);
  categories.sort((a, b) => {
    const ai = order.indexOf(a.id);
    const bi = order.indexOf(b.id);
    if (ai === -1 && bi === -1) return a.label.localeCompare(b.label);
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  return categories;
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload, null, 2));
}

const HOME_BUTTON_SNIPPET = `
<!-- IQ Games Hub - Always-on HOME Button -->
<style>
  #iq-home-btn {
    position: fixed;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 2147483647;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 14px;
    border-radius: 999px;
    border: 2.5px solid #0f172a;
    background: rgba(255, 255, 255, 0.94);
    color: #0f172a;
    font-family: 'Fredoka', system-ui, -apple-system, sans-serif;
    font-size: 13px;
    font-weight: 700;
    line-height: 1;
    letter-spacing: 0.03em;
    text-decoration: none;
    box-shadow: 0 3px 0 #0f172a;
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    cursor: pointer;
    transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.12s ease;
  }
  #iq-home-btn:hover {
    background: #fde047;
    transform: translateX(-50%) translateY(-1px);
    box-shadow: 0 4px 0 #0f172a;
  }
  #iq-home-btn:active {
    transform: translateX(-50%) translateY(2px);
    box-shadow: 0 1px 0 #0f172a;
  }
</style>
<a id="iq-home-btn" href="/" aria-label="Back to Home" title="Back to Home">
  <span aria-hidden="true">🏠</span>
  <span>HOME</span>
</a>
`;

const FAVICON_TAGS = `
  <link rel="icon" type="image/x-icon" href="/favicon.ico" />
  <link rel="icon" type="image/png" sizes="64x64" href="/favicon.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
`;

function injectFavicon(html) {
  if (html.includes('/favicon.png')) return html;
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, `${FAVICON_TAGS}</head>`);
  }
  return FAVICON_TAGS + html;
}

function injectHomeButton(html) {
  if (html.includes('id="iq-home-btn"')) return html;
  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${HOME_BUTTON_SNIPPET}</body>`);
  }
  return html + HOME_BUTTON_SNIPPET;
}

function serveFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const isGameHtml =
    ext === '.html' &&
    !path.relative(GAMES_DIR, filePath).startsWith('..') &&
    !path.isAbsolute(path.relative(GAMES_DIR, filePath));

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    if (isGameHtml) {
      res.end(injectHomeButton(injectFavicon(data.toString('utf8'))));
      return;
    }
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const requestUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(requestUrl.pathname);

  if (pathname === '/api/games') {
    const categories = scanGames();
    const totalGames = categories.reduce((sum, cat) => sum + cat.games.length, 0);
    sendJson(res, 200, { totalGames, categories });
    return;
  }

  if (pathname === '/' || pathname === '/index.html') {
    serveFile(res, path.join(ROOT_DIR, 'index.html'));
    return;
  }

  // Safely serve files inside the workspace root (e.g. /games/<category>/<file>.html)
  const resolvedPath = path.normalize(path.join(ROOT_DIR, pathname));
  const relative = path.relative(ROOT_DIR, resolvedPath);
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
