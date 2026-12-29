const path = require('path');
const { GAMES_DIR } = require('./paths');
const { describeGame } = require('./scan-games');
const { injectGameUi } = require('./inject');
const { versionAssets } = require('./version');

// The HTML exactly as the browser receives it
function renderPage(filePath, source) {
  const inGames = path.relative(GAMES_DIR, filePath);
  if (inGames.startsWith('..') || path.isAbsolute(inGames)) return versionAssets(source);
  const { id, name, art, ui } = describeGame(path.basename(path.dirname(filePath)), path.basename(filePath));
  return versionAssets(injectGameUi(source, { id, name, art, ui }));
}

module.exports = { renderPage };
