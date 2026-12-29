// Added to every game page as it is served, so new games get it for free.
const FAVICON_TAGS = `
  <link rel="icon" type="image/x-icon" href="/favicon.ico" />
  <link rel="icon" type="image/png" sizes="192x192" href="/favicon.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
`;

const HOME_BUTTON = `
<a id="iq-home-btn" class="iq-round" href="/" aria-label="Back to Home">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5L12 4l8.5 7.5M6 10v9.500h12V10" fill="#ffd23f" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 19.500v-5h4v5" fill="#fff" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>
</a>
`;

function headTags(game) {
  // "<" is escaped so no value can close the script tag
  const data = JSON.stringify(game).replace(/</g, '\\u003c');
  return `${FAVICON_TAGS}
  <link rel="stylesheet" href="/assets/css/iq-ui.css" />
  <link rel="stylesheet" href="/assets/css/bubble-motion.css" />
  <script>window.IQ_GAME = ${data};</script>
  <script src="/assets/js/iq-ui.js"></script>
`;
}

function insertBefore(html, closingTag, addition) {
  const at = html.toLowerCase().lastIndexOf(closingTag);
  return at === -1 ? html + addition : html.slice(0, at) + addition + html.slice(at);
}

function injectGameUi(html, game) {
  const headEnd = html.search(/<\/head>/i);
  const withHead =
    headEnd === -1 ? headTags(game) + html : html.slice(0, headEnd) + headTags(game) + html.slice(headEnd);
  return insertBefore(withHead, '</body>', HOME_BUTTON);
}

module.exports = { injectGameUi };
