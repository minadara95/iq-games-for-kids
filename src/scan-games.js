const fs = require('fs');
const path = require('path');
const { CATEGORY_META, GAME_META } = require('./catalog');
const { GAMES_DIR, BUBBLES_DIR } = require('./paths');
const { versioned } = require('./version');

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

function categoryMeta(categoryId) {
  return CATEGORY_META[categoryId] || {
    label: formatTitleFromFilename(categoryId),
    emoji: '🎮',
    description: 'Fun interactive browser games.',
  };
}

function describeGame(categoryId, fileName) {
  const meta = categoryMeta(categoryId);
  const custom = GAME_META[fileName] || {};
  const title = extractHtmlTitle(path.join(GAMES_DIR, categoryId, fileName), formatTitleFromFilename(fileName));
  const artFile = `${path.parse(fileName).name}.svg`;
  const hasArt = fs.existsSync(path.join(BUBBLES_DIR, artFile));

  return {
    id: `${categoryId}/${fileName}`,
    name: custom.name || title,
    title,
    fileName,
    category: categoryId,
    categoryLabel: meta.label,
    emoji: custom.emoji || meta.emoji,
    description: custom.description || 'Tap play to jump straight into this 3D game.',
    // Animated picture for the bubble and start screen; null falls back to the emoji
    art: hasArt ? versioned(`/assets/bubbles/${encodeURIComponent(artFile)}`) : null,
    ui: custom.ui || {},
    url: `/games/${encodeURIComponent(categoryId)}/${encodeURIComponent(fileName)}`,
  };
}

function scanGames() {
  const categories = [];
  if (!fs.existsSync(GAMES_DIR)) return categories;

  const entries = fs.readdirSync(GAMES_DIR, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const categoryId = entry.name;
    const categoryDir = path.join(GAMES_DIR, categoryId);
    const meta = categoryMeta(categoryId);

    const htmlFiles = fs
      .readdirSync(categoryDir, { withFileTypes: true })
      .filter((f) => f.isFile() && f.name.toLowerCase().endsWith('.html'))
      .map((f) => f.name)
      .sort();

    const games = htmlFiles.map((fileName) => describeGame(categoryId, fileName));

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

module.exports = { scanGames, describeGame };
