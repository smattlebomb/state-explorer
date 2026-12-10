# 🗺️ State Explorer

An iPad-first web app (PWA) that helps kids (about ages 6–10) learn geography — the 50 US states, Canada, and the world — and practice mathematics, starting with multiplication facts through 12 × 12.

The home screen has a top-level **🌍 Geography** / **🔢 Math** subject switcher. Geography is everything that was already in the app (USA, Canada, World, and all the map games). Math starts with Multiplication Flashcards. The last subject she picked is remembered (in its own storage key, separate from geography progress).

- **Learn**: tap any state to see and hear its name. States you've explored stay lit up.
  - **🏷️ Keep names on the map** (a switch right on the Learn screen, also in Settings, **off by default**): when ON, every state she taps keeps its name on the map. The names build up as she explores, and the tiny Northeast states show theirs in their callout boxes. **🧹 Clear names** wipes them. When OFF, only the last state she tapped is labeled.
  - **🧭 Region tour** walks through one region at a time. It first shows the whole region on the full map and says where it is, then zooms in and visits each state in it from north to south.
- **Find It**: "Tap Ohio!" You get 3 tries, then the app shows you where it is. A round **"i" hint button** gives up to 2 hints per state:
  1. **Shape:** the state's outline on its own card, to match against the map.
  2. **Region:** the state's whole region is shaded, with "It's in the West, the left side of the map."
