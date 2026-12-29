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
  learning: {
    label: 'Learning',
    emoji: '🧠',
    description: 'Interactive 3D toys and puzzles that build curiosity and spatial thinking.',
  },
};

const GAME_META = {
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

function serveFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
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
