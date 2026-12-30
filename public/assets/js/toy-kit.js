// Building blocks for the puzzle games: a 3D stage, toys, sounds, levels and
// shared mini-games. Needs three.min.js, confetti.js and iq-ui.js (injected).
window.Kit = (() => {
  const T = window.THREE;
  const INK = 0x17305c;
  const COLORS = { red: 0xf2484b, orange: 0xff8a3d, yellow: 0xffd23f, green: 0x3fc97f, blue: 0x35a7f2, purple: 0x9a68f5, pink: 0xff7eb6, white: 0xffffff, brown: 0x9a5b2e, ink: INK };
  const calm = () => Boolean(window.IQ?.calm);

  // ---------- Chance: the same seed always gives the same puzzle ----------
  function random(seed) {
    let a = (seed * 2654435761) >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const int = (n) => Math.floor(next() * n);
    const pick = (list) => list[int(list.length)];
    const shuffle = (list) => {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i--) {
        const j = int(i + 1);
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    };
    return { next, int, pick, shuffle };
  }

  // ---------- Stage ----------
  const canvas = document.createElement('canvas');
  canvas.id = 'kit-canvas';
  document.body.prepend(canvas);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36, 1, 0.1, 400);
  scene.add(new T.HemisphereLight(0xffffff, 0xa9c4e4, 0.66));
  const sun = new T.DirectionalLight(0xfff4d6, 0.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0015;
  scene.add(sun, sun.target);
  const world = new T.Group(); // Everything a level builds; emptied by clear()
  const backdrop = new T.Group(); // Clouds, stays between levels
  scene.add(world, backdrop);

  function sky(top, bottom) {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 256;
    const g = c.getContext('2d');
    const fill = g.createLinearGradient(0, 0, 0, 256);
    fill.addColorStop(0, top);
    fill.addColorStop(1, bottom);
    g.fillStyle = fill;
    g.fillRect(0, 0, 4, 256);
    scene.background = new T.CanvasTexture(c);
  }

  let framing = { w: 6, h: 6, center: [0, 0, 0], pitch: 0.6 };
  // Shows a w-by-h area around `center` inside the part of the screen no panel covers
  function view(w, h, center = [0, 0, 0], pitch = framing.pitch) {
    framing = { w, h, center, pitch };
    refit();
  }
  // A very long lens makes an almost flat picture, for games where near and far may touch
  function lens(fov) {
    camera.fov = fov;
    [camera.near, camera.far] = fov < 10 ? [300, 30000] : [0.1, 400];
    refit();
  }
  function refit() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    let right = 0;
    let bottom = 12;
    const box = tray.getBoundingClientRect();
    if (box.height > 0) {
      if (H <= 480) right = W - box.left + 6;
      else bottom = H - box.top + 8;
    }
    const top = 76;
    const freeW = Math.max(120, W - right);
    const freeH = Math.max(100, H - top - bottom);
    const { w, h, center, pitch } = framing;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const distance = Math.max((h * H) / (2 * tan * freeH), (w * H) / (2 * tan * freeW)) * 1.06 + 0.5;
    const [x, y, z] = center;
    camera.position.set(x, y + Math.sin(pitch) * distance, z + Math.cos(pitch) * distance);
    camera.lookAt(x, y, z);
    camera.setViewOffset(W, H, W / 2 - freeW / 2, H / 2 - (top + freeH / 2), W, H);
    camera.updateMatrixWorld();
    const reach = Math.max(w, h) * 0.85 + 2;
    sun.position.set(x - reach * 0.5, y + reach * 1.6, z + reach * 0.9);
    sun.target.position.set(x, y, z);
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: reach * 5 });
    sun.shadow.camera.updateProjectionMatrix();
    const behind = camera.fov < 10 ? 60 : 0; // With a flat picture the clouds must stay well behind
    backdrop.position.set(x, y - Math.sin(pitch) * behind, z - Math.cos(pitch) * behind);
    backdrop.scale.setScalar(Math.max(w, h) / 8);
  }

  // ---------- Motion. Promises of a cleared level never settle, so its script just stops ----------
  let tweens = [];
  let idlers = [];
  let time = 0;
  const EASE = {
    out: (t) => 1 - (1 - t) ** 3,
    line: (t) => t,
    both: (t) => t * t * (3 - 2 * t),
    back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
    hop: (t) => 4 * t * (1 - t),
  };
  function to(target, props, ms = 300, ease = 'out') {
    // A newer motion takes over; whoever waited for the old one carries on, so nothing can get stuck
    const replaced = tweens.filter((tw) => tw.target === target && Object.keys(props).some((k) => k in tw.props));
    tweens = tweens.filter((tw) => !replaced.includes(tw));
    replaced.forEach((tw) => tw.resolve());
    return new Promise((resolve) => {
      const from = {};
      Object.keys(props).forEach((k) => { from[k] = target[k]; });
      tweens.push({ target, props, from, ms, ease: EASE[ease], at: 0, hop: ease === 'hop', resolve });
    });
  }
  const wait = (ms) => to({ v: 0 }, { v: 1 }, ms, 'line');
  const idle = (fn) => { idlers.push(fn); };
  const grow = (object, size = 1, delay = 0) => {
    object.scale.setScalar(0.001);
    return wait(delay).then(() => to(object.scale, { x: size, y: size, z: size }, 380, 'back'));
  };
  const hop = (object, height = 0.5, ms = 320) => to(object.position, { y: object.position.y + height }, ms, 'hop');
  async function shake(object, size = 0.14) {
    const x = object.position.x;
    for (const step of [-1, 1, -0.6, 0]) await to(object.position, { x: x + size * step }, 70, 'both');
  }

  const clock = new T.Clock();
  function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    time += dt;
    for (const tw of [...tweens]) {
      if (!tweens.includes(tw)) continue;
      tw.at = Math.min(tw.ms, tw.at + dt * 1000);
      const done = tw.at >= tw.ms;
      const t = tw.ease(tw.ms ? tw.at / tw.ms : 1);
      for (const k in tw.props) tw.target[k] = done && !tw.hop ? tw.props[k] : tw.from[k] + (tw.props[k] - tw.from[k]) * t;
      if (done) {
        tweens.splice(tweens.indexOf(tw), 1);
        tw.resolve();
      }
    }
    idlers.forEach((fn) => fn(time, dt));
    backdrop.children.forEach((c) => { c.position.x += dt * c.userData.speed; if (c.position.x > 13) c.position.x = -13; });
    renderer.render(scene, camera);
  }

  function clear() {
    tweens = [];
    idlers = [];
    handlers = {};
    touchables = [];
    held = null;
    while (world.children.length) world.remove(world.children[0]);
  }

  // ---------- Shapes ----------
  const materials = new Map();
  function mat(color, more) {
    if (color?.isMaterial) return color;
    const key = `${color}|${more ? JSON.stringify(more) : ''}`;
    if (!materials.has(key)) materials.set(key, new T.MeshStandardMaterial({ color, roughness: 0.55, ...more }));
    return materials.get(key);
  }
  const geometries = new Map();
  const geo = (key, make) => {
    if (!geometries.has(key)) geometries.set(key, make());
    return geometries.get(key);
  };
  const ball = (r) => geo(`ball${r}`, () => new T.SphereGeometry(r, 22, 16));
  const tube = (top, low, h, sides = 20) => geo(`tube${top},${low},${h},${sides}`, () => new T.CylinderGeometry(top, low, h, sides));
  const cone = (r, h, sides = 20) => geo(`cone${r},${h},${sides}`, () => new T.ConeGeometry(r, h, sides));
  const ring = (r, thick, arc = Math.PI * 2) => geo(`ring${r},${thick},${arc}`, () => new T.TorusGeometry(r, thick, 10, 26, arc));
  function roundShape(w, h, r) {
    const s = new T.Shape();
    const [x, y] = [w / 2, h / 2];
    s.moveTo(-x + r, -y);
    s.lineTo(x - r, -y);
    s.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
    s.lineTo(x, y - r);
    s.absarc(x - r, y - r, r, 0, Math.PI / 2);
    s.lineTo(-x + r, y);
    s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
    s.lineTo(-x, -y + r);
    s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
    return s;
  }
  const box = (w, h, d, r = 0.08) =>
    geo(`box${w},${h},${d},${r}`, () => {
      const g = new T.ExtrudeGeometry(roundShape(w - r * 2, h - r * 2, Math.min(r, (Math.min(w, h) - r * 2) / 2.01)), {
        depth: d - r * 2, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2, curveSegments: 4,
      });
      g.center();
      return g;
    });
  function flat(key, draw, depth = 0.2) {
    return geo(`flat${key},${depth}`, () => {
      const s = new T.Shape();
      draw(s);
      const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
      g.center();
      return g;
    });
  }
  const starGeo = () => flat('star', (s) => {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      const r = i % 2 ? 0.23 : 0.48;
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
  });
  const heartGeo = () => flat('heart', (s) => {
    s.moveTo(0, -0.42);
    s.bezierCurveTo(-0.75, 0.05, -0.42, 0.6, 0, 0.22);
    s.bezierCurveTo(0.42, 0.6, 0.75, 0.05, 0, -0.42);
  });

  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    if (parent) parent.add(g);
    return g;
  }
  function add(parent, geometry, color, at = [0, 0, 0], turn = [0, 0, 0], size = 1) {
    const mesh = new T.Mesh(geometry, mat(color));
    mesh.position.set(...at);
    mesh.rotation.set(...turn);
    if (Array.isArray(size)) mesh.scale.set(...size);
    else mesh.scale.setScalar(size);
    mesh.castShadow = !mesh.material.transparent;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Text and emoji drawn on a flat card that needs no light
  function label(parent, text, size = 1, color = '#17305c', at = [0, 0, 0], turn = [0, 0, 0]) {
    const key = `text${text}|${color}`;
    const texture = geo(key, () => {
      const c = document.createElement('canvas');
      const wide = Math.max(1, String(text).length * 0.62);
      c.width = Math.ceil(128 * wide);
      c.height = 128;
      const g = c.getContext('2d');
      g.font = "700 104px 'Fredoka', system-ui, sans-serif";
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = color;
      g.fillText(text, c.width / 2, 70);
      const tx = new T.CanvasTexture(c);
      tx.minFilter = T.LinearFilter;
      tx.userData = { wide };
      return tx;
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(size * texture.userData.wide, size), new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
    mesh.position.set(...at);
    mesh.rotation.set(...turn);
    parent.add(mesh);
    return mesh;
  }

  function face(parent, x, y, z, s = 1, mood = 'happy') {
    const f = group(parent, x, y, z);
    f.scale.setScalar(s);
    [-1, 1].forEach((side) => {
      add(f, ball(0.085), INK, [side * 0.17, 0, 0], [0, 0, 0], [1, 1.2, 0.6]);
      add(f, ball(0.03), 0xffffff, [side * 0.17 - 0.025, 0.045, 0.05]);
      add(f, ball(0.07), 0xff9fb0, [side * 0.31, -0.13, -0.05], [0, 0, 0], [1, 0.7, 0.4]);
    });
    const smile = add(f, ring(0.09, 0.022, Math.PI), INK, [0, mood === 'happy' ? -0.08 : -0.19, 0], [0, 0, mood === 'happy' ? Math.PI : 0]);
    f.traverse((m) => { m.castShadow = false; });
    f.userData.smile = smile;
    return f;
  }

  // ---------- Toys: about one unit tall, standing on y = 0, looking towards +Z ----------
  function animal(g, color, { ears, belly = 0xffffff, nose, extra } = {}) {
    add(g, ball(0.3), color, [0, 0.28, 0], [0, 0, 0], [1, 0.95, 0.9]);
    add(g, ball(0.2), belly, [0, 0.27, 0.13], [0, 0, 0], [1, 1, 0.8]);
    [-1, 1].forEach((s) => add(g, ball(0.1), color, [s * 0.17, 0.07, 0.16], [0, 0, 0], [1, 0.7, 1.3]));
    const head = group(g, 0, 0.7, 0.03);
    add(head, ball(0.32), color, [0, 0, 0], [0, 0, 0], [1.08, 0.95, 0.95]);
    face(head, 0, 0.03, 0.29, 0.8);
    if (nose) nose(head);
    [-1, 1].forEach((s) => ears && ears(head, s));
    if (extra) extra(g, head);
  }
  const wheels = (g, list, r = 0.13) => list.forEach(([x, z]) => {
    add(g, tube(r, r, 0.1), 0x28324b, [x, r, z], [0, 0, Math.PI / 2]);
    add(g, tube(r * 0.5, r * 0.5, 0.12), 0xffffff, [x, r, z], [0, 0, Math.PI / 2]);
  });
  const leaf = (g, x, y, z = 0) => add(g, ball(0.12), 0x3fae5a, [x, y, z], [0, 0, 0.6], [1.4, 0.5, 0.6]);
  const TOYS = {
    cat: (g, c = 0xffa94d) => animal(g, c, {
      ears: (h, s) => add(h, cone(0.13, 0.26, 4), c, [s * 0.2, 0.31, 0], [0, 0.78, -s * 0.2]),
      extra: (b) => add(b, ring(0.2, 0.05, Math.PI * 1.1), c, [0.36, 0.33, -0.12], [0, 0, -1.4]),
    }),
    dog: (g, c = 0xb9824f) => animal(g, c, {
      ears: (h, s) => add(h, ball(0.13), 0x7a4a24, [s * 0.34, 0.02, 0], [0, 0, s * 0.2], [0.6, 1.5, 0.8]),
      nose: (h) => add(h, ball(0.07), INK, [0, -0.02, 0.34]),
    }),
    rabbit: (g, c = 0xf4f1ff) => animal(g, c, {
      belly: 0xffd3e3,
      ears: (h, s) => {
        add(h, ball(0.1), c, [s * 0.13, 0.48, 0], [0, 0, -s * 0.12], [0.8, 2.7, 0.6]);
        add(h, ball(0.06), 0xffa9c6, [s * 0.13, 0.48, 0.045], [0, 0, -s * 0.12], [0.7, 3.1, 0.4]);
      },
    }),
    bear: (g, c = 0x8a5a36) => animal(g, c, {
      belly: 0xe9c79f,
      ears: (h, s) => add(h, ball(0.12), c, [s * 0.25, 0.26, 0]),
      nose: (h) => add(h, ball(0.11), 0xe9c79f, [0, -0.07, 0.27], [0, 0, 0], [1.2, 0.8, 0.7]),
    }),
    pig: (g, c = 0xffa3c4) => animal(g, c, {
      belly: 0xffc4da,
      ears: (h, s) => add(h, cone(0.11, 0.2, 4), c, [s * 0.22, 0.28, 0.05], [0.4, 0.78, -s * 0.4]),
      nose: (h) => add(h, tube(0.1, 0.1, 0.1), 0xff7eac, [0, -0.04, 0.33], [Math.PI / 2, 0, 0]),
    }),
    frog: (g, c = 0x57c84d) => animal(g, c, {
      belly: 0xe8f9b9,
      ears: (h, s) => { add(h, ball(0.13), c, [s * 0.17, 0.27, 0.08]); add(h, ball(0.07), 0xffffff, [s * 0.17, 0.29, 0.17]); add(h, ball(0.04), INK, [s * 0.17, 0.29, 0.23]); },
    }),
    elephant: (g, c = 0x9db4d6) => animal(g, c, {
      belly: 0xc6d6ec,
      ears: (h, s) => add(h, ball(0.24), c, [s * 0.42, 0.02, -0.05], [0, s * 0.3, 0], [0.9, 1.1, 0.35]),
      nose: (h) => { add(h, tube(0.09, 0.07, 0.3), c, [0, -0.17, 0.35], [0.35, 0, 0]); add(h, ball(0.075), c, [0, -0.32, 0.31]); },
    }),
    chick: (g, c = 0xffd84d) => {
      add(g, ball(0.38), c, [0, 0.42, 0]);
      face(g, 0, 0.52, 0.34, 0.9).userData.smile.visible = false;
      add(g, cone(0.09, 0.18, 4), 0xff8a3d, [0, 0.42, 0.42], [Math.PI / 2, 0, 0]);
      [-1, 1].forEach((s) => { add(g, ball(0.16), 0xffc62e, [s * 0.36, 0.4, 0], [0, 0, s * 0.3], [0.4, 1, 0.9]); add(g, ball(0.09), 0xff8a3d, [s * 0.14, 0.04, 0.1], [0, 0, 0], [1, 0.4, 1.5]); });
      [-0.4, 0, 0.4].forEach((a) => add(g, cone(0.04, 0.2, 6), 0xffc62e, [Math.sin(a) * -0.16, 0.86, 0], [0, 0, a]));
    },
    fish: (g, c = 0x35a7f2) => {
      add(g, ball(0.34), c, [0.06, 0.45, 0], [0, 0, 0], [1.2, 0.9, 0.55]);
      add(g, cone(0.24, 0.32, 4), 0xffd23f, [-0.44, 0.45, 0], [0, 0, -Math.PI / 2], [1.2, 1, 0.4]);
      add(g, cone(0.13, 0.24, 4), 0xffd23f, [0, 0.8, 0], [0, 0, 0.5], [1, 1, 0.4]);
      add(g, ball(0.075), 0xffffff, [0.24, 0.53, 0.14]);
      add(g, ball(0.04), INK, [0.27, 0.53, 0.2]);
      [0.02, -0.14].forEach((x) => add(g, tube(0.03, 0.03, 0.44), 0xffffff, [x, 0.45, 0.1], [0, 0, 0], [1, 1, 3]));
    },
    bee: (g) => {
      add(g, ball(0.32), 0xffd23f, [0, 0.45, 0], [0, 0, 0], [1, 0.95, 1.1]);
      [-0.12, 0.1].forEach((z) => add(g, ring(0.3, 0.055), INK, [0, 0.45, z - 0.05]));
      face(g, 0, 0.5, 0.34, 0.75);
      [-1, 1].forEach((s) => { add(g, ball(0.2), 0xe3f5ff, [s * 0.27, 0.82, -0.08], [0, 0, -s * 0.7], [0.5, 1.2, 0.2]); add(g, ball(0.04), INK, [s * 0.12, 0.88, 0.22]); });
    },
    apple: (g, c = 0xf2484b) => { add(g, ball(0.38), c, [0, 0.38, 0], [0, 0, 0], [1.05, 0.95, 1.05]); add(g, tube(0.03, 0.04, 0.22), 0x7a4a24, [0, 0.8, 0], [0, 0, 0.15]); leaf(g, 0.15, 0.84); },
    orange: (g, c = 0xff9a2e) => { add(g, ball(0.38), c, [0, 0.38, 0]); add(g, tube(0.05, 0.07, 0.06), 0x3fae5a, [0, 0.76, 0]); leaf(g, 0.12, 0.8); },
    pear: (g, c = 0xb5dd4b) => { add(g, ball(0.34), c, [0, 0.33, 0]); add(g, ball(0.21), c, [0, 0.66, 0], [0, 0, 0], [1, 1.2, 1]); add(g, tube(0.03, 0.03, 0.2), 0x7a4a24, [0, 0.95, 0]); leaf(g, 0.13, 0.95); },
    strawberry: (g, c = 0xf23d5c) => {
      add(g, cone(0.36, 0.7, 18), c, [0, 0.4, 0], [Math.PI, 0, 0]);
      add(g, ball(0.36), c, [0, 0.68, 0], [0, 0, 0], [1, 0.5, 1]);
      for (let i = 0; i < 9; i++) add(g, ball(0.025), 0xffe98a, [Math.cos(i * 2.4) * 0.27, 0.42 + (i % 3) * 0.12, Math.sin(i * 2.4) * 0.27]);
      for (let i = 0; i < 5; i++) add(g, cone(0.08, 0.26, 4), 0x3fae5a, [Math.cos(i * 1.257) * 0.15, 0.88, Math.sin(i * 1.257) * 0.15], [Math.sin(i * 1.257) * 1.2, 0, -Math.cos(i * 1.257) * 1.2]);
    },
    banana: (g, c = 0xffd93b) => { add(g, ring(0.42, 0.13, 2.2), c, [0, 0.72, 0], [0, 0, Math.PI + 0.45]); [[-0.38, 0.54], [0.38, 0.54]].forEach(([x, y]) => add(g, ball(0.12), 0x7a5a24, [x, y, 0])); },
    grapes: (g, c = 0x8f5fe0) => {
      [[0, 0.12], [-0.13, 0.32], [0.13, 0.32], [-0.25, 0.54], [0, 0.54], [0.25, 0.54]].forEach(([x, y]) => add(g, ball(0.15), c, [x, y, 0]));
      [[-0.1, 0.44], [0.12, 0.44]].forEach(([x, y]) => add(g, ball(0.14), c, [x, y, 0.14]));
      add(g, tube(0.03, 0.03, 0.25), 0x7a4a24, [0, 0.8, 0]);
      leaf(g, 0.14, 0.8);
    },
    carrot: (g) => { add(g, cone(0.2, 0.75), 0xff8a3d, [0, 0.38, 0], [Math.PI, 0, 0]); [-0.4, 0, 0.4].forEach((a) => add(g, cone(0.06, 0.34, 6), 0x3fae5a, [-Math.sin(a) * 0.2, 0.9, 0], [0, 0, a])); },
    car: (g, c = 0xf2484b) => { add(g, box(0.62, 0.26, 0.95), c, [0, 0.28, 0]); add(g, box(0.52, 0.26, 0.5), 0xc6eeff, [0, 0.52, -0.04]); add(g, box(0.54, 0.06, 0.46, 0.025), c, [0, 0.66, -0.04]); wheels(g, [[-0.32, 0.28], [0.32, 0.28], [-0.32, -0.28], [0.32, -0.28]]); [-0.2, 0.2].forEach((x) => add(g, ball(0.06), 0xffe98a, [x, 0.3, 0.47])); },
    bus: (g, c = 0xffb52e) => { add(g, box(0.62, 0.62, 1.05), c, [0, 0.48, 0]); add(g, box(0.64, 0.2, 0.86, 0.03), 0xc6eeff, [0, 0.6, 0]); add(g, box(0.5, 0.24, 0.05, 0.02), 0xc6eeff, [0, 0.58, 0.52]); wheels(g, [[-0.3, 0.32], [0.3, 0.32], [-0.3, -0.32], [0.3, -0.32]], 0.14); },
    boat: (g, c = 0x35a7f2) => { add(g, tube(0.5, 0.3, 0.3, 22), c, [0, 0.16, 0], [0, 0, 0], [1, 1, 0.6]); add(g, tube(0.03, 0.03, 0.75), 0x9a5b2e, [0, 0.62, 0]); add(g, cone(0.32, 0.6, 3), 0xffffff, [0.16, 0.65, 0], [0, 0.52, 0], [0.9, 1, 0.2]); add(g, box(0.18, 0.12, 0.03, 0.01), 0xf2484b, [-0.09, 0.96, 0]); },
    plane: (g, c = 0x3fc97f) => { add(g, ball(0.2), c, [0, 0.42, 0], [0, 0, 0], [1, 1, 2.5]); add(g, box(1.1, 0.07, 0.28, 0.03), 0xffffff, [0, 0.42, 0]); add(g, box(0.45, 0.06, 0.16, 0.025), 0xffffff, [0, 0.46, -0.4]); add(g, box(0.06, 0.26, 0.18, 0.025), c, [0, 0.6, -0.4]); add(g, ball(0.13), 0xc6eeff, [0, 0.54, 0.18]); add(g, box(0.42, 0.06, 0.03, 0.012), INK, [0, 0.42, 0.52], [0, 0, 0.5]); },
    rocket: (g, c = 0xf2484b) => { add(g, tube(0.22, 0.2, 0.55), 0xffffff, [0, 0.45, 0]); add(g, cone(0.22, 0.34), c, [0, 0.89, 0]); add(g, ball(0.1), 0x35a7f2, [0, 0.55, 0.16]); [0, 1, 2].forEach((i) => { const f = group(g); f.rotation.y = (i * Math.PI * 2) / 3 + Math.PI; add(f, box(0.06, 0.3, 0.2, 0.025), c, [0, 0.24, 0.26], [0.35, 0, 0]); }); add(g, cone(0.12, 0.2), 0xff8a3d, [0, 0.1, 0], [Math.PI, 0, 0]); },
    ball: (g, c = 0xf2484b) => { add(g, ball(0.4), c, [0, 0.4, 0]); add(g, ring(0.39, 0.035), 0xffffff, [0, 0.4, 0], [Math.PI / 2, 0, 0]); add(g, ring(0.39, 0.035), 0xffffff, [0, 0.4, 0], [0, Math.PI / 2, 0]); },
    star: (g, c = 0xffd23f) => { add(g, starGeo(), c, [0, 0.48, 0]); face(g, 0, 0.5, 0.17, 0.62); },
    heart: (g, c = 0xf2484b) => { add(g, heartGeo(), c, [0, 0.47, 0]); face(g, 0, 0.55, 0.17, 0.62); },
    cube: (g, c = 0x35a7f2) => { add(g, box(0.7, 0.7, 0.7, 0.1), c, [0, 0.35, 0]); },
    cone: (g, c = 0x9a68f5) => { add(g, cone(0.4, 0.8, 26), c, [0, 0.4, 0]); },
    drum: (g, c = 0x3fc97f) => { add(g, tube(0.36, 0.36, 0.7, 26), c, [0, 0.35, 0]); },
    flower: (g, c = 0xff7eb6) => { add(g, tube(0.035, 0.035, 0.5), 0x3fae5a, [0, 0.25, 0]); leaf(g, 0.13, 0.2); for (let i = 0; i < 6; i++) add(g, ball(0.14), c, [Math.cos(i * 1.047) * 0.2, 0.68 + Math.sin(i * 1.047) * 0.2, 0], [0, 0, 0], [1, 1, 0.5]); add(g, ball(0.13), 0xffd23f, [0, 0.68, 0.06]); },
    tree: (g, c = 0x4cc46a) => { add(g, tube(0.08, 0.11, 0.4), 0x9a5b2e, [0, 0.2, 0]); add(g, ball(0.33), c, [0, 0.62, 0]); add(g, ball(0.22), c, [0.17, 0.82, 0.03]); add(g, ball(0.2), c, [-0.18, 0.78, 0.05]); },
    mushroom: (g, c = 0xf2484b) => { add(g, tube(0.13, 0.17, 0.42), 0xfff3dc, [0, 0.21, 0]); add(g, ball(0.38), c, [0, 0.45, 0], [0, 0, 0], [1, 0.75, 1]); [[0, 0.68, 0.18], [0.24, 0.6, 0.17], [-0.24, 0.6, 0.17]].forEach((p) => add(g, ball(0.075), 0xffffff, p)); },
    cup: (g, c = 0x35a7f2) => { add(g, tube(0.3, 0.24, 0.52), c, [0, 0.28, 0]); add(g, tube(0.25, 0.25, 0.03), 0x7a4a24, [0, 0.54, 0]); add(g, ring(0.15, 0.045), c, [0.33, 0.3, 0]); },
    hat: (g, c = 0x9a68f5) => { add(g, tube(0.46, 0.46, 0.06), c, [0, 0.05, 0]); add(g, tube(0.28, 0.27, 0.5), c, [0, 0.32, 0]); add(g, tube(0.285, 0.285, 0.12), 0xffd23f, [0, 0.15, 0]); },
    key: (g, c = 0xffc62e) => { add(g, ring(0.18, 0.065), c, [0, 0.75, 0]); add(g, tube(0.055, 0.055, 0.55), c, [0, 0.3, 0]); [0.08, 0.22].forEach((y) => add(g, box(0.2, 0.08, 0.1, 0.02), c, [0.11, y, 0])); },
    lock: (g, c = 0xff8a3d) => { add(g, box(0.62, 0.5, 0.28), c, [0, 0.27, 0]); add(g, ring(0.2, 0.06, Math.PI), 0x9db4d6, [0, 0.52, 0]); add(g, ball(0.08), INK, [0, 0.32, 0.12]); add(g, box(0.07, 0.18, 0.05, 0.02), INK, [0, 0.21, 0.13]); },
    bone: (g) => { add(g, tube(0.08, 0.08, 0.5), 0xfff7e6, [0, 0.4, 0], [0, 0, 1.1]); [-1, 1].forEach((s) => [-1, 1].forEach((k) => add(g, ball(0.12), 0xfff7e6, [s * 0.27 - k * 0.04, 0.4 - s * 0.13 + k * 0.1, 0]))); },
    egg: (g) => { add(g, ball(0.34), 0xfff3dc, [0, 0.42, 0], [0, 0, 0], [0.95, 1.25, 0.95]); [[0.12, 0.55, 0.27], [-0.14, 0.4, 0.28], [0.08, 0.26, 0.26]].forEach((p) => add(g, ball(0.05), 0xffb38a, p, [0, 0, 0], [1, 1, 0.5])); },
    cloud: (g) => { [[-0.28, 0.6, 0.2], [0, 0.7, 0.27], [0.28, 0.6, 0.2]].forEach(([x, y, r]) => add(g, ball(r), 0xeaf5ff, [x, y, 0])); [-0.25, 0, 0.25].forEach((x) => add(g, ball(0.06), 0x35a7f2, [x, 0.2 + (x ? 0.08 : 0), 0], [0, 0, 0], [0.8, 1.6, 0.8])); },
    umbrella: (g, c = 0xf2484b) => { add(g, cone(0.5, 0.34, 10), c, [0, 0.8, 0]); add(g, tube(0.03, 0.03, 0.7), 0x9a5b2e, [0, 0.42, 0]); add(g, ring(0.08, 0.03, Math.PI), 0x9a5b2e, [0.08, 0.07, 0], [0, 0, Math.PI]); },
    house: (g, c = 0xffe0a8) => { add(g, box(0.72, 0.5, 0.6), c, [0, 0.27, 0]); add(g, cone(0.62, 0.42, 4), 0xf2484b, [0, 0.72, 0], [0, Math.PI / 4, 0]); add(g, box(0.18, 0.3, 0.05, 0.02), 0x9a5b2e, [0, 0.17, 0.3]); },
    icecream: (g, c = 0xff9fc4) => { add(g, cone(0.2, 0.55), 0xe0a45c, [0, 0.28, 0], [Math.PI, 0, 0]); add(g, ball(0.25), c, [0, 0.64, 0]); add(g, ball(0.17), 0xfff3dc, [0, 0.89, 0]); add(g, ball(0.06), 0xf2484b, [0, 1.07, 0]); },
    cheese: (g) => { add(g, tube(0.45, 0.45, 0.36, 3), 0xffcf3d, [0, 0.2, 0]); [[0.1, 0.24, 0.2], [-0.12, 0.13, 0.22], [0.02, 0.38, 0.1]].forEach((p) => add(g, ball(0.075), 0xe5a81f, p)); },
  };
  const KINDS = {
    animal: ['cat', 'dog', 'rabbit', 'bear', 'pig', 'frog', 'elephant', 'chick'],
    fruit: ['apple', 'orange', 'pear', 'strawberry', 'banana', 'grapes'],
    vehicle: ['car', 'bus', 'boat', 'plane', 'rocket'],
  };
  function toy(name, color, parent) {
    const g = group(parent);
    TOYS[name](g, color);
    g.userData.toy = name;
    return g;
  }
  // The same toy as a dark shape, for shadow matching
  function shadowOf(object) {
    const dark = geo('dark', () => new T.MeshBasicMaterial({ color: 0x33466e }));
    object.traverse((m) => { if (m.isMesh) m.material = dark; });
    return object;
  }

  // Chess pieces with faces
  function chessman(kind, color = COLORS.blue, parent) {
    const g = group(parent);
    add(g, tube(0.32, 0.38, 0.14), color, [0, 0.07, 0]);
    add(g, tube(0.17, 0.29, 0.5), color, [0, 0.38, 0]);
    add(g, tube(0.25, 0.25, 0.07), 0xffd23f, [0, 0.64, 0]);
    const y = 0.86;
    if (kind === 'rook') { add(g, tube(0.27, 0.23, 0.36), color, [0, y, 0]); for (let i = 0; i < 5; i++) add(g, box(0.13, 0.14, 0.11, 0.03), color, [Math.cos(i * 1.257 + 0.3) * 0.21, 1.08, Math.sin(i * 1.257 + 0.3) * 0.21]); }
    else add(g, ball(0.26), color, [0, y, 0]);
    if (kind === 'bishop') { add(g, cone(0.2, 0.38), color, [0, 1.18, 0]); add(g, ball(0.07), 0xffd23f, [0, 1.4, 0]); }
    if (kind === 'knight') { add(g, ball(0.17), color, [0, 0.83, 0.2], [0, 0, 0], [1, 0.8, 1.2]); [-1, 1].forEach((s) => add(g, cone(0.08, 0.24, 6), color, [s * 0.14, 1.16, 0])); [0, 1, 2].forEach((i) => add(g, ball(0.09), 0xffd23f, [0, 1.12 - i * 0.16, -0.17 - i * 0.05])); }
    if (kind === 'queen' || kind === 'king') { add(g, tube(0.24, 0.17, 0.16), 0xffd23f, [0, 1.12, 0]); for (let i = 0; i < 5; i++) add(g, ball(0.055), kind === 'queen' ? 0xff7eb6 : 0xffd23f, [Math.cos(i * 1.257) * 0.21, 1.23, Math.sin(i * 1.257) * 0.21]); }
    if (kind === 'king') { add(g, box(0.07, 0.26, 0.07, 0.02), 0xffd23f, [0, 1.33, 0]); add(g, box(0.2, 0.07, 0.07, 0.02), 0xffd23f, [0, 1.35, 0]); }
    face(g, 0, 0.88, kind === 'knight' ? 0.3 : 0.24, 0.62);
    return g;
  }

  function island(w, d, color = 0x8be07a, under = 0xc98f5a) {
    const g = group(world);
    add(g, box(w, 0.5, d, 0.22), color, [0, -0.25, 0]);
    add(g, box(w * 0.94, 0.8, d * 0.94, 0.3), under, [0, -0.75, 0]);
    return g;
  }
  for (let i = 0; i < 6; i++) {
    const c = group(backdrop, -12 + i * 4.6, [3.6, -4.6, 4.4, -5.4, 3, -4][i], -5 - (i % 3));
    [[-0.7, 0, 0.6], [0, 0.25, 0.85], [0.75, 0, 0.6]].forEach(([x, y, r]) => add(c, ball(r), geo('puff', () => new T.MeshBasicMaterial({ color: 0xf4fbff })), [x, y, 0]));
    c.userData.speed = calm() ? 0 : 0.12 + (i % 3) * 0.05;
  }

  // ---------- Touch ----------
  const ray = new T.Raycaster();
  let touchables = [];
  let handlers = {};
  let held = null;
  function aim(event) {
    ray.setFromCamera(new T.Vector2((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2), camera);
  }
  // Where the finger touches a flat plane: axis 'y' is the table, 'z' faces the player
  function pointOn(event, axis, level) {
    aim(event);
    const plane = new T.Plane(new T.Vector3(axis === 'x' ? 1 : 0, axis === 'y' ? 1 : 0, axis === 'z' ? 1 : 0), -level);
    return ray.ray.intersectPlane(plane, new T.Vector3());
  }
  const NO_SHOW = new T.MeshBasicMaterial({ visible: false });
  // `size` adds an unseen bigger target for small fingers
  function touch(object, options, size) {
    if (size) {
      const target = new T.Mesh(ball(size), NO_SHOW);
      target.position.y = 0.45;
      object.add(target);
    }
    touchables = touchables.filter((t) => t.object !== object);
    touchables.push({ object, ...options });
  }
  const untouch = (object) => { touchables = touchables.filter((t) => t.object !== object); };
  function find(event) {
    aim(event);
    let best = null;
    for (const t of touchables) {
      const hit = ray.intersectObject(t.object, true)[0];
      if (hit && (!best || hit.distance < best.distance)) best = { t, distance: hit.distance, point: hit.point };
    }
    return best;
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (held) return;
    unlockSound();
    canvas.setPointerCapture?.(event.pointerId);
    const hit = find(event);
    held = { id: event.pointerId, x: event.clientX, y: event.clientY, hit, moved: false };
    if (hit?.t.drag) {
      const o = hit.t.object;
      held.home = o.position.clone();
      held.lift = hit.t.lift ?? 0.6;
      hit.t.grab?.();
    }
    handlers.down?.(event);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!held || held.id !== event.pointerId) return;
    const first = !held.moved && Math.hypot(event.clientX - held.x, event.clientY - held.y) > 12;
    if (first) held.moved = true;
    const t = held.hit?.t;
    if (t?.drag && held.moved) {
      const axis = t.axis || 'y';
      // Start from where the finger went down, so a fast drag does not leave the toy behind
      for (const at of first ? [{ clientX: held.x, clientY: held.y }, event] : [event]) {
        const p = pointOn(at, axis, axis === 'y' ? held.home.y + held.lift : held.home.z + held.lift);
        if (p) {
          t.object.position.copy(p);
          t.move?.(p);
        }
      }
    }
    handlers.move?.(event);
  });
  function release(event, cancelled) {
    if (!held || held.id !== event.pointerId) return;
    const { hit, moved, home, x, y } = held;
    held = null;
    if (hit?.t.drag && moved) {
      hit.t.drag(hit.t.object.position.clone(), home, cancelled);
      return;
    }
    if (cancelled) return;
    if (!moved && hit?.t.tap) hit.t.tap(hit.point);
    else if (moved && handlers.swipe) {
      const [dx, dy] = [event.clientX - x, event.clientY - y];
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) handlers.swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U');
    } else if (!moved) handlers.tap?.(event);
    handlers.up?.(event);
  }
  canvas.addEventListener('pointerup', (event) => release(event, false));
  canvas.addEventListener('pointercancel', (event) => release(event, true));
  document.addEventListener('gesturestart', (event) => { if (event.target.closest('canvas')) event.preventDefault(); }, { passive: false });
  const ARROWS = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' };
  window.addEventListener('keydown', (event) => {
    if (cover || !ARROWS[event.key] || !handlers.arrow) return;
    event.preventDefault();
    handlers.arrow(ARROWS[event.key]);
  });
  const on = (more) => { Object.assign(handlers, more); };

  // ---------- Sound ----------
  const SOUND_KEY = 'iq_kit_sound';
  let soundOn = window.IQ?.store.get(SOUND_KEY, true) ?? true;
  let audio;
  function unlockSound() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
    } catch (_) {
      // No audio support: the games also show everything they say
    }
  }
  // Notes: [from Hz, to Hz, start s, length s, wave]
  const TUNES = {
    tap: [[520, 620, 0, 0.07]],
    step: [[300, 380, 0, 0.08, 'triangle']],
    place: [[440, 440, 0, 0.08, 'triangle'], [660, 660, 0.07, 0.12, 'triangle']],
    good: [[659, 659, 0, 0.12, 'triangle'], [880, 880, 0.1, 0.12, 'triangle'], [1175, 1175, 0.2, 0.22, 'triangle']],
    oops: [[260, 170, 0, 0.22]],
    pop: [[320, 980, 0, 0.12]],
    fizz: [[900, 200, 0, 0.3, 'triangle']],
    win: [[523, 523, 0, 0.18, 'triangle'], [659, 659, 0.13, 0.18, 'triangle'], [784, 784, 0.26, 0.18, 'triangle'], [1047, 1047, 0.4, 0.45, 'triangle']],
  };
  function sound(name) {
    if (!soundOn || !audio) return;
    const now = audio.currentTime;
    TUNES[name].forEach(([from, end, start, length, wave = 'sine']) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(from, now + start);
      osc.frequency.exponentialRampToValueAtTime(end, now + start + length);
      gain.gain.setValueAtTime(0.13, now + start);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + length);
      osc.connect(gain).connect(audio.destination);
      osc.start(now + start);
      osc.stop(now + start + length + 0.02);
    });
  }
  let lastSaid = '';
  function say(text, keep = true) {
    if (keep) lastSaid = text;
    if (soundOn) window.IQ?.speak(text);
  }

  // ---------- Buttons around the stage ----------
  const el = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstChild;
  };
  const button = (icon, name, onClick, cls = 'iq-round') => {
    const b = el(`<button type="button" class="${cls}" aria-label="${name}">${icon}</button>`);
    b.addEventListener('click', () => { unlockSound(); onClick(b); });
    return b;
  };
  const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500Z" fill="#ffd23f"/><path d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>';
  const bar = el('<div class="kit-bar" hidden></div>');
  const levelButton = button('', 'Levels', () => showMap(), 'kit-level');
  levelButton.id = 'kit-level';
  const sayButton = button(SPEAKER, 'Say it again', () => { sound('tap'); say(lastSaid); });
  bar.append(levelButton, sayButton);
  const tray = el('<div class="kit-tray" hidden></div>');
  const soundButton = button(soundOn ? '🔊' : '🔇', 'Sound', (b) => {
    soundOn = !soundOn;
    window.IQ?.store.set(SOUND_KEY, soundOn);
    b.textContent = soundOn ? '🔊' : '🔇';
    if (!soundOn) window.speechSynthesis?.cancel();
    sound('tap');
  });
  soundButton.id = 'sound-btn';
  soundButton.hidden = false;
  document.body.append(bar, tray, soundButton);

  function setTray(...parts) {
    tray.replaceChildren(...parts);
    tray.hidden = !parts.length;
    refit();
  }
  function tools(list) {
    const row = el('<div class="kit-tools"></div>');
    row.append(...list.map(([icon, name, fn]) => (icon === 'play' ? button(window.IQ.ICON.play, name, fn, 'iq-play') : button(icon, name, fn))));
    return row;
  }

  // ---------- Levels ----------
  let game;
  let cover = null;
  let current = 0;
  let saveKey;
  let results = [];
  const total = () => game.groups.reduce((sum, g) => sum + g.count, 0);
  function locate(index) {
    let start = 0;
    for (let g = 0; g < game.groups.length; g++) {
      if (index < start + game.groups[g].count) return { group: g, at: index - start };
      start += game.groups[g].count;
    }
    return null;
  }
  // The first level of each group is always open, unless the game is one long story
  const isOpen = (index) => index === 0 || results[index] || results[index - 1] || (!game.story && locate(index).at === 0);
  function firstUndone() {
    for (let i = 0; i < total(); i++) if (!results[i] && isOpen(i)) return i;
    return 0;
  }

  function showCover(node, cls = '') {
    closeCover();
    cover = el(`<div class="kit-cover ${cls}"></div>`);
    cover.append(node);
    document.body.append(cover);
  }
  function closeCover() {
    cover?.remove();
    cover = null;
  }

  function showMap() {
    window.speechSynthesis?.cancel();
    if (game.map) return game.map();
    const map = el(`<div class="kit-map" role="dialog" aria-label="Levels"><header><h2>${game.title}</h2></header></div>`);
    if (!bar.hidden) map.querySelector('header').append(button(window.IQ.ICON.close, 'Close', closeCover));
    if (game.mapExtra) map.append(game.mapExtra());
    let index = 0;
    const next = firstUndone();
    game.groups.forEach((g) => {
      const row = el(`<section class="kit-group" aria-label="${g.name}"><i aria-hidden="true">${g.icon}</i><div class="kit-nodes"></div></section>`);
      for (let k = 0; k < g.count; k++) {
        const i = index++;
        const stars = results[i] || 0;
        const node = button(isOpen(i) ? String(k + 1) : '🔒', `${g.name} ${k + 1}${stars ? `, ${stars} stars` : ''}`, () => play(i), `kit-node ${stars ? 'done' : ''} ${i === next ? 'now' : ''}`);
        node.disabled = !isOpen(i);
        if (stars) node.append(el(`<span aria-hidden="true">${window.IQ.starRow(stars)}</span>`));
        row.lastChild.append(node);
      }
      map.append(row);
    });
    showCover(map);
    map.querySelector('.now')?.scrollIntoView({ block: 'center' });
  }

  function play(index) {
    closeCover();
    current = index;
    const { group: g, at } = locate(index);
    clear();
    setTray();
    bar.hidden = false;
    levelButton.innerHTML = `<i aria-hidden="true">${game.groups[g].icon}</i>${at + 1}`;
    levelButton.setAttribute('aria-label', `${game.groups[g].name} ${at + 1}. Open levels`);
    game.start(g, at, index);
  }

  // For games that choose their own order: an empty stage with a label in the corner
  function emptyStage(icon, text) {
    closeCover();
    clear();
    setTray();
    bar.hidden = false;
    levelButton.innerHTML = `<i aria-hidden="true">${icon}</i>${text}`;
  }

  const PRAISE = ['Well done!', 'You did it!', 'Great thinking!', 'Super!', 'Wonderful!'];
  let praise = 0;
  function party() {
    sound('win');
    if (!calm() && window.confetti) window.confetti({ particleCount: 90, spread: 80, origin: { y: 0.65 }, zIndex: 35 });
  }
  // stars: 1 to 3. Finishing is always a win; there is no losing
  async function done(stars, gift = '') {
    results[current] = Math.max(results[current] || 0, stars);
    window.IQ?.store.set(saveKey, Array.from({ length: total() }, (_, i) => results[i] || 0));
    window.IQ?.progress(results.filter(Boolean).length, total());
    party();
    say(PRAISE[praise++ % PRAISE.length], false);
    await wait(750);
    endCard(stars, gift, current + 1 < total() ? () => play(current + 1) : showMap, () => play(current));
  }
  function endCard(stars, gift, next, again) {
    const card = el(`<div class="kit-end" role="dialog" aria-label="${stars} of 3 stars"><div class="kit-stars" aria-hidden="true">${window.IQ.starRow(stars)}</div>${gift ? `<div class="kit-gift">${gift}</div>` : ''}<div class="iq-actions"></div></div>`);
    const go = button(window.IQ.ICON.play, 'Next', next, 'iq-play');
    card.lastChild.append(button('🔄', 'Play again', again), go);
    if (!game.noMap) card.lastChild.append(button('🗺️', 'Levels', showMap));
    showCover(card, 'end');
    go.focus({ preventScroll: true });
  }
  const starsFor = (misses) => (misses <= 0 ? 3 : misses <= 2 ? 2 : 1);

  function start(options) {
    game = options;
    saveKey = `iq_lv_${window.IQ_GAME?.id || document.title}`;
    results = window.IQ?.store.get(saveKey, []) || [];
    sky(...options.sky);
    const card = el(`<div class="iq-start"><h1>${game.title}</h1><div class="iq-art"></div><div class="iq-how" data-gesture="${game.gesture}" data-keys="${game.keys || ''}"></div><div class="iq-best" hidden></div><div class="iq-actions"></div></div>`);
    const go = el('<button type="button" class="iq-play" data-icon="play" aria-label="Play"></button>');
    go.addEventListener('click', () => {
      unlockSound();
      sound('good');
      if (game.open) game.open();
      else play(firstUndone());
    });
    card.lastChild.append(go);
    showCover(card);
    game.scene?.();
    // Numbers in 3D are drawn with the shared font, so have it ready
    document.fonts?.load("700 40px 'Fredoka'").catch(() => {});
    refit();
    loop();
  }
  window.addEventListener('resize', refit);

  // ---------- Shared mini-games ----------
  // A row of things to choose from; settles with the number of wrong tries
  function choose(objects, right, { y = 0, z = 2, gap = 1.6, size = 1.1, base = true, perRow = objects.length } = {}) {
    let misses = 0;
    let open = true;
    return new Promise((resolve) => {
      objects.forEach((object, i) => {
        const row = Math.floor(i / perRow);
        const inRow = Math.min(perRow, objects.length - row * perRow);
        const seat = group(world, ((i % perRow) - (inRow - 1) / 2) * gap, y, z + row * gap);
        if (base) add(seat, tube(gap * 0.42, gap * 0.45, 0.16, 30), 0xffffff, [0, 0.08, 0]);
        object.position.set(0, base ? 0.16 : 0, 0);
        seat.add(object);
        grow(object, size, i * 70);
        const target = new T.Mesh(tube(gap * 0.46, gap * 0.46, gap * 0.9), NO_SHOW);
        target.position.y = gap * 0.4;
        seat.add(target);
        touch(seat, {
          tap: async () => {
            if (!open) return;
            if (i === right) {
              open = false;
              objects.forEach((o) => untouch(o.parent));
              sound('good');
              if (base) seat.children[0].material = mat(COLORS.green);
              await hop(object, 0.6, 420);
              resolve({ misses, seat, object });
              return;
            }
            misses += 1;
            untouch(seat);
            sound('oops');
            await shake(object);
            if (base) seat.children[0].material = mat(0xaebccf);
            to(object.scale, { x: size * 0.6, y: size * 0.6, z: size * 0.6 }, 250);
          },
        });
      });
    });
  }

  const DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  const BACK = { U: 'D', D: 'U', L: 'R', R: 'L' };
  // Which way each cell of a maze is open: a set of letters per cell
  function mazePlan(w, h, rng, extra = 0) {
    const cells = Array.from({ length: w * h }, () => new Set());
    const seen = new Set([0]);
    const stack = [0];
    const near = (c) => Object.entries(DIRS).map(([d, [dx, dy]]) => {
      const [x, y] = [(c % w) + dx, Math.floor(c / w) + dy];
      return x >= 0 && y >= 0 && x < w && y < h ? [d, y * w + x] : null;
    }).filter(Boolean);
    const join = (c, d, n) => { cells[c].add(d); cells[n].add(BACK[d]); };
    while (stack.length) {
      const c = stack[stack.length - 1];
      const options = near(c).filter(([, n]) => !seen.has(n));
      if (!options.length) { stack.pop(); continue; }
      const [d, n] = rng.pick(options);
      join(c, d, n);
      seen.add(n);
      stack.push(n);
    }
    for (let i = 0; i < extra; i++) {
      const c = rng.int(w * h);
      const closed = near(c).filter(([d]) => !cells[c].has(d));
      if (closed.length) join(c, ...rng.pick(closed));
    }
    return cells;
  }
  function mazeRoute(cells, w, from, goal) {
    const back = new Map([[from, null]]);
    const queue = [from];
    while (queue.length) {
      const c = queue.shift();
      if (c === goal) break;
      cells[c].forEach((d) => {
        const n = c + DIRS[d][0] + DIRS[d][1] * w;
        if (!back.has(n)) { back.set(n, c); queue.push(n); }
      });
    }
    const route = [];
    for (let c = goal; c !== from; c = back.get(c)) route.unshift(c);
    return route;
  }
  // The child leads `hero` with a finger or the arrow keys. With `key`, it opens the goal
  function maze({ w, h, seed, extra = 0, hero, goal, key, colors = [0xbdf0a4, 0x4cbf62] }) {
    const rng = random(seed);
    const cells = mazePlan(w, h, rng, extra);
    const spot = (c) => [(c % w) - (w - 1) / 2, 0, Math.floor(c / w) - (h - 1) / 2];
    island(w + 0.7, h + 0.7, colors[0]);
    const wall = (x, z, wide) => add(world, wide ? box(1.14, 0.42, 0.16, 0.06) : box(0.16, 0.42, 1.14, 0.06), colors[1], [x, 0.2, z]);
    cells.forEach((open, c) => {
      const [x, , z] = spot(c);
      if (!open.has('R')) wall(x + 0.5, z, false);
      if (!open.has('D')) wall(x, z + 0.5, true);
      if (c % w === 0) wall(x - 0.5, z, false);
      if (c < w) wall(x, z - 0.5, true);
    });
    const end = w * h - 1;
    let at = 0;
    let moves = 0;
    let keyAt = -1;
    if (key) {
      // The key sits in the dead end furthest off the direct way
      const direct = new Set(mazeRoute(cells, w, 0, end));
      const ends = cells.map((s, c) => c).filter((c) => c && c !== end && !direct.has(c));
      keyAt = ends.sort((a, b) => mazeRoute(cells, w, 0, b).length - mazeRoute(cells, w, 0, a).length)[0] ?? 1;
    }
    const par = key ? mazeRoute(cells, w, 0, keyAt).length + mazeRoute(cells, w, keyAt, end).length : mazeRoute(cells, w, 0, end).length;
    world.add(hero, goal);
    hero.position.set(...spot(0));
    hero.scale.setScalar(0.68);
    goal.position.set(...spot(end));
    goal.scale.setScalar(0.72);
    const keyToy = key ? toy('key', undefined, world) : null;
    if (keyToy) {
      keyToy.position.set(...spot(keyAt));
      keyToy.scale.setScalar(0.62);
      idle((t) => { keyToy.rotation.y = t * 2; });
    }
    view(w + 1.1, h * 0.92 + 1.4, [0, 0, 0], 1.02);
    return new Promise((resolve) => {
      let path = [];
      let busy = false;
      let finished = false;
      async function walk() {
        if (busy) return;
        busy = true;
        while (path.length && !finished) {
          const next = path.shift();
          const [x, , z] = spot(next);
          const crumb = add(world, tube(0.09, 0.09, 0.04), COLORS.yellow, [hero.position.x, 0.02, hero.position.z]);
          crumb.castShadow = false;
          hero.rotation.y = Math.atan2(x - hero.position.x, z - hero.position.z) * 0.6;
          sound('step');
          hop(hero, 0.18, 130);
          await to(hero.position, { x, z }, 130, 'line');
          hero.position.y = 0;
          at = next;
          moves += 1;
          if (at === keyAt && keyToy.parent) {
            world.remove(keyToy);
            sound('good');
          }
          if (at === end) {
            if (key && keyToy.parent) {
              sound('oops');
              shake(goal);
              say('Find the key first!');
            } else {
              finished = true;
              await hop(goal, 0.4, 350);
              resolve({ moves, par, misses: Math.max(0, Math.ceil((moves - par) / 6)) });
            }
          }
        }
        busy = false;
      }
      function lead(event, reach) {
        const p = pointOn(event, 'y', 0.1);
        if (!p) return;
        const x = Math.round(p.x + (w - 1) / 2);
        const y = Math.round(p.z + (h - 1) / 2);
        if (x < 0 || y < 0 || x >= w || y >= h || finished) return;
        const route = mazeRoute(cells, w, at, y * w + x);
        if (!route.length || route.length > reach) return;
        path = busy ? path : route;
        walk();
      }
      on({
        move: (event) => lead(event, 3),
        tap: (event) => lead(event, 6),
        arrow: (d) => {
          if (busy || finished) return;
          if (cells[at].has(d)) path = [at + DIRS[d][0] + DIRS[d][1] * w];
          walk();
        },
      });
      api.debug = { solve: () => { path = key && keyToy.parent ? [...mazeRoute(cells, w, at, keyAt), ...mazeRoute(cells, w, keyAt, end)] : mazeRoute(cells, w, at, end); walk(); } };
    });
  }

  // Program blocks for the coding games
  const arrowIcon = (turn) => `<svg viewBox="0 0 24 24" aria-hidden="true" style="rotate:${turn}deg"><path d="M12 20V5M5.500 11.500L12 5l6.500 6.500" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const turnIcon = (flip) => `<svg viewBox="0 0 24 24" aria-hidden="true" style="scale:${flip} 1"><path d="M19 20v-6a5 5 0 0 0-5-5H5M10 3.500L4.500 9l5.500 5.500" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const BASE_ORDERS = {
    U: ['Up', arrowIcon(0), '#a8dcff'], D: ['Down', arrowIcon(180), '#ffd9a8'], L: ['Left', arrowIcon(-90), '#d8c5ff'], R: ['Right', arrowIcon(90), '#b7f0c6'],
    F: ['Forward', arrowIcon(0), '#a8dcff'], l: ['Turn left', turnIcon(1), '#d8c5ff'], r: ['Turn right', turnIcon(-1), '#b7f0c6'],
    J: ['Jump', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h7v-6h11M6 11C7 5 13 3 17 8M17.500 3v5.500H12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>', '#ffd9a8'],
    B: ['Light', '💡', '#fff3a8'], O: ['Repeat', '🔁', '#ffb8d4'], '?': ['Traffic light', '🚦', '#fff'],
  };
  // `cases` lists what each half of a condition block can hold; `caseNames` say what it asks
  function coder({ palette, slots, loop = 0, onRun, onHint, cases = ['U', 'R', 'D', 'L'], caseNames = ['Green light', 'Red light'], caseIcons, orders = {} }) {
    const ORDERS = { ...BASE_ORDERS, ...orders };
    const state = { main: [], loop: [], count: 2 };
    let active = 'main';
    let chosen = null;
    let locked = false;
    let dragged = false;
    const root = el('<div class="kit-code"><div class="kit-row main" aria-label="My program"></div></div>');
    const loopRow = loop ? el('<div class="kit-row loop" aria-label="Repeat"></div>') : null;
    if (loopRow) root.append(loopRow);
    const paletteRow = el('<div class="kit-tools kit-palette"></div>');
    root.append(paletteRow);
    const room = (row) => (row === 'main' ? slots : loop);
    const spin = (d) => cases[(cases.indexOf(d) + 1) % cases.length];
    function block(row, item, i) {
      const isChosen = chosen && chosen.row === row && chosen.i === i;
      const select = () => {
        if (locked) return;
        active = row;
        chosen = isChosen ? null : { row, i };
        sound('tap');
        draw();
      };
      if (item.q) {
        const wrap = el(`<span class="kit-if ${isChosen ? 'sel' : ''}"></span>`);
        item.q.forEach((d, k) => {
          const b = button((caseIcons ? `<small>${caseIcons[k]}</small>` : '') + ORDERS[d][1], `${caseNames[k]}: ${ORDERS[d][0]}`, () => {
            if (locked) return;
            item.q[k] = spin(d);
            chosen = { row, i };
            sound('tap');
            draw();
          }, `kit-block ${k ? 'stop' : 'go'}`);
          wrap.append(b);
        });
        return wrap;
      }
      const b = button(ORDERS[item][1], ORDERS[item][0], select, `kit-block ${isChosen ? 'sel' : ''}`);
      b.style.setProperty('--c', ORDERS[item][2]);
      return b;
    }
    function draw() {
      [['main', root.firstChild], ['loop', loopRow]].forEach(([row, node]) => {
        if (!node) return;
        node.classList.toggle('active', Boolean(loop) && active === row);
        const blocks = state[row].map((item, i) => block(row, item, i));
        const empty = Array.from({ length: Math.max(0, room(row) - blocks.length) }, () => el('<span class="kit-slot"></span>'));
        node.replaceChildren(...blocks, ...empty);
        node.onclick = (event) => { if (loop && event.target.closest('.kit-slot, .kit-row') && !event.target.closest('button') && active !== row) { active = row; chosen = null; draw(); } };
        if (row === 'loop') {
          const count = button(`🔁 ${state.count}`, `Repeat ${state.count} times`, () => {
            if (locked) return;
            state.count = state.count >= 5 ? 2 : state.count + 1;
            sound('tap');
            draw();
          }, 'kit-block count');
          node.prepend(count);
        }
      });
      refit();
    }
    function put(id) {
      if (locked) return;
      const item = id === '?' ? { q: [cases[0], cases[2 % cases.length]] } : id;
      const row = id === 'O' ? 'main' : active;
      if (chosen && chosen.row === row) {
        state[row][chosen.i] = item;
        chosen = null;
      } else if (state[row].length < room(row)) state[row].push(item);
      else { sound('oops'); return; }
      sound('place');
      draw();
      if (id === 'O') { active = 'loop'; draw(); }
    }
    // A block can be tapped, or dragged up into the program
    function dragBlock(b, id) {
      let ghost = null;
      let from = null;
      b.addEventListener('pointerdown', (event) => { from = { x: event.clientX, y: event.clientY }; b.setPointerCapture(event.pointerId); });
      b.addEventListener('pointermove', (event) => {
        if (!from || locked) return;
        if (!ghost && Math.hypot(event.clientX - from.x, event.clientY - from.y) > 12) {
          ghost = b.cloneNode(true);
          ghost.classList.add('ghost');
          document.body.append(ghost);
        }
        if (ghost) ghost.style.translate = `${event.clientX - 26}px ${event.clientY - 34}px`;
      });
      const drop = (event) => {
        from = null;
        if (!ghost) return;
        ghost.remove();
        ghost = null;
        const under = event.type === 'pointerup' && document.elementFromPoint(event.clientX, event.clientY)?.closest('.kit-row');
        if (under) {
          if (loop) active = under === loopRow ? 'loop' : 'main';
          chosen = null;
          put(id);
        }
        // The click that ends a drag must not add the block a second time
        dragged = true;
        setTimeout(() => { dragged = false; }, 50);
      };
      b.addEventListener('pointerup', drop);
      b.addEventListener('pointercancel', drop);
    }
    palette.forEach((id) => {
      const b = button(ORDERS[id][1], ORDERS[id][0], () => { if (!dragged) put(id); }, 'kit-block');
      b.style.setProperty('--c', ORDERS[id][2]);
      dragBlock(b, id);
      paletteRow.append(b);
    });
    function remove() {
      if (locked) return;
      const { row, i } = chosen || { row: active, i: state[active].length - 1 };
      if (i >= 0) state[row].splice(i, 1);
      chosen = null;
      sound('tap');
      draw();
    }
    const keys = tools([['⌫', 'Remove block', remove], ['play', 'Run', async () => {
      if (locked || !state.main.length) return;
      locked = true;
      chosen = null;
      draw();
      await onRun(state);
      locked = false;
    }], ['💡', 'Hint', () => { if (!locked) { onHint(state); draw(); } }]]);
    setTray(root, keys);
    draw();
    return {
      state, draw,
      mark(row, i, cls) {
        root.querySelectorAll('.run, .bad').forEach((n) => n.classList.remove('run', 'bad'));
        if (i === undefined) return;
        const node = row === 'main' ? root.firstChild : loopRow;
        node.children[i + (row === 'loop' ? 1 : 0)]?.classList.add(cls);
      },
    };
  }

  const api = {
    T, COLORS, INK, KINDS, TOYS, DIRS, world, camera, random, view, lens, refit, sky, to, wait, idle, grow, hop, shake, clear,
    mat, ball, tube, cone, ring, box, starGeo, heartGeo, group, add, label, face, toy, shadowOf, chessman, island,
    touch, untouch, pointOn, on, sound, say, el, button, tools, setTray, coder, choose, maze,
    start, play, stage: emptyStage, done, party, endCard, showMap, showCover, closeCover, starsFor, debug: {},
    get current() { return current; }, get results() { return results; },
  };
  return api;
})();
