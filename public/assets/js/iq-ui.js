// Shared layer for the home page and every game (injected by src/inject.js).
// Gives games: window.IQ.progress(), window.IQ.calm, the settings panel,
// gesture demos, start-screen pictures and the eye-break reminder.
(() => {
  const GAME = window.IQ_GAME || null;
  const PROGRESS_KEY = 'iq_progress';
  const BREAK_KEY = 'iq_eye_break';
  const PLAYED_KEY = 'iq_played';
  const BREAK_AFTER_MS = 20 * 60 * 1000;
  const BREAK_SECONDS = 20;
  const calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  const store = {
    get(key, fallback) {
      try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
      } catch (_) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (_) {
        // Storage can be blocked; the game still works, it just forgets
      }
    },
  };

  // Starts every game over. Sound and rest settings stay, and so do things the child made
  const KEEP = ['iq_home_sound_on', 'iq_kit_sound', BREAK_KEY, PLAYED_KEY, 'iq_racing_vehicle', 'iq_critter_path', 'iq_critter_story'];
  function resetProgress() {
    try {
      Object.keys(localStorage)
        .filter((key) => /^(iq|wonder)_/.test(key) && !KEEP.includes(key))
        .forEach((key) => localStorage.removeItem(key));
    } catch (_) {
      // Storage is blocked, so there is nothing saved to erase
    }
  }

  // ---------- Pausing: every game draws through requestAnimationFrame ----------
  const nativeRaf = window.requestAnimationFrame.bind(window);
  const holders = new Set();
  let waiting = [];
  window.requestAnimationFrame = (callback) =>
    nativeRaf((time) => (holders.size ? waiting.push(callback) : callback(time)));

  function pause(who) {
    holders.add(who);
  }
  function resume(who) {
    holders.delete(who);
    if (holders.size) return;
    const callbacks = waiting;
    waiting = [];
    callbacks.forEach((callback) => nativeRaf(callback));
  }
  // Keep keys away from the game while it is paused, but let the panel use them.
  // keyup must still reach the game, or a held arrow key would stay "pressed".
  window.addEventListener('keydown', (event) => {
    if (!holders.size) return;
    if (event.key === 'Escape' && holders.has('panel')) closePanel();
    event.stopImmediatePropagation();
  }, true);

  // ---------- Stars ----------
  const readProgress = () => store.get(PROGRESS_KEY, {});

  function starsFor(id) {
    const saved = readProgress()[id];
    if (!saved || !(saved.best > 0)) return 0;
    if (saved.best >= saved.max) return 3;
    return saved.best * 2 >= saved.max ? 2 : 1;
  }

  // Games call this with what the child has reached so far; only the best is kept
  function progress(value, max) {
    if (!GAME || !(max > 0)) return;
    const all = readProgress();
    const best = Math.max(all[GAME.id]?.best || 0, Math.min(max, Number(value) || 0));
    all[GAME.id] = { best, max };
    store.set(PROGRESS_KEY, all);
    showBest();
  }

  const starRow = (count) =>
    [0, 1, 2]
      .map((i) => `<svg viewBox="0 0 24 24" class="${i < count ? 'won' : ''}"><path d="M12 2.800l2.9 5.9 6.5.9-4.7 4.6 1.1 6.500L12 17.600l-5.8 3.1 1.1-6.500L2.6 9.600l6.5-.900Z"/></svg>`)
      .join('');

  function showBest() {
    const count = GAME ? starsFor(GAME.id) : 0;
    document.querySelectorAll('.iq-best').forEach((el) => {
      el.innerHTML = count ? starRow(count) : '';
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', `${count} of 3 stars`);
      el.hidden = !count;
    });
  }

  // ---------- Pictures ----------
  async function loadArt(holder, url) {
    if (!url) return;
    try {
      const res = await fetch(url);
      // Inlined (not <img>) so bubble-motion.css can animate the parts
      if (res.ok) holder.innerHTML = await res.text();
    } catch (_) {
      // Keep whatever the holder already shows
    }
  }

  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.200v13.600a1 1 0 0 0 1.5.900l11-6.800a1 1 0 0 0 0-1.800l-11-6.800A1 1 0 0 0 8 5.200Z" fill="currentColor"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="12" cy="12" r="5.5" stroke-width="3.6"/><path stroke-width="3.4" d="M12 3v1.500M12 19.500V21M3 12h1.500M19.5 12H21M5.6 5.600l1.1 1.100M17.3 17.300l1.1 1.100M5.6 18.400l1.1-1.100M17.3 6.700l1.1-1.1"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  };

  // ---------- Gesture demos: a gloved hand shows what to do ----------
  const HAND =
    '<path d="M12 40C4 34-1 26 3 22.500c3-2.5 6 .5 9 4V6.500a4.5 4.5 0 0 1 9 0V19a4.2 4.2 0 0 1 7.5-1.500A4.2 4.2 0 0 1 36 20c4 0 5 3 5 6 0 9-3 18-13 18-7 0-11-.5-16-4Z" transform="translate(-16 -3)" fill="#fff" stroke="#17305c" stroke-width="3" stroke-linejoin="round"/>';
  const hand = (cls, x, y) => `<g transform="translate(${x} ${y})"><g class="${cls}">${HAND}</g></g>`;
  const arrow = (d) => `<path d="${d}" fill="none" stroke="#2f8df0" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
  const GESTURES = {
    tap: ['Tap', `<circle class="g-ring" cx="60" cy="40" r="20" fill="none" stroke="#ffb400" stroke-width="6"/>${hand('g-tap', 60, 42)}`],
    swipe: ['Swipe', `${arrow('M60 8v12M54 13l6-6 6 6M60 88V76M54 83l6 6 6-6M12 46h12M17 40l-6 6 6 6M108 46H96M103 40l6 6-6 6')}${hand('g-swipe', 60, 40)}`],
    side: ['Swipe left and right', `${arrow('M34 26H14M21 18l-8 8 8 8M86 26h20M99 18l8 8-8 8')}${hand('g-side', 60, 38)}`],
    stick: ['Press anywhere and drag', `${arrow('M60 14V4M54 10l6-6 6 6M60 82v10M54 86l6 6 6-6M26 48H14M20 42l-6 6 6 6M94 48h12M100 42l6 6-6 6')}<circle cx="60" cy="48" r="9" fill="#ffd23f"/><g class="g-stick"><g transform="translate(60 48)">${HAND}</g></g>`],
    look: ['Drag to look around', `<path d="M12 40Q60 6 108 40" fill="none" stroke="#2f8df0" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 12"/>${arrow('M12 27v14h14M108 27v14H94')}${hand('g-side', 60, 40)}`],
    drag: ['Drag onto the robot', `<rect x="76" y="12" width="34" height="34" rx="10" fill="none" stroke="#2fc47a" stroke-width="5" stroke-dasharray="8 8"/><g class="g-drag"><rect x="8" y="42" width="30" height="30" rx="9" fill="#ff8a3d" stroke="#17305c" stroke-width="4"/><g transform="translate(24 58)">${HAND}</g></g>`],
    pull: ['Pull back and let go', `<path class="g-aim" d="M60 34V6" stroke="#ffb400" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 11"/><circle class="g-ball" cx="60" cy="42" r="13" fill="#fff" stroke="#17305c" stroke-width="4"/>${hand('g-pull', 60, 44)}`],
  };
  const KEYS = {
    arrows: ['Arrow keys', '<b class="up">▲</b><b>◀</b><b>▼</b><b>▶</b>'],
    sides: ['Left and right arrow keys', '<b>◀</b><b>▶</b>'],
    space: ['Space bar', '<b class="space"></b>'],
  };

  function drawGestures(el) {
    const [gestures, keys] = [el.dataset.gesture || '', el.dataset.keys || ''].map((v) => v.split(' ').filter(Boolean));
    el.innerHTML =
      gestures
        .map((name) => `<svg class="iq-gesture" viewBox="0 0 120 96" role="img" aria-label="${GESTURES[name][0]}">${GESTURES[name][1]}</svg>`)
        .join('') +
      keys.map((name) => `<span class="iq-keys iq-keys-${name}" role="img" aria-label="${KEYS[name][0]}">${KEYS[name][1]}</span>`).join('');
  }

  // Slides the 3D view up so a panel along the bottom never hides the model
  function clearOfPanel(camera, panelEl) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.setViewOffset(w, h, 0, Math.round(panelEl.offsetHeight / 2), w, h);
  }

  // How much further back the camera must be for the model to fit a narrow screen
  const narrowZoom = () => Math.max(1, Math.min(1.8, 1.15 / (window.innerWidth / window.innerHeight)));

  // An unseen stick: wherever the first finger lands is its middle, and dragging away
  // from there steers. A second finger, or the right mouse button, looks around.
  // x is right, y is down, both -1 to 1. Give look(dx, dy) to receive the second finger.
  const STICK_REACH = 48; // pixels of drag for full speed
  const STICK_REST = 7; // a plain tap must not move anyone
  function stick(surface, { when = () => true, look } = {}) {
    const state = { x: 0, y: 0, active: false, reset };
    let mover = null;
    let looker = null;

    function reset() {
      mover = null;
      state.x = state.y = 0;
      state.active = false;
    }

    surface.addEventListener('contextmenu', (event) => event.preventDefault());
    surface.addEventListener('pointerdown', (event) => {
      if (!when()) return;
      const spot = { id: event.pointerId, x: event.clientX, y: event.clientY };
      if (mover || event.button === 2) {
        if (looker || !look) return;
        looker = spot;
      } else {
        mover = spot;
      }
      surface.setPointerCapture(event.pointerId);
    });
    window.addEventListener('pointermove', (event) => {
      if (looker?.id === event.pointerId) {
        look(event.clientX - looker.x, event.clientY - looker.y);
        looker.x = event.clientX;
        looker.y = event.clientY;
      }
      if (mover?.id !== event.pointerId) return;
      let dx = event.clientX - mover.x;
      let dy = event.clientY - mover.y;
      const far = Math.hypot(dx, dy);
      if (far > STICK_REACH) {
        // The middle trails behind the finger, so turning back answers at once
        mover.x += dx * (1 - STICK_REACH / far);
        mover.y += dy * (1 - STICK_REACH / far);
      }
      const power = Math.min(1, Math.max(0, far - STICK_REST) / (STICK_REACH - STICK_REST));
      state.active = power > 0;
      state.x = far ? (dx / far) * power : 0;
      state.y = far ? (dy / far) * power : 0;
    });
    const lift = (event) => {
      if (mover?.id === event.pointerId) reset();
      if (looker?.id === event.pointerId) looker = null;
    };
    window.addEventListener('pointerup', lift);
    window.addEventListener('pointercancel', lift);
    window.addEventListener('blur', () => { reset(); looker = null; });
    return state;
  }

  // How fast a chase camera may swing behind the player. Going sideways or towards the
  // camera must not turn it, or "left" would keep changing and the player walks in circles.
  function followRate(x, y) {
    const size = Math.hypot(x, y);
    return size > 0.06 ? 1.7 * Math.max(0, -y / size) : 1.5;
  }

  // A demo floating over games that start straight away; the first touch dismisses it
  function showHint(gesture) {
    const hint = document.createElement('div');
    hint.className = 'iq-hint';
    hint.dataset.gesture = gesture;
    drawGestures(hint);
    document.body.appendChild(hint);
    window.addEventListener('pointerdown', () => {
      hint.classList.add('gone');
      setTimeout(() => hint.remove(), 400);
    }, { once: true });
  }

  // ---------- Settings panel ----------
  let panel;
  let gear;

  function addRow(label, control) {
    const row = document.createElement('div');
    row.className = 'iq-row';
    const text = document.createElement('span');
    text.textContent = label;
    row.append(text, control);
    panel.querySelector('.iq-rows').appendChild(row);
    return row;
  }

  function addToggle(label, isOn, onChange) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'iq-switch';
    button.setAttribute('role', 'switch');
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-checked', String(isOn));
    button.addEventListener('click', () => {
      const next = button.getAttribute('aria-checked') !== 'true';
      button.setAttribute('aria-checked', String(next));
      onChange(next);
    });
    addRow(label, button);
  }

  function openPanel() {
    pause('panel');
    panel.hidden = false;
    gear.setAttribute('aria-expanded', 'true');
    panel.querySelector('.iq-close').focus({ preventScroll: true });
  }

  function closePanel() {
    if (panel.hidden) return;
    panel.hidden = true;
    gear.setAttribute('aria-expanded', 'false');
    resume('panel');
    gear.focus({ preventScroll: true });
  }

  function buildPanel() {
    gear = document.createElement('button');
    gear.type = 'button';
    gear.id = 'iq-gear';
    gear.className = 'iq-round';
    gear.setAttribute('aria-label', 'Settings');
    gear.setAttribute('aria-expanded', 'false');
    gear.innerHTML = ICON.gear;

    panel = document.createElement('div');
    panel.className = 'iq-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'Settings');
    panel.innerHTML = `<div class="iq-panel-card"><button type="button" class="iq-round iq-close" aria-label="Close">${ICON.close}</button><div class="iq-rows"></div></div>`;
    document.body.append(gear, panel);

    gear.addEventListener('click', openPanel);
    panel.querySelector('.iq-close').addEventListener('click', closePanel);
    panel.addEventListener('click', (event) => {
      if (event.target === panel) closePanel();
    });

    // The game's own buttons are moved, not copied, so their handlers keep working
    for (const [selector, label, closes] of GAME?.ui?.settings || []) {
      const control = document.querySelector(selector);
      if (!control) continue;
      control.classList.remove('hidden');
      if (control.tagName === 'BUTTON') control.setAttribute('aria-label', label);
      addRow(label, control);
      if (closes) control.addEventListener('click', closePanel);
    }
    addToggle('Eye break every 20 min', store.get(BREAK_KEY, false), (on) => {
      store.set(BREAK_KEY, on);
      store.set(PLAYED_KEY, { ms: 0, at: Date.now() });
    });
  }

  // ---------- Eye break: 20 seconds of looking far away after 20 minutes ----------
  const TICK_MS = 5000;

  function showBreak() {
    if (document.querySelector('.iq-break')) return;
    pause('break');
    const screen = document.createElement('div');
    screen.className = 'iq-break';
    screen.setAttribute('role', 'dialog');
    screen.setAttribute('aria-modal', 'true');
    screen.setAttribute('aria-label', 'Time to rest your eyes');
    screen.innerHTML = `
      <svg viewBox="0 0 300 220" aria-hidden="true">
        <circle cx="232" cy="58" r="34" fill="#ffe36e"/>
        <path d="M0 150Q70 70 150 140T300 120V220H0Z" fill="#7fd873"/>
        <g class="b-body"><circle cx="110" cy="130" r="62" fill="#fff" stroke="#17305c" stroke-width="5"/>
          <g class="b-eyes" fill="#17305c"><circle cx="96" cy="120" r="9"/><circle cx="136" cy="120" r="9"/></g>
          <circle cx="82" cy="140" r="9" fill="#ff7c93" opacity=".5"/><circle cx="146" cy="140" r="9" fill="#ff7c93" opacity=".5"/>
          <path d="M102 144q14 14 28 0" fill="none" stroke="#17305c" stroke-width="5" stroke-linecap="round"/></g>
      </svg>
      <div class="b-time" style="--secs:${BREAK_SECONDS}s"><i></i></div>
      <button type="button" class="iq-play" aria-label="Keep playing" disabled>${ICON.play}</button>`;
    document.body.appendChild(screen);
    speak('Look far away!');
    const button = screen.querySelector('button');
    setTimeout(() => {
      button.disabled = false;
      button.focus({ preventScroll: true });
    }, BREAK_SECONDS * 1000);
    button.addEventListener('click', () => {
      store.set(PLAYED_KEY, { ms: 0, at: Date.now() });
      screen.remove();
      resume('break');
    });
  }

  function countPlayTime() {
    if (document.hidden || holders.has('break') || !store.get(BREAK_KEY, false)) return;
    const now = Date.now();
    const played = store.get(PLAYED_KEY, { ms: 0, at: now });
    // Five minutes away from the games already counts as a rest
    const ms = (now - played.at > 5 * 60 * 1000 ? 0 : played.ms) + TICK_MS;
    store.set(PLAYED_KEY, { ms, at: now });
    if (ms >= BREAK_AFTER_MS) showBreak();
  }

  // ---------- Voice ----------
  function speak(text) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const words = new SpeechSynthesisUtterance(text);
    words.lang = 'en-US';
    words.rate = 0.9;
    words.pitch = 1.2;
    window.speechSynthesis.speak(words);
  }

  window.IQ = {
    get calm() { return calmQuery.matches; },
    store, progress, starsFor, starRow, loadArt, speak, addToggle, addRow, resetProgress, ICON, clearOfPanel, narrowZoom, stick, followRate,
  };

  document.addEventListener('DOMContentLoaded', () => {
    buildPanel();
    document.querySelectorAll('[data-gesture]').forEach(drawGestures);
    document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = ICON[el.dataset.icon]; });
    document.querySelectorAll('.iq-art').forEach((el) => loadArt(el, GAME?.art));
    if (GAME?.ui?.hint) showHint(GAME.ui.hint);
    showBest();
    setInterval(countPlayTime, TICK_MS);
  });
})();
