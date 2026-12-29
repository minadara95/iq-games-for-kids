(() => {
  const list = document.getElementById('bubbles');
  const oops = document.getElementById('oops');
  const dice = document.getElementById('dice');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SOUND_KEY = 'iq_home_sound_on';
  const HOLD_MS = 450;

  // ---------- Sound ----------
  let soundOn = IQ.store.get(SOUND_KEY, true);
  let audio;

  function playPop() {
    if (!soundOn) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      const t = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(980, t + 0.09);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    } catch (_) {
      // No audio support: the pop is still visible
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    IQ.addToggle('Sound', soundOn, (on) => {
      soundOn = on;
      IQ.store.set(SOUND_KEY, on);
      playPop();
    });
    addOffline();
    addReset();
  });

  // A row of small buttons in the settings panel; the label doubles as the status line
  function toolRow(label, ...buttons) {
    const box = document.createElement('div');
    box.className = 'row-tools';
    box.append(...buttons);
    const text = IQ.addRow(label, box).firstChild;
    text.setAttribute('role', 'status');
    return text;
  }
  function toolButton(cls, text, label) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = text;
    b.setAttribute('aria-label', label);
    return b;
  }

  // ---------- Play offline ----------
  async function addOffline() {
    const { offline } = IQ;
    if (!offline.available) return;
    const get = toolButton('', '⬇️', 'Save all games for offline play');
    const text = toolRow('Play offline', get);
    // In a Safari tab the iPad may clear saved pages; the Home Screen app keeps its own copy
    const ready = navigator.standalone === false
      ? 'Saved ✓ For trips: Share, Add to Home Screen, then open it once'
      : 'Ready to play offline ✓';

    async function save() {
      get.disabled = true;
      try {
        await offline.save((part) => { text.textContent = `Saving ${Math.floor(part * 100)}%`; });
        text.textContent = ready;
      } catch (_) {
        text.textContent = (await offline.isSaved().catch(() => false)) ? ready : 'Not saved. Check the internet';
      }
      get.disabled = false;
    }
    get.addEventListener('click', save);
    // The Home Screen app saves itself, and a saved copy keeps itself up to date
    if (offline.installed || (await offline.isSaved().catch(() => false))) save();
  }

  // ---------- Start over: tap, then hold, so a child cannot erase everything by accident ----------
  const ERASE_HOLD_MS = 2000;
  function addReset() {
    const ask = toolButton('', '🗑️', 'Erase all progress');
    const cancel = toolButton('', '↩️', 'Keep progress');
    const erase = toolButton('reset-hold', 'Hold', 'Hold two seconds to erase all progress');
    const text = toolRow('Erase all progress', ask, cancel, erase);

    const show = (asking, message = 'Erase all progress') => {
      text.textContent = message;
      ask.hidden = asking;
      cancel.hidden = erase.hidden = !asking;
    };
    let timer;
    const letGo = () => {
      clearTimeout(timer);
      erase.classList.remove('holding');
    };
    const finish = () => {
      letGo();
      IQ.resetProgress();
      showStars();
      playPop();
      show(false, 'All erased ✓');
      ask.focus({ preventScroll: true });
    };
    ask.addEventListener('click', () => {
      show(true, 'Erase stars and levels?');
      cancel.focus({ preventScroll: true });
    });
    cancel.addEventListener('click', () => {
      show(false);
      ask.focus({ preventScroll: true });
    });
    erase.addEventListener('pointerdown', (event) => {
      if (event.button) return;
      erase.classList.add('holding');
      timer = setTimeout(finish, ERASE_HOLD_MS);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((type) => erase.addEventListener(type, letGo));
    erase.addEventListener('contextmenu', (event) => event.preventDefault());
    // Keyboards and screen readers cannot hold; the question before it is their safeguard
    erase.addEventListener('click', (event) => { if (event.detail === 0) finish(); });
    document.getElementById('iq-gear').addEventListener('click', () => { letGo(); show(false); });
    show(false);
  }

  // ---------- Bubbles ----------
  function splash(ball) {
    const box = ball.getBoundingClientRect();
    const rim = getComputedStyle(ball).getPropertyValue('--rim');
    const count = 12;
    for (let i = 0; i < count; i++) {
      const drop = document.createElement('i');
      drop.className = 'drop';
      drop.style.setProperty('--rim', rim);
      drop.style.left = `${box.left + box.width / 2}px`;
      drop.style.top = `${box.top + box.height / 2}px`;
      document.body.appendChild(drop);
      const angle = (i / count) * Math.PI * 2;
      const at = (r, s) => `translate(${Math.cos(angle) * r}px, ${Math.sin(angle) * r}px) scale(${s})`;
      drop.animate([{ transform: at(box.width * 0.4, 1) }, { transform: at(box.width * 0.85, 0) }], {
        duration: 420,
        easing: 'ease-out',
        fill: 'forwards',
      }).onfinish = () => drop.remove();
    }
  }

  function openGame(event) {
    const link = event.currentTarget;
    // Let the browser handle "open in new tab" and similar
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (list.querySelector('.popped')) {
      event.preventDefault();
      return;
    }
    playPop();
    if (calm.matches) return;
    event.preventDefault();
    link.classList.add('popped');
    splash(link.querySelector('.ball'));
    setTimeout(() => { window.location.href = link.href; }, 360);
  }

  // Holding a bubble says its name, for children who cannot read yet
  function sayNameOnHold(link, name) {
    let timer;
    let spoke = false;
    const stop = () => clearTimeout(timer);
    link.addEventListener('pointerdown', () => {
      spoke = false;
      timer = setTimeout(() => {
        spoke = true;
        link.classList.add('talking');
        if (soundOn) IQ.speak(name);
      }, HOLD_MS);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((type) =>
      link.addEventListener(type, () => {
        stop();
        link.classList.remove('talking');
      })
    );
    // Touch browsers open a link menu on long press; that would hide the bubble
    link.addEventListener('contextmenu', (event) => {
      if (event.pointerType !== 'mouse') event.preventDefault();
    });
    // Letting go after hearing the name should not also open the game
    link.addEventListener('click', (event) => {
      if (!spoke) return;
      spoke = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    });
  }

  function showStars() {
    list.querySelectorAll('.bubble').forEach((link) => {
      const { id, name, description } = link.game;
      const count = IQ.starsFor(id);
      link.querySelector('.stars').innerHTML = count ? IQ.starRow(count) : '';
      link.setAttribute('aria-label', `${name}${count ? `, ${count} of 3 stars` : ''}: ${description}`);
    });
  }

  function makeBubble(game, index) {
    const item = document.createElement('li');
    item.className = 'bubble-item';
    item.style.setProperty('--i', index);

    const link = document.createElement('a');
    link.className = `bubble cat-${game.category}`;
    link.href = game.url;
    link.draggable = false;
    link.game = game;
    link.style.setProperty('--n', index % 5);

    const ball = document.createElement('span');
    ball.className = 'ball';
    const art = document.createElement('span');
    art.className = 'art';
    art.setAttribute('aria-hidden', 'true');
    art.textContent = game.emoji;
    const stars = document.createElement('span');
    stars.className = 'stars';
    ball.append(art, stars);

    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = game.name;

    link.append(ball, name);
    sayNameOnHold(link, game.name);
    link.addEventListener('click', openGame);
    item.appendChild(link);
    IQ.loadArt(art, game.art);
    return item;
  }

  // The dice: light runs across the bubbles, slows down, and opens the last one
  let rolling = false;
  function rollDice() {
    const links = [...list.querySelectorAll('.bubble')];
    if (rolling || !links.length) return;
    const winner = links[Math.floor(Math.random() * links.length)];
    if (calm.matches) {
      winner.click();
      return;
    }
    rolling = true;
    dice.classList.add('rolling');
    const hops = 10;
    let hop = 0;
    let current;
    const step = () => {
      const others = links.filter((link) => link !== current);
      current = hop === hops ? winner : others[Math.floor(Math.random() * others.length)];
      links.forEach((link) => link.classList.toggle('lively', link === current));
      if (hop === hops) {
        winner.scrollIntoView({ block: 'center', behavior: 'smooth' });
        setTimeout(() => {
          rolling = false;
          dice.classList.remove('rolling');
          winner.click();
        }, 700);
        return;
      }
      hop += 1;
      setTimeout(step, 70 + hop * 14);
    };
    step();
  }
  dice.addEventListener('click', rollDice);

  // Touch screens have no hover, so bubbles take turns coming alive on their own
  let turn = -1;
  function nextTurn() {
    const links = [...list.querySelectorAll('.bubble')];
    links.forEach((link) => link.classList.remove('lively'));
    if (!links.length || calm.matches || document.hidden || rolling) return;
    const visible = links.filter((link) => {
      const box = link.getBoundingClientRect();
      return box.top >= 0 && box.top + box.width <= window.innerHeight;
    });
    if (!visible.length) return;
    turn = (turn + 5) % visible.length;
    visible[turn].classList.add('lively');
  }

  function fitRows() {
    const root = document.documentElement;
    const cols = Number(getComputedStyle(root).getPropertyValue('--cols')) || 4;
    root.style.setProperty('--rows', Math.max(1, Math.ceil(list.children.length / cols)));
  }

  async function init() {
    oops.hidden = true;
    try {
      const res = await fetch('/api/games');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { categories } = await res.json();
      list.replaceChildren(...categories.flatMap((cat) => cat.games).map(makeBubble));
      showStars();
      fitRows();
    } catch (_) {
      oops.hidden = false;
    }
  }

  document.getElementById('retry').addEventListener('click', init);
  window.addEventListener('resize', fitRows);
  // Coming back with the browser's Back button can restore the page mid-pop
  window.addEventListener('pageshow', () => {
    list.querySelectorAll('.popped').forEach((link) => link.classList.remove('popped'));
    showStars();
  });
  setInterval(nextTurn, 2600);
  init();
})();
