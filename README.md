# 🫧 IQ Games Design for Pippi Anh Tu

36 3D games for young children, played right in the browser. The child taps a bubble with a picture they like: the bubble pops and the game opens.

![Home page](docs/home.jpg)

## Getting started

You need [Node.js](https://nodejs.org) 18 or later. There are no packages to install.

**Windows:** double-click `start_iq_games.vbs`. The server runs in the background and a message tells you when it is ready.

> The script closes any program that is using port 3001 before it starts.

**Any system:**

```
npm start
```

Then open <http://localhost:3001>. To use another port, set the `PORT` environment variable.

The games make no outside requests: the 3D library, fonts and CSS are all included in `public/assets/vendor/`.

## Playing offline on an iPad

The site can be installed as an app and played with no internet, for example on a plane. It must be opened over HTTPS (`localhost` works only on the same computer).

1. With internet, open the site in Safari and choose **Share → Add to Home Screen**.
2. Open the new icon. It saves every game by itself (about 2.5 MB). Open ⚙️ and wait for **Ready to play offline ✓**.
3. Turn on airplane mode at home and try a few games before the trip.

- Play from the icon, not the Safari tab. Safari may clear saved pages after a while, and the two keep separate stars.
- When there is internet, opening the home page fetches only the files that changed.
- In other browsers, press ⬇️ in ⚙️ to save the games.

## The games

| Bubble | What you do | Category |
| --- | --- | --- |
| Snake | Eat fruit and find the rainbow portal | Arcade |
| Builder | Build a car or a balloon plane from wood, wheels, engines, fans and balloons, then roll or fly to the flag (24 courses) | Arcade |
| Explore | Roam and drive in a world of blocks, battle dinosaurs with a blaster, bow or sword, and face a giant one after two minutes | Racing |
| Racing | Pick a car, motorbike, horse, UFO, rocket or train, then race and dodge dinosaurs | Racing |
| Fishing | Catch fish and collect every kind | Sports |
| Football | Kick the ball into the goal | Sports |
| Golf | Play mini golf | Sports |
| Sky | Fly with butterflies and hot air balloons | Exploration |
| Ocean | Dive among coral and whales | Exploration |
| Nature | Walk by the lake and meet rabbits and deer | Exploration |
| Bakery | Bake and decorate cakes | Creative |
| Robots | Put robots together | Creative |
| Town | Six places to play freely: soup, garage, toy machine, parcels, garden and salon. No score | Creative |
| Shapes | Explore 3D shapes | Learning |
| Honey | Cut the ropes to drop honey into the bear's mouth, with bubbles, spring cushions and wind (50 levels) | Arcade |
| Toy Box | Match shadows, sort, thread beads, solve mazes, count and read the clock (30 levels) | Learning |
| Numbers | Number friends as tall as their value: join them, cut them in two, open doors (30 levels) | Learning |
| Reef | A fish teacher leads matching, sorting, patterns and counting. No score, no clock (30 lessons) | Learning |
| Class | Letters, numbers, shapes and patterns. Adapts to the child or lets them choose, with a playroom | Learning |
| Machines | Lever, pulley, ramp, wheel, wedge and screw. Change them and see the push you need at once | Learning |
| Rolly | Roll a ball through mazes, pushing, pulling and joining blocks (40 levels) | Logic |
| Puzzles | Patterns, odd one out, fitting pieces, picture grids and first chess moves (50 levels) | Logic |
| Daily | 5 short challenges a day that adapt to the child, with stickers to collect | Logic |
| Castle | Lead a little pawn to the castle: pairs, memory cards, mazes and a ring tower (20 levels) | Logic |
| Zoo | Join picture cards to call the right animals: pick, line up, count, send home, feed. The ideas behind database questions, without words (40 levels) | Logic |
| Water | Dig tunnels so water or steam reaches the elephant's bath, past stones, mud and pipes (44 levels) | Logic |
| Story | A cartoon without words: tap things in a funny order to catch the berry (12 scenes) | Logic |
| Palace | Turn bridges and raise stones in an impossible palace, where near and far can touch (24 levels) | Logic |
| Car Jam | Slide the cars so the red car can leave (32 levels) | Logic |
| Shadow | Turn strange shapes until their shadow becomes a picture (30 levels) | Logic |
| Beads | Turn and flip strings of beads to fill the tray (32 levels) | Logic |
| Tangram | Put colorful shapes together to make a picture (32 levels) | Logic |
| Pipes | Join dots of the same colour and fill the board, from 4×4 to 8×8 (60 levels) | Logic |
| Karts | Line up arrows to drive the kart, with stars, cones and traffic lights (72 levels) | Coding |
| Lights | Give a robot orders to light the blue tiles, with jumps and repeats (42 levels) | Coding |
| Critters | Drag code blocks: steps, repeats and conditions (36 levels), then make your own game and story | Coding |

## Folder structure

```
├── public/                  Everything the browser is allowed to load
│   ├── index.html           Home page
│   ├── manifest.webmanifest  App name and icons for the Home Screen
│   ├── sw.js                Serves the saved copy when there is no internet
│   ├── assets/
│   │   ├── bubbles/         Bubble pictures, one SVG file per game
│   │   ├── css/             iq-ui.css (shared look), toy-kit.css, bubble-motion.css (motion), home.css
│   │   ├── js/              iq-ui.js (shared layer), toy-kit.js, toy-quiz.js (puzzle game builders), offline.js (saves the games), home.js
│   │   ├── vendor/          Three.js, GSAP, confetti, Fredoka font, built Tailwind CSS
│   │   ├── icons/           App icons
│   │   └── images/          Pippi and the cats, used on the banner
│   └── games/<category>/    Each game is one standalone HTML file
├── src/                     Server (plain Node.js)
│   ├── server.js            Entry point, serves files and /api/games
│   ├── render.js            Builds each page as the browser receives it
│   ├── offline.js           Lists every file to save, for /api/offline
│   ├── scan-games.js        Scans public/games to build the list
│   ├── catalog.js           Name, emoji, description and settings buttons of each game
│   ├── version.js           Adds a version to JS and CSS links so Cloudflare and browsers get updates at once
│   ├── inject.js            Adds the HOME button, favicon and shared look to every game
│   └── paths.js
├── styles/, tailwind.config.js   Source for building the Tailwind CSS
├── art/                     Large original pictures (source of the favicon and banner), not served
├── docs/ux-roadmap.md       UX/UI improvements made so far
└── start_iq_games.vbs       Quick start on Windows
```

Only `public/` is served to the browser. Do not put private files in it.

## Adding a game

1. Put the file at `public/games/<category>/my_game.html` and reload the home page. The game appears at once with its category's emoji.
2. Add a short name (one word), an emoji and a description to `GAME_META` in `src/catalog.js`, then restart the server.
3. Draw `public/assets/bubbles/my_game.svg`, with the same name as the game file and `viewBox="0 0 200 200"`. The picture is cropped to a circle.

To make the picture move, wrap the moving part in `<g class="m-...">`:

| Motion | Classes |
| --- | --- |
| Bob, float, jump | `m-bob` `m-float` `m-hop` `m-jump` `m-rise` |
| Sway, wave, flutter | `m-sway` `m-wave` `m-flag` `m-flutter` |
| Travel | `m-drive` `m-swim` `m-drift` `m-roll` |
| Spin, pulse, flicker | `m-spin` `m-pulse` `m-flicker` |

Do not put a `transform` attribute on the same element as an `m-...` class. Put it on an outer `<g>` instead.

## Shared look inside games

Every game gets the 🏠 button, the ⚙️ button and the settings panel without any extra code. The game pauses while the ⚙️ panel is open.

- **Move a game's button into ⚙️:** add `ui: { settings: [['#sound-btn', 'Sound']] }` to `GAME_META`. Add `true` at the end if pressing it should close the panel.
- **Start screen:** use the `.iq-start` frame with `.iq-art` (filled with the bubble picture), a `<button class="iq-play" data-icon="play">`, and `data-gesture="swipe"` to show a hand demonstrating the move. Choose from `tap` `swipe` `side` `stick` `look` `drag` `pull`. Add `data-keys="arrows space"` to show keys, only on devices with a mouse.
- **Save stars:** call `window.IQ?.progress(stars, max)`. The home page turns it into 1 to 3 stars: any, at least half, all.
- **Calmer effects:** skip confetti when `window.IQ?.calm` is `true`.
- **Steering:** `const stick = IQ.stick(canvas, { look(dx, dy) {} })`, then read `stick.x` and `stick.y` (−1 to 1) every frame. The first touch is the middle of the stick; a second finger or the right mouse button turns the camera.

## Building a puzzle game with toy-kit

24 of the games share `toy-kit.js` (`Kit`): 3D stage, toys, sound, voice, level picker, stars and win screen. `toy-quiz.js` (`Quiz`) has ready-made questions about patterns, counting, letters and shapes. The smallest game looks like this:

```html
<link rel="stylesheet" href="/assets/css/toy-kit.css">
<script src="/assets/vendor/three.min.js"></script>
<script src="/assets/vendor/confetti.js"></script>
<script src="/assets/js/toy-kit.js"></script>
<script src="/assets/js/toy-quiz.js"></script>
<script>
  Kit.start({
    title: 'My Game', gesture: 'tap', sky: ['#8fd8ff', '#fff4d0'],
    groups: [{ icon: '🧶', name: 'Patterns', count: 5 }],
    // at: level number within the group, index: level number within the whole game
    async start(group, at, index) {
      const misses = await Quiz.ask(Quiz.pattern(Kit.random(index + 1), at));
      Kit.done(Kit.starsFor(misses));
    }
  });
</script>
```

The level number is the seed for `Kit.random`, so a level is always the same. Check that every generated level can be solved. `Kit.lens(5)` gives a flat, far-away camera for pictures that play with depth.

If a game uses new Tailwind classes, rebuild the CSS:

```
npm install
```

```
npm run build:css
```

## How the home page works

- Bubbles drift gently and come to life **one after another** to invite the child to play, because tablets have no mouse hover.
- Press and hold a bubble to hear the game's name.
- The dice 🎲 picks a random game.
- The stars under a bubble are the best result, saved in that browser only.
- The rim colour shows the category.
- ⚙️ is for parents: turn sound on or off, and set a 20-second eye break after every 20 minutes of play (off by default).
- To start over: ⚙️ → 🗑️, then **hold** the Hold button for 2 seconds. Stars, levels, stickers and presents are erased in that browser. Sound settings, the chosen ride, and the games and stories the child made are kept. New games should start their storage keys with `iq_` so this button can erase them.
- If the device asks for *reduced motion*, the page stays still.
