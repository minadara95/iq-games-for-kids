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
  logic: {
    label: 'Logic',
    emoji: '🧩',
    description: 'Mazes, patterns, memory and planning puzzles that grow with the child.',
  },
  coding: {
    label: 'Coding',
    emoji: '🚦',
    description: 'First steps in programming with picture blocks: order, repeat, and choose.',
  },
};

// `ui.settings` lists [selector, label, closesPanel] for the game's own buttons that
// belong behind the gear; `ui.hint` shows a gesture demo in games without a start screen.
// `name` is the one-word label under each home-page bubble (keep it short for kids)
const GAME_META = {
  'wonder_snake_3d.html': {
    name: 'Snake',
    emoji: '🐍',
    description: 'Eat fruits and golden stars, dodge obstacles, and reach the Rainbow Portal across 6 3D levels.',
    ui: { settings: [['#hud-levels-btn', 'Levels', true], ['#cam-btn', 'Camera'], ['#sound-btn', 'Sound']] },
  },
  '3d_map_goaround.html': {
    name: 'Explore',
    emoji: '🚗',
    description: 'Roam 3 voxel worlds on foot or in a Turbo Kart, collect 50 stars, and take on dinosaurs with a blaster, bow or sword until the giant one arrives.',
    ui: { settings: [['#menu-btn', 'Change map', true], ['#hud-kart-btn', 'Kart', true], ['#sound-btn', 'Sound']] },
  },
  'racing.html': {
    name: 'Racing',
    emoji: '🏁',
    description: 'Pick a car, motorbike, horse, UFO, rocket or train, switch lanes, dodge friendly dinosaurs, and race to collect 50 golden stars.',
    ui: { settings: [['#menu-btn', 'Change ride', true], ['#sound-btn', 'Sound']] },
  },
  'wonder_fishing_3d.html': {
    name: 'Fishing',
    emoji: '🎣',
    description: 'Cast your line, hook rare fish, fill your Dex, and conquer scenic fishing coves.',
    ui: { settings: [['#btn-levels', 'Levels', true], ['#btn-dex', 'Fish book', true], ['#btn-relax', 'Timer'], ['#btn-audio', 'Sound']] },
  },
  'wonder_football_3d.html': {
    name: 'Football',
    emoji: '⚽',
    description: 'Aim your kick power and arc to score goals across fun 3D stadium levels.',
    ui: { hint: 'pull', settings: [['#btn-levels', 'Levels', true], ['#btn-scoreboard', 'Scores', true], ['#btn-reset', 'Start again', true], ['#btn-undo', 'Undo kick', true], ['#btn-cam', 'Camera'], ['#btn-penalty', 'Water'], ['#btn-mute', 'Sound'], ['#hud-numbers', 'This level']] },
  },
  'wonder_golf_3d.html': {
    name: 'Golf',
    emoji: '⛳',
    description: 'Drag to aim and putt across colorful mini-golf courses with smooth 3D physics.',
    ui: { hint: 'pull', settings: [['#btn-course-menu', 'Levels', true], ['#btn-scorecard', 'Scores', true], ['#btn-reset', 'Move ball back', true], ['#btn-cam', 'Camera'], ['#btn-penalty', 'Water penalty'], ['#btn-sound', 'Sound'], ['#hud-numbers', 'This hole']] },
  },
  'sky_wonder_world.html': {
    name: 'Sky',
    emoji: '🦋',
    description: 'Soar above the clouds with butterflies, eagles, and hot air balloons while collecting stars.',
    ui: { settings: [['#sound-btn', 'Sound'], ['#time-btn', 'Light'], ['#cam-reset-btn', 'Camera'], ['#chase-btn', 'Dragons']] },
  },
  'underwater_wonder_world.html': {
    name: 'Ocean',
    emoji: '🐬',
    description: 'Dive into a vibrant coral reef with whales, dolphins, and crabs to gather golden starfish.',
    ui: { settings: [['#sound-btn', 'Sound'], ['#time-btn', 'Light'], ['#cam-reset-btn', 'Camera'], ['#chase-btn', 'Sharks']] },
  },
  'wonder_world_sandbox.html': {
    name: 'Nature',
    emoji: '🌳',
    description: 'Wander a peaceful living world, climb rolling hills, splash by the lake, and meet animals.',
    ui: { settings: [['#sound-btn', 'Sound'], ['#time-btn', 'Light'], ['#cam-reset-btn', 'Camera'], ['#chase-btn', 'Chasers']] },
  },
  'wonder_bakery_3d.html': {
    name: 'Bakery',
    emoji: '🎂',
    description: 'Bake rising 3D cakes, swirl creamy frosting, tap to place toppings, and fulfill 5 bakery orders.',
    ui: { settings: [['#btn-spin', 'Spin'], ['#btn-sound', 'Sound']] },
  },
  'wonder_bot_3d.html': {
    name: 'Robots',
    emoji: '🤖',
    description: 'Snap together legs, cores, arms, and heads with bouncy 3D physics to complete 5 robot blueprints.',
    ui: { settings: [['#btn-spin', 'Spin'], ['#btn-sound', 'Sound']] },
  },
  'explore_3d_shapes.html': {
    name: 'Shapes',
    emoji: '🧊',
    description: 'Spin, unfold, and explore 3D geometry shapes with faces, edges, vertices, and sound.',
    ui: { hint: 'look', settings: [['#btn-sound', 'Sound']] },
  },
  'honey_drop_3d.html': {
    name: 'Honey',
    emoji: '🍯',
    description: 'Swipe through the ropes and drop the honey to a hungry bear, with bubbles, cushions and wind in 50 levels.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'play_box_3d.html': {
    name: 'Toy Box',
    emoji: '🧸',
    description: 'Match shadows, sort toys, thread beads, solve mazes, count, and read the clock in 30 little table games.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'number_friends_3d.html': {
    name: 'Numbers',
    emoji: '🔢',
    description: 'Number friends as tall as their value: put them together, cut them in two, and open every door in 30 levels.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'wacky_wheels_3d.html': {
    name: 'Builder',
    emoji: '🛠️',
    description: 'Build a car or a balloon plane from wood, wheels, engines, fans and balloons, then roll or fly to the flag in 24 courses.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'little_town_3d.html': {
    name: 'Town',
    emoji: '🏘️',
    description: 'Play freely in six places: cook silly soup, fix a car, invent toys, sort parcels, plant car trees and style hair.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'machine_lab_3d.html': {
    name: 'Machines',
    emoji: '⚙️',
    description: 'Try a lever, pulley, ramp, wheel, wedge and screw, and see how a tiny chick can lift an elephant.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'splash_3d.html': {
    name: 'Water',
    emoji: '💧',
    description: "Dig tunnels through the sand so water, or steam, runs to the elephant's bath and washes the ducks, in 44 levels.",
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'silly_story_3d.html': {
    name: 'Story',
    emoji: '🍓',
    description: 'A cartoon without words: tap things in a funny order to help Moppet catch a cheeky berry in 12 scenes.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'sky_palace_3d.html': {
    name: 'Palace',
    emoji: '🏰',
    description: 'Turn bridges and raise stones in an impossible palace, and find the way to the top in 24 levels.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'car_jam_3d.html': {
    name: 'Car Jam',
    emoji: '🚗',
    description: 'Slide the cars out of the way so the red car can leave the car park, in 32 levels.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'shadow_magic_3d.html': {
    name: 'Shadow',
    emoji: '🔦',
    description: 'Turn strange shapes in the light until their shadow becomes a picture, in 30 levels.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'bead_tray_3d.html': {
    name: 'Beads',
    emoji: '🟡',
    description: 'Turn and flip strings of beads until they fill the whole tray, in 32 levels.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'tangram_3d.html': {
    name: 'Tangram',
    emoji: '🔷',
    description: 'Put colorful shapes together to make animals, boats and houses, in 32 levels.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'zoo_finder_3d.html': {
    name: 'Zoo',
    emoji: '🦉',
    description: 'Help the owl find the right animals with picture cards: choose, line up, count, send home and feed, in 40 levels.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'reef_school_3d.html': {
    name: 'Reef',
    emoji: '🐠',
    description: 'A little fish teacher leads calm games of matching, sorting, patterns and counting, with no score or clock.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'animal_class_3d.html': {
    name: 'Class',
    emoji: '🐰',
    description: 'Letters, words, numbers, shapes and patterns that adapt to the child, a library to choose from, and presents for the playroom.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'rolly_maze_3d.html': {
    name: 'Rolly',
    emoji: '🔴',
    description: 'Roll a cheerful ball through 40 mazes, pushing, pulling and joining blocks to clear the way.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'puzzle_party_3d.html': {
    name: 'Puzzles',
    emoji: '🧩',
    description: '50 riddles: patterns, the odd one out, fitting pieces, picture grids, and first moves with chess friends.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'daily_brain_3d.html': {
    name: 'Daily',
    emoji: '🧠',
    description: 'Five short brain games a day that get easier or harder with the child, and a sticker for each.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'pawn_castle_3d.html': {
    name: 'Castle',
    emoji: '🏰',
    description: 'Help a little pawn reach the castle with pairs, memory boxes, garden mazes and a ring tower.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'color_pipes_3d.html': {
    name: 'Pipes',
    emoji: '🟢',
    description: 'Join matching colours with pipes that never cross and fill the board, from 4 by 4 up to 8 by 8.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'code_kart_3d.html': {
    name: 'Karts',
    emoji: '🏎️',
    description: 'Line up arrow blocks to drive the kart home through 72 levels with stars, cones and traffic lights.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'light_robot_3d.html': {
    name: 'Lights',
    emoji: '💡',
    description: 'Give a small robot its orders and light every blue tile, with jumps and repeats in 42 levels.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
  'critter_code_3d.html': {
    name: 'Critters',
    emoji: '🐶',
    description: 'Drag picture blocks to walk, jump, repeat and choose, then make your own game and act out a story.',
    ui: { settings: [['#sound-btn', 'Sound']] },
  },
};

module.exports = { CATEGORY_META, GAME_META };
