// Question makers shared by the puzzle games. Each returns
// { say, items | draw, choices, right }; Quiz.ask() shows it and settles with the wrong tries.
window.Quiz = (() => {
  const K = window.Kit;
  const { COLORS, KINDS } = K;
  const PAINT = ['red', 'blue', 'yellow', 'green', 'purple', 'orange', 'pink'];
  const SOLIDS = ['cube', 'ball', 'cone', 'drum', 'star', 'heart'];
  const PAINTABLE = ['cube', 'cone', 'drum', 'star', 'heart', 'car', 'hat', 'cup', 'fish', 'flower', 'umbrella', 'rocket'];

  // A block with something written on it
  function card(text, color = COLORS.yellow) {
    const g = K.group();
    const wide = Math.max(0.9, String(text).length * 0.42 + 0.35);
    K.add(g, K.box(wide, 0.9, 0.34, 0.1), color, [0, 0.45, 0]);
    K.label(g, text, 0.72, '#17305c', [0, 0.46, 0.18]);
    return g;
  }
  function mark(parent, size = 1) {
    const g = K.group(parent);
    K.add(g, K.box(0.86 * size, 0.1, 0.86 * size, 0.045), 0xffffff, [0, 0.05, 0]);
    K.label(g, '?', 0.75 * size, '#9a68f5', [0, 0.52 * size, 0.1]);
    return g;
  }

  const toyOf = (thing) => K.toy(thing.toy, thing.color && COLORS[thing.color]);
  const same = (a, b) => a.toy === b.toy && a.color === b.color;

  function things(rng, count, mode) {
    if (mode === 'color') {
      const toy = rng.pick(PAINTABLE);
      return rng.shuffle(PAINT).slice(0, count).map((color) => ({ toy, color }));
    }
    if (mode === 'solid') return rng.shuffle(SOLIDS).slice(0, count).map((toy, i) => ({ toy, color: PAINT[i] }));
    return rng.shuffle([...KINDS.animal, ...KINDS.fruit, ...KINDS.vehicle]).slice(0, count).map((toy) => ({ toy }));
  }

  // hard: 0 to 9
  function pattern(rng, hard) {
    const unit = rng.pick([['AB'], ['AB', 'ABB'], ['ABC', 'AAB'], ['ABC', 'ABB', 'AABB'], ['ABAC', 'ABCB', 'AABC']][Math.min(4, Math.floor(hard / 2))]);
    const kinds = new Set(unit).size;
    const pool = things(rng, Math.max(3, kinds), rng.pick(['color', 'solid', 'toy']));
    const long = Math.min(8, Math.max(5, unit.length * 2 + (unit.length === 4 ? 0 : 1)));
    const row = Array.from({ length: long }, (_, i) => pool['ABC'.indexOf(unit[i % unit.length])]);
    const gap = hard < 4 ? long - 1 : unit.length + rng.int(long - unit.length);
    const choices = rng.shuffle(pool);
    return { say: 'What is missing?', items: row.map((t, i) => (i === gap ? null : toyOf(t))), choices: choices.map(toyOf), right: choices.findIndex((c) => same(c, row[gap])) };
  }

  function grows(rng, hard) {
    const thing = things(rng, 1, 'color')[0];
    const down = hard > 4 && rng.next() < 0.5;
    const sizes = down ? [1.15, 0.92, 0.7, 0.48] : [0.48, 0.7, 0.92, 1.15];
    const sized = (s) => { const g = K.group(); const t = toyOf(thing); t.scale.setScalar(s); g.add(t); return g; };
    const options = rng.shuffle(sizes.slice(1));
    return { say: 'What comes next?', items: [...sizes.slice(0, 3).map(sized), null], choices: options.map(sized), right: options.indexOf(sizes[3]) };
  }

  function odd(rng, hard) {
    const n = hard < 3 ? 4 : hard < 7 ? 5 : 6;
    const how = rng.pick([['color', 'kind'], ['kind', 'size', 'color'], ['kind', 'side', 'size'], ['kind', 'side', 'pair']][Math.min(3, Math.floor(hard / 3))]);
    const right = rng.int(n);
    const thing = things(rng, 2, how === 'color' ? 'color' : 'toy');
    let choices;
    if (how === 'kind') {
      const [a, b] = rng.shuffle(Object.keys(KINDS));
      const many = rng.shuffle(KINDS[a]);
      const one = rng.pick(KINDS[b]);
      choices = Array.from({ length: n }, (_, i) => toyOf({ toy: i === right ? one : many[i % many.length] }));
    } else if (how === 'pair') {
      // Different colours of one shape, and a single different shape
      const colors = rng.shuffle(PAINT);
      const [a, b] = rng.shuffle(['cube', 'cone', 'drum', 'star', 'heart']);
      choices = Array.from({ length: n }, (_, i) => toyOf({ toy: i === right ? b : a, color: colors[i % colors.length] }));
    } else {
      choices = Array.from({ length: n }, (_, i) => {
        const g = K.group();
        const t = toyOf(how === 'color' && i === right ? thing[1] : thing[0]);
        if (i === right && how === 'size') t.scale.setScalar(0.6);
        if (i === right && how === 'side') t.rotation.y = Math.PI * 0.5;
        g.add(t);
        return g;
      });
    }
    return { say: 'Which one is different?', choices, right, perRow: n > 4 ? 3 : n };
  }

  // Toys in neat rows, easy to count with a finger
  function heap(parent, thing, n, wide = 5, size = 0.8) {
    const g = K.group(parent);
    const rows = Math.ceil(n / wide);
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / wide);
      const inRow = Math.min(wide, n - row * wide);
      const t = toyOf(thing);
      t.scale.setScalar(size);
      t.position.set(((i % wide) - (inRow - 1) / 2) * size * 1.2, 0, (row - (rows - 1) / 2) * size * 1.4);
      g.add(t);
    }
    return g;
  }
  function near(rng, n, low, high, count = 3) {
    const list = [n];
    for (const step of rng.shuffle([1, -1, 2, -2, 3, -3])) if (list.length < count && n + step >= low && n + step <= high) list.push(n + step);
    return rng.shuffle(list);
  }
  function count(rng, hard) {
    const n = Math.min(20, 1 + rng.int(3) + Math.floor(hard * 1.4));
    const thing = things(rng, 1, 'toy')[0];
    const options = near(rng, n, 1, 20);
    return { say: 'How many can you count?', draw: (g) => heap(g, thing, n), size: [6, 1.8 + Math.ceil(n / 5) * 0.85], choices: options.map((v) => card(v)), right: options.indexOf(n), after: `${n}!` };
  }
  function sum(rng, hard) {
    const take = hard > 5 && rng.next() < 0.5;
    const top = hard < 3 ? 5 : 10;
    const total = 2 + rng.int(top - 1);
    const a = take ? total : 1 + rng.int(total - 1);
    const b = take ? 1 + rng.int(total - 1) : total - a;
    const answer = take ? a - b : total;
    const thing = things(rng, 1, 'toy')[0];
    const options = near(rng, answer, 0, 10);
    return {
      say: take ? `${a} take away ${b}. How many are left?` : `${a} and ${b}. How many altogether?`,
      draw: (g) => {
        const left = heap(g, thing, a, 3, 0.62);
        left.position.x = -1.7;
        K.label(g, take ? '−' : '+', 1, '#17305c', [0, 0.6, 0]);
        const right = heap(g, thing, b, 3, 0.62);
        right.position.x = 1.7;
        if (take) right.traverse((m) => { if (m.isMesh) m.material = K.mat(0xc4d0df); });
      },
      size: [6.4, 3.4], choices: options.map((v) => card(v)), right: options.indexOf(answer), after: `${answer}!`
    };
  }
  function more(rng, hard) {
    const least = hard > 3 && rng.next() < 0.5;
    const plates = hard > 5 ? 3 : 2;
    const top = 3 + Math.min(5, hard);
    const amounts = rng.shuffle(Array.from({ length: top }, (_, i) => i + 1)).slice(0, plates);
    const thing = things(rng, 1, 'toy')[0];
    return {
      say: least ? 'Which plate has the fewest?' : 'Which plate has the most?',
      choices: amounts.map((n) => { const g = K.group(); heap(g, thing, n, 3, 0.42); return g; }),
      right: amounts.indexOf(least ? Math.min(...amounts) : Math.max(...amounts)), gap: 2.2
    };
  }

  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const WORDS = ['cat', 'dog', 'pig', 'bee', 'fish', 'frog', 'bear', 'apple', 'pear', 'car', 'bus', 'boat', 'plane', 'ball', 'star', 'heart', 'tree', 'cup', 'hat', 'key', 'egg', 'house', 'rabbit', 'carrot', 'banana', 'rocket', 'elephant', 'umbrella', 'orange', 'mushroom'];
  function letters(rng, hard) {
    if (hard < 3) {
      const options = rng.shuffle([...LETTERS]).slice(0, 3);
      const right = rng.int(3);
      const small = hard > 0;
      return { say: `Find the letter ${options[right]}!`, draw: (g) => { const c = card(options[right], COLORS.pink); c.scale.setScalar(1.7); g.add(c); }, size: [4.6, 2.6], choices: options.map((l) => card(small ? l.toLowerCase() : l)), right, after: options[right] };
    }
    const words = rng.shuffle(WORDS);
    const word = words[0];
    const others = words.filter((w) => w[0] !== word[0]).slice(0, 2);
    if (hard < 6) {
      const options = rng.shuffle([word, ...others]);
      return { say: `${word}. Which letter does ${word} start with?`, draw: (g) => { const t = K.toy(word); t.scale.setScalar(1.8); g.add(t); }, size: [4.6, 2.8], choices: options.map((w) => card(w[0].toUpperCase())), right: options.indexOf(word), after: `${word[0].toUpperCase()}, ${word}!` };
    }
    const options = rng.shuffle([word, ...others]);
    return { say: 'Read the word. Which picture is it?', draw: (g) => { const c = card(word, COLORS.pink); c.scale.setScalar(1.25); g.add(c); }, size: [5, 2.4], choices: options.map((w) => K.toy(w)), right: options.indexOf(word), after: `${word}!` };
  }

  const NAMES = { cube: 'cube', ball: 'ball', cone: 'cone', drum: 'cylinder', star: 'star', heart: 'heart' };
  function shapes(rng, hard) {
    const n = hard < 3 ? 3 : 4;
    if (hard < 4) {
      const options = things(rng, n, 'solid');
      const right = rng.int(n);
      return { say: `Find the ${NAMES[options[right].toy]}!`, choices: options.map(toyOf), right };
    }
    // Colour and shape together
    const colors = rng.shuffle(PAINT).slice(0, 2);
    const solids = rng.shuffle(SOLIDS).slice(0, 2);
    const options = rng.shuffle(colors.flatMap((color) => solids.map((toy) => ({ toy, color }))));
    const right = rng.int(4);
    return { say: `Find the ${options[right].color} ${NAMES[options[right].toy]}!`, choices: options.map(toyOf), right };
  }

  async function ask(q) {
    const gap = q.gap || 1.55;
    const perRow = q.perRow || q.choices.length;
    const rows = Math.ceil(q.choices.length / perRow);
    const count = q.items ? q.items.length : 0;
    const step = count > 6 ? 0.95 : 1.12;
    const topH = q.items ? 2 : q.draw ? q.size[1] : 0;
    const wide = Math.max(perRow * gap, count * step, q.draw ? q.size[0] : 0) + 0.5;
    const deep = topH + rows * gap + (topH ? 0.6 : 0);
    const topZ = -deep / 2 + topH / 2;
    const firstZ = deep / 2 - (rows - 0.5) * gap;
    let hole = null;
    K.island(wide + 0.5, deep + 0.5, q.ground || 0xbfe8ff, 0x7fb4e0);
    if (q.items) q.items.forEach((item, i) => {
      const at = K.group(K.world, (i - (count - 1) / 2) * step, 0, topZ);
      if (item) at.add(item);
      else hole = Object.assign(at, { userData: { mark: mark(at) } });
      K.grow(at, step * 0.86, i * 60);
    });
    if (q.draw) q.draw(K.group(K.world, 0, 0, topZ));
    K.view(wide, deep * 0.72 + 1.5, [0, 0.35, 0], 0.72);
    K.say(q.say);
    const { misses, object } = await K.choose(q.choices, q.right, { z: firstZ, gap, perRow, size: q.choiceSize || 1.05 });
    if (hole) {
      hole.userData.mark.visible = false;
      const spot = object.parent.position;
      hole.add(object);
      object.position.set(spot.x - hole.position.x, 0.6, spot.z - hole.position.z);
      object.scale.setScalar(1);
      await K.to(object.position, { x: 0, y: 0, z: 0 }, 420, 'both');
    }
    if (q.after) K.say(q.after, false);
    await K.wait(q.after ? 900 : 450);
    return misses;
  }

  return { ask, card, mark, things, toyOf, heap, near, pattern, grows, odd, count, sum, more, letters, shapes, PAINT, SOLIDS };
})();
