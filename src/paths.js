const path = require('path');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

module.exports = {
  PUBLIC_DIR,
  GAMES_DIR: path.join(PUBLIC_DIR, 'games'),
  BUBBLES_DIR: path.join(PUBLIC_DIR, 'assets', 'bubbles'),
};