- **Name It**: one state glows. Pick its name from 4 big buttons.
- **🧩 Match** (USA Geography home): like a school map test. Pick All 50 or a region. The map shows that region zoomed in, with a numbered badge on each state (the numbers are shuffled at the start of every round, including after ↺ Restart, Play again, Retake and Next region, and never repeat the previous round's assignment; the tiny Northeast states keep their callout boxes, only the number inside changes). Beside or below the map is a list of numbered blanks.
  - **🎈 Practice | 📝 Test** is a small switch on the Match region picker (it remembers your last choice; Practice is the default).
  - **Word bank** (on by default, in both modes): name tiles to drag into a blank, or tap a tile then tap a blank. You can also drop a tile on the state (or callout box) on the map. Tap a filled blank to take the name back. Word bank off: type each name (no autocorrect). Case, extra spaces, periods, "N." / "S." / "W.", postal abbreviations ("NJ") and common short forms ("Mass", "Penn", "W. Va") are accepted.
  - **Practice:** each blank is checked as soon as it is filled. Right locks in green with a ✓. Wrong gently shakes and the name goes back ("Try again!"). Finish with Play again / Pick another region.
  - **Test:** no feedback while she works; names just sit in the blanks and can be moved freely. Tap **Grade** (it asks first if some blanks are empty). Results show X / N and a percent, the right name for every miss, and the map in green/red. Then **Retake** or **Next region** (All 50 → Northeast → Southeast → Midwest → Southwest → West → All 50).
  - The region picker shows each region's saved Test result: best, last, tries, date, and whether the word bank was on. Everything (mode, word bank, Test results) lives in `state-explorer:match:v1`. Match never changes stars, streaks or mastery.
- **📝 Test:** a big card on the home screen. All 50 states, in a random order, for Find It or Name It. One try per state, no hints, and no right/wrong feedback until the end. Zoom still works (a pinch or pan never counts as an answer). You can stop with a confirm. The results show x/50 and a percent, a map colored green/red, and a list of misses (what you picked vs the right answer). Your best completed score is saved on My Map.
- **Quiz or Practice:** the setup screen before Find It or Name It has two big buttons.
  - **🏆 Quiz** is graded: stars, streak, mastery and an end-of-round score.
  - **🎈 Practice** has no score at all: unlimited tries, free hints, and a **👀 Show me** button.
  - On the same screen, pick **All 50** or one region. The Find It and Name It cards on the home screen say "Choose your states ➜" so this step is easy to find.
- **Home "Practice next" card:** the big **👆 Find It** button starts the suggested region (the one with the smallest share mastered). Below it, a **"Pick a different region"** row has a chip for each of the 5 regions plus **All 50**, each showing its emoji, region color and mastered count. A chip starts Find It for that region right away, using the current Quiz/Practice choice (shown on the card).
- **Keep names on the map** (on by default): once she gets a state right, its name stays printed on it for the rest of the round. That lets her find the remaining blank states by elimination. The tiny Northeast states show their names inside their callout boxes.
- **Zoom the map:** pinch to zoom and drag to pan on an iPad, or use the big **+**, **−** and **↺** buttons (1×–8×). The map stays in bounds, state taps still work while zoomed, and zoom resets when you change screens. The page itself does not pinch-zoom.
- **Region colors** (on by default): every state is colored by its region, using 5 colorblind-friendly hues with white borders and a small legend. Turn it off in ⚙️ Settings for a harder blank-map challenge.
- **Game feel:** Ollie the explorer owl reacts to every answer.
  - A right answer pops the state with a gold outline and a ✓, with confetti and a cheer word, and builds a combo (🔥 at 3 in a row, 🚀 at 5).
  - A wrong answer gets a gentle wobble and an "oops", never anything harsh.
  - Stars fly in at the end of a round, and newly mastered states sparkle.
  - Optional soft sound effects are generated in the browser, so there are no audio files.
- Each Quiz round earns 1–3 ⭐, there's a daily 🔥 streak, and **My Map** shows every state as Mastered, Learning, or New, grouped by region with a progress bar for each.

## 🇺🇸 USA · 🇨🇦 Canada · 🌍 World

A big switcher at the top of Home picks the map. **USA** is the default and has every card and game described above, unchanged.

- **🌍 World:** an explore/learn map.
  - **Zooming in:** tap a continent to zoom into it, then a region (Western Europe, Southeast Asia, the Caribbean…), then tap any of the 195 countries to see and hear its name and capital. **⬆ Back** goes up one level. Big buttons under the map do the same as tapping it.
  - **Tiny countries:** Vatican City, Monaco, Tuvalu and the other micro-states and small islands get round dots so they're easy to tap.
  - **Other places:** Taiwan, Kosovo, Greenland, Puerto Rico and similar places can be tapped too. They say they aren't one of the 195 countries.
  - **USA and Canada:** picking **Canada** offers **🇨🇦 Explore Canada's provinces**. Picking the **United States** offers **🇺🇸 Explore the 50 states**, which opens the USA Learn map.
  - **Zoom:** goes up to 20× on the World map and 12× on the Canada map (8× on the USA map).
- **🇨🇦 Canada:** tap the 10 provinces and 3 territories to see each name, whether it's a province or territory, and its capital. Prince Edward Island has its own callout box out in the Atlantic.
- **🔎 US counties** (USA only, explore only, not graded): in USA **Learn**, tap a state, then **🔎 Counties in …**. That shows the state's counties.
  - **Tapping:** tap one to see its name and state (Franklin County, Ohio · Orleans Parish, Louisiana). Tap another state to switch to its counties.
  - **Zoom:** goes to 16× from the whole-state view; the state games stay at 8×.
  - **Download and offline:** county shapes download only the first time, and after that they work offline. See `src/data/COUNTIES_NOTES.md`.
- **Both maps:** they use the same pinch / drag / **+ − ↺** zoom as the USA map, and a pinch or drag never counts as a tap. Region colors follow the same ⚙️ Settings switch.
- **🎮 World and Canada games** (on those Home tabs): **Find It**, **Name It** and **📝 Test**. They work just like the USA games:
  - **Quiz:** stars, combos and mastery (right 3 times in a row).
  - **Practice:** no score, unlimited tries, 👀 Show me.
  - **Find It hints:** 2 free hints (the shape, then the region), and a dashed circle after 2 misses.
  - **🌍 World scope:** pick **all 195 countries**, a **continent**, or a **UN region** (Western Europe, the Caribbean, Southeast Asia…). Tiny countries keep their tap dots. Taiwan, Kosovo, Greenland and other places that aren't among the 195 are never asked.
  - **🇨🇦 Canada scope:** all 13 provinces and territories. Prince Edward Island keeps its callout box.
  - **📝 Test:** asks every item in the chosen scope once, in random order, with one try each. There are no hints and no right/wrong until the end; it only says "Answer recorded" and shows a counter like 12/44. **Stop** asks first. The results show x/N and a percent, a green/red map, and each miss (what she picked vs the right answer). The best completed score is saved per scope and per mode.
  - **📊 My Map:** each layer has its own, showing that layer's mastery, stars, streak and test bests.
- **🏛️ Capitals** (a gold card on every Home tab): **State Capitals** (50), **Province & Territory Capitals** (13) and **Country Capitals** (195; display-only places are never asked).
  - **🔍 Learn:** tap a place to see and hear its capital, with a ⭐ capital dot on the map and a note for unusual cases. For example: South Africa has 3 capitals; Bolivia uses Sucre, but its government works in La Paz; Albany is the capital, not New York City.
  - **🏆 Quiz / 🎈 Practice / 📝 Test**, scoped like the place games (World: all, a continent or a region; USA: all 50 or a region; Canada: all 13). There are two kinds of question:
    - **"What's the capital of Ohio?"**: 4 big capital buttons.
    - **"Which state has the capital Columbus?"**: tap the map. Tiny countries keep their dots, and PEI keeps its box.
  - **Wrong answers still teach:** "Lansing is the capital of Michigan." The capital dot appears after each answer.
  - **Test misses** show the capital she picked vs the right one, or the place she tapped vs the right one.
  - **Separate progress:** capitals have their own mastery, stars, streak and test bests in their own saves: `state-explorer:us-capitals:v1`, `state-explorer:world-capitals:v1` and `state-explorer:canada-capitals:v1`. Knowing where Ohio is doesn't count as knowing Columbus. Resetting capitals (on **📊 My Capitals**) never touches the place games, and the other way round.
- **Separate saves:** World and Canada progress live in their own saves (`state-explorer:world:v1`, `state-explorer:canada:v1`). They never read or change the USA save (`state-explorer:v1`). Resetting one layer on its My Map leaves the others alone. Settings (read-aloud, sounds, region colors, keep names) are shared.
- **Loaded only when needed:** the World and Canada maps download the first time you open them, so the USA app doesn't get any bigger to start.

Everything runs on the device: no backend, no accounts, no analytics, no ads, no external links. Progress is saved in the browser's `localStorage`. The map data (us-atlas) is bundled with the app, so it doesn't need the internet.


## 🔢 Math

The first Math activity is **Multiplication Flashcards**, for facts from 1 × 1 through 12 × 12 (144 facts). A setting can include 0s (0 × 0 through 12 × 0 and 0 × 12), **off by default**.

- **Pick your tables:** multi-select chips for 1–12, plus **All**. A fact is included if at least one factor is in the selected set.
- **Practice:** a short set of facts (up to 12). Two answer styles:
  - **Number pad** (default): she types the product on a big on-screen keypad.
  - **Flip the card:** tap to reveal the answer, then mark **I got it** or **Not yet**.
- **Quiz:** 10, 20, or all selected facts. One official answer each, then a score at the end. Answer with the number pad or **4-choice** multiple choice. Best scores are saved (by length and answer mode).
- **No timer by default.** An optional **relaxed timer** (25 seconds, in Settings) is a soft cue only. If time runs out, the app shows the answer gently — it is not a buzzer or a fail-by-default.
- **On a miss:** supportive wording, the correct product, and a visual array (rows of dots / groups-of) so she can see what the fact means. Missed facts are retried at the end of the round; only the first answer counts toward mastery and the quiz score.
- **🟩 My Facts:** a 1–12 × 1–12 grid colored and marked by mastery (★ mastered, ● learning, ○ new). Tap a square to see the fact, the product, and a tiny array. A grown-ups long-press can reset math progress without touching geography.
- **Mastery:** 3 correct first answers in a row = mastered; a miss resets the streak. Practice and Quiz both count. Spaced repetition favors missed and new facts, with some review of mastered ones.
- Math progress, table choices, the last subject, and best quiz scores live in `localStorage` under **`state-explorer:math-mult:v1`**. Existing geography keys are unchanged. Everything works offline.

## Live app

The app is hosted on GitHub Pages (HTTPS, free, existing GitHub account):

**https://smattlebomb.github.io/state-explorer/**

On an iPad, open that link in Safari, then **Share → Add to Home Screen**. Because it's HTTPS, the service worker can cache the app for offline use.

The GitHub Actions workflow builds with `VITE_BASE_PATH=/state-explorer/` so asset URLs, the PWA manifest, and the service worker all live under that subpath. Local `npm run dev` and `npm run preview` stay at `/` unless you set `VITE_BASE_PATH` yourself.

## Requirements

- Node.js 20 or newer (built and tested with Node 22) and npm.

## Run it locally

```bash
cd ~/Projects/state-explorer
npm install          # first time only
npm test             # unit + screen tests (Vitest; screen tests run in jsdom)
npm run build        # type-check + production build into dist/
npm run preview      # serve the build at http://localhost:4173
```

For development with hot reload, use `npm run dev` (http://localhost:5173). Press `Ctrl+C` to stop either server.

## Open it on an iPad on the same Wi-Fi

1. On the Mac, build and serve it on your local network:

   ```bash
   npm run build
   npm run preview -- --host
   ```

   Vite prints something like `➜ Network: http://192.168.1.23:4173/`.
   (You can also find the Mac's IP address with `ipconfig getifaddr en0`.)
   If a preview server is already running, you don't need to restart it after a new `npm run build`: it serves whatever is in `dist/`. Just reload the page on the iPad. Over the plain-`http://` Wi-Fi address there's no offline cache in the way. Over HTTPS, the service worker picks up the new version after a reload or two.
2. On the iPad (same Wi-Fi), open **Safari** and go to that Network address, e.g. `http://192.168.1.23:4173/`.
   If macOS asks whether to allow incoming connections for `node`, click **Allow**.
3. Optional: tap **Share → Add to Home Screen** for a full-screen app icon. It works in landscape and portrait.
4. When you're done, press `Ctrl+C` on the Mac to stop the server.

> **Offline caveat:** iPadOS only turns on the offline cache (service worker) for pages served over **HTTPS** or from `localhost`. Over the plain `http://192.168.x.x` address, the app works fine while the Mac is serving it, but it **won't work offline yet**. For true offline use from the home screen, serve the `dist/` folder from any HTTPS static host. It's a static site, so no server code is needed. See BUILD_STATUS.md → *Next steps*.

## Regions (standard 5-region split)

| Region | States |
| --- | --- |
| **Northeast** (11) | Connecticut, Delaware, Maine, Maryland, Massachusetts, New Hampshire, New Jersey, New York, Pennsylvania, Rhode Island, Vermont |
| **Southeast** (12) | Alabama, Arkansas, Florida, Georgia, Kentucky, Louisiana, Mississippi, North Carolina, South Carolina, Tennessee, Virginia, West Virginia |
| **Midwest** (12) | Illinois, Indiana, Iowa, Kansas, Michigan, Minnesota, Missouri, Nebraska, North Dakota, Ohio, South Dakota, Wisconsin |
| **Southwest** (4) | Arizona, New Mexico, Oklahoma, Texas |
| **West** (11) | Alaska, California, Colorado, Hawaii, Idaho, Montana, Nevada, Oregon, Utah, Washington, Wyoming |

This is the common classroom five-region split, with Maryland and Delaware in the Northeast. A unit test checks that all 50 states appear exactly once.

Where each region sits on the map (used by the region hint and the region tour):

| Region | Where |
| --- | --- |
| Northeast | the top right of the map |
| Southeast | the bottom right of the map |
| Midwest | the top middle of the map |
| Southwest | the bottom middle of the map |
| West | the left side of the map (Alaska and Hawaii are the insets at bottom left) |

### Region colors

Each region has its own hue, based on the colorblind-safe Okabe–Ito palette. No two regions are told apart only by red vs. green.

| Region | Hue | Map tints (alternated so bordering states differ) |
| --- | --- | --- |
| Northeast | blue | `#8fc9ee` `#b5dcf6` `#68b3e3` |
| Southeast | bluish green | `#7fd3b5` `#a9e3cd` `#55c19b` |
| Midwest | warm yellow | `#f3e47a` `#f9efab` `#e8d244` |
| Southwest | orange | `#f5bd5a` `#f9d595` `#eea52c` |
| West | purple | `#c3aee8` `#d9cbf2` `#b39be0` |

Which tint each state gets is worked out automatically from the real borders, so that no two bordering states in the same region share a tint (a unit test checks this). State labels are dark text with a white outline, and every tint has at least 7:1 contrast with the label text.

## How scoring and practice work

- **Quiz vs. Practice.** Everything below about stars, streaks and mastery applies to **Quiz** rounds.
  - **Practice** rounds never change stars, the streak, or mastered states, and show no score, grade or combo counter.
  - Practice has unlimited tries and free hints, and **👀 Show me** appears after the first miss.
  - One thing Practice does do: a state she misses there gets a **"needs work"** flag, so it comes up more often (weight ×8) in later rounds. The flag clears the next time she answers that state in a Quiz, or gets it on the first try in Practice.
- **Correct** means correct on the **first try, with no hints**. **Mastered** means correct 3 times in a row. Any miss resets that count.
- **Hints (Find It)** are free to use and unlock one at a time.
  - A state found on the first tap **with** a hint is recorded as *assisted*. That attempt doesn't count toward mastered, but it doesn't erase earlier progress either.
  - A round in which any hint was used earns **at most ⭐⭐**.
  - Hints are read aloud when read-aloud is on.
- **Stars per round** come from accuracy. In Find It, the 1st try is worth 1 point, the 2nd ½, the 3rd ¼, and a revealed answer 0. In Name It, a right answer is 1 and a wrong one 0. 90% or better earns ⭐⭐⭐, 60% or better ⭐⭐, and finishing at all earns ⭐.
- **Practice next (home screen):** suggests the region with the **smallest share** of mastered states. Ties go to the region she has started least. Once everything is mastered, it suggests an All 50 review.
- **Spaced repetition:** each round picks up to 10 states, weighted by how she's doing: just-missed ×8, new ×4, 1-in-a-row ×4, 2-in-a-row ×2, mastered ×1 (×2 if not seen for a week). A state missed in a round also comes back once at the end of that round for extra practice. That retry doesn't change the score.
- **Combo:** in Quiz rounds, first-try answers without a hint in a row build a combo. It shows ⚡ at 2, 🔥 at 3 (with a sparkle sound), and 🚀 at 5 (with a confetti celebration). Any miss or hint resets it. The combo is just for fun and doesn't change stars.
- **Daily streak:** finishing a Find It or Name It **Quiz** round counts as practicing that day. The streak stays alive if she plays today or played yesterday.
- **Reset progress:** on **My Map**, hold the "Grown-ups" button for 3 seconds, then confirm. Settings such as read-aloud are kept.

## Settings (⚙️ on the home screen)

| Setting | Default | What it does |
| --- | --- | --- |
| Spoken narration | Off | Speaks prompts, hints and state names (Web Speech API). Off for everyone until you turn it on in Settings. |
| Sound effects | On | Soft ding (right), boop (wrong), sparkle (combo) and fanfare (end of round), synthesized with the Web Audio API. Separate from read-aloud. |
| Region colors | On | Colors states by region. Off = plain blank map |
| Keep names on the map (Find It & Name It) | On | Correctly answered states stay labeled for the rest of the round. Also on the Quiz/Practice setup screen. |
| Keep names on the map (Learn) | **Off** | Every state tapped in Learn (and in the region tour) keeps its name. Also a quick switch on the Learn screen. |
| Include 0s (Math) | **Off** | Adds 0 × n and n × 0 facts to flashcards, quizzes, and My Facts. Saved in the math store. |
| Relaxed timer (Math quizzes) | **Off** | A gentle 25-second bar on each quiz question. If time runs out, the answer is shown — no extra penalty. |

The Quiz/Practice choice is remembered from the last time she picked it. Math table picks, answer style, quiz length, and last subject are remembered separately in the math store.

## Animations and reduced motion

- Every animation finishes in about 1.2 s or less, and the next question starts about 1.3 s after a right answer, so nothing slows her down.
- The pop, wobble and floating words use CSS and framer-motion. Confetti uses canvas-confetti. Both libraries are bundled into the app, so they work offline.
- If the iPad has **Settings → Accessibility → Motion → Reduce Motion** turned on:
  - there's no confetti;
  - states and the owl don't pop, wobble or jump;
  - stars fade in instead of flying;
  - a wrong answer is just a quick red fade.

## Project layout

```
src/
  data/states.ts      50 states (abbr, name, FIPS, region) + small-state list
  data/regions.ts     the 5 regions
  lib/quiz.ts         quiz engine: Quiz + Practice, hints, combo, newly-mastered (pure functions)
  lib/regionColors.ts region color tints (graph coloring over real borders)
  lib/sound.ts        Web Audio sound effects
  lib/celebrate.ts    confetti bursts (canvas-confetti)
  lib/hints.ts        hint wording (shown + spoken)
  lib/learnLabels.ts  which names Learn mode keeps on the map
  lib/regionProgress.ts  per-region progress, "practice next" suggestion, tour order
  lib/srs.ts          spaced repetition + mastery
  lib/streak.ts       daily streak
  lib/storage.ts      localStorage load/save + pure updaters
  lib/hittest.ts      tap → state (with near-miss forgiveness)
  lib/geo.ts          d3-geo AlbersUSA projection of the bundled us-atlas TopoJSON
  lib/worldMap.ts     world map: Natural Earth projection, continent → region → country levels, dots, colors
  lib/canadaMap.ts    Canada map: Lambert conic projection, PEI callout, colors
  lib/layers.ts       game layers (USA for capitals, World, Canada): scopes, names, capitals, hint wording
  data/capitalCoords.ts   where each capital is (for the capital dot; tested to land on its own place)
  lib/layerProgress.ts  World/Canada saves (own localStorage keys), same mastery/streak rules as the US
  lib/counties.ts     US counties: names (County/Parish/Borough/city), per-state shapes, tap dots, colors
  data/world.ts, data/canada.ts   countries, regions, capitals, provinces (see data/WORLD_NOTES.md, CANADA_NOTES.md)
  lib/speech.ts       Web Speech API read-aloud
  lib/mathFacts.ts    multiplication facts 0–12 / 1–12, table filters
  lib/mathMastery.ts  per-fact mastery + spaced repetition (own records)
  lib/mathRound.ts    practice/quiz grading, retry queues, 4-choice distractors
  lib/mathStorage.ts  state-explorer:math-mult:v1 load/save (subject + math progress)
  components/         USMap, ZoomMap (shared pinch/pan/zoom shell), WorldMap, Mascot (Ollie the owl), ShapeCard, RegionLegend, Toggle, buttons, long-press button
  screens/            Home (Geography / Math subject switcher), Setup (Quiz/Practice + region), Learn (+ region tour), Quiz (Find It + Name It),
                      Results, Progress, Settings (includes a Math section), World, Canada, Counties,
                      Layer* (World/Canada games + capitals on all layers: setup, game, results, My Map),
                      CapitalsLearn, MathHome, MathSetup, MathPlay, MathResults, MathFacts (+ screen tests)
  components/math/    NumberPad, ArrayHint (visual groups-of for a missed fact)
  test/render.tsx     tiny jsdom render/click helpers for the screen tests
scripts/
  make-icons.mjs      regenerates public/ icons (node scripts/make-icons.mjs)
  probe-geo.mjs       prints projected state positions (dev helper)
  build-world-topo.mjs, build-canada-topo.mjs   rebuild the simplified world / Canada map files
```

## ↺ Restart

Every play screen (Learn and region tour, Find It, Name It, the 50-state Test, Match Practice/Test, the World, Canada and State/Province/Country games including capitals, Capitals Learn, the World, Canada and Counties maps, and the math flashcards and quiz) has a small **↺ Restart** button right of 🏠 Home. It starts the round over from the very beginning with the same settings (fresh shuffle, answers cleared, map back to its framed view). If anything has been answered or placed it first asks "Start this round over?" (Restart / Keep going). It never touches saved stars, streaks, mastery, bests or Match Test results, and an abandoned Test is not recorded.
