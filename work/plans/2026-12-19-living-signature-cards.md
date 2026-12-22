# Living signature cards and the weekly static build

## Goal

The signature plate (name set huge over a year of ridgelines) works. This adds four animated takes
that give a visitor a reason to stop scrolling and keep watching, and serves the owner's cards as
files built once a week, so nobody waits for a serverless function.

Measured on 2026-12-19: Netlify answers in about 1.9s cold, raw.githubusercontent.com in about 0.3s.

Done when:

- `/:user/signature?layout=surf|breakout|swarm|board` each render, loop, and pass the rules below.
- `npm run cards:build` writes the owner's cards to `assets/live/`, and a weekly Action commits them.
- `npm test` and `npx eslint .` pass.

## The data worth dramatising

The real account: 2,398 contributions, 202 active days out of 371, best streak 25 days, quiet from
February to May, then 425 contributions in one week and 163 on 5 December. That is a story with a
climax near the end. Every layout must build towards that peak. Stars and followers stay off the card.

## Rules for every layout

Contract: `export function render<Name>(facts, theme, options)` returns `plate({...})`. `facts` is
documented by `src/cards/plates/signature/facts.js`. Read `src/svg/plate.js`, `motion.js` in the same
folder, and `src/cards/plates/signature.js` (the original, for tone and quality) before starting.

1. **CSS animation only.** The card plays in an `<img>`: no scripts, no external requests, no SMIL, no
   `offset-path`. Bake motion into `transform`/`opacity` keyframes with `keyframes()`.
2. **The hook lands at once.** At 0.2s the name is readable and something is already moving. Never open
   on an empty plate.
3. **Loops are seamless** and every loop has a payoff. No jump cut at the wrap.
4. **Still poster.** `plate()` turns all animation off for `prefers-reduced-motion`. So the plain,
   un-animated CSS state must itself be a finished composition with the final numbers. Check `--reduced`.
5. **Honest numbers.** Print only values from `facts`. The card is rebuilt weekly, so never print "live",
   "today" or "now".
6. **Deterministic.** Same input, same bytes. No `Math.random`, no `Date.now`; use a small seeded PRNG.
7. **Theme tokens only.** Cobalt is the default; `paper`, `dark` and `light` must also read well.
   `theme.bg` can be `'transparent'`, and `mixColor`/`inkOn` only accept `#rrggbb`, so guard them.
8. **Hostile input.** No weeks at all, all-zero days, a 43-character name, and names containing `<&"` must
   render valid XML with no `NaN`, `undefined` or `Infinity`, and no text running off the plate.
   Escape through `plateText` or `escapeXml`. Keep the name legible by shrinking, then `fitDisplay`.
9. **Cheap to play.** About 55 fps or better in the capture tool, at most 400 animated elements, no
   `filter` on anything that moves. Output at most 160 KB (swarm: 200 KB). Round coordinates to 0.1.
10. **Own namespace.** Prefix every class, id and keyframe with the layout name. `plate()` already owns
    `.d .m .ink .mut .hot .fade` and `plateFade/plateDraw/platePulse`.

Bold and poster-like wins over quiet and tasteful. Crisp flat shapes, big type, orange as the one hot
accent on cobalt. No gradients-for-decoration, no glow soup, no emoji.

### Files

Each layout owner writes only `src/cards/plates/signature/<layout>.js` and
`tests/signature-<layout>.test.js`. Nothing else is theirs to change. No git commands that write.

### Check your work by looking at it

```
CDP_PORT=9555 node tooling/scripts/capture_frames.js <layout> 0.2 1 3 6 10 15
CDP_PORT=9555 node tooling/scripts/capture_frames.js <layout> 1 --reduced
CDP_PORT=9555 node tooling/scripts/capture_frames.js <layout> 1 8 --data=long
CDP_PORT=9555 node tooling/scripts/capture_frames.js <layout> 1 8 --data=empty
CDP_PORT=9555 node tooling/scripts/capture_frames.js <layout> 1 8 --theme=paper
```

Each prints the frame rate and size, and writes a contact sheet to `work/snapshots/frames/<layout>*.png`.
**Open the PNG and look at it.** Fix overlaps, clipped text, dead areas and weak contrast, then repeat.
Expect at least three rounds. Then run `node --test tests/signature-<layout>.test.js` and
`npx eslint src/cards/plates/signature tests/signature-<layout>.test.js`.

---

## A. Surf (`surf.js`, `renderSurf`): "the year, surfed"

The closest relative of the original. The ridgelines become a sea, and someone rides it.

- Plate 1200 x about 650. Header row as in the original (role left, `@login` right, baseline y=44). The name
  fills the width in the display face, its feet standing in water like a monument.
- **Front wave = the real year.** One smooth closed shape across the plate from `facts.weeks` totals,
  square-root scaled, smoothed so it reads as water and not as a chart, with a cream crest line. The peak week
  must tower: it rises to about the middle of the letters. The wave must be tall enough to matter in quiet months.
- Behind it and in front of the name's feet: two or three swell layers in steps between `bg` and `barBg`,
  drifting sideways at different speeds in seamless loops. This is what moves from the first frame.
- **The surfer.** A bold silhouette about 64px tall: cream figure, accent board, arms out. Reads at half size.
  It rides the crest left to right in about 14s, tilting to the slope (sample about 90 points: translate and
  rotate on nested groups). It leaves an accent-coloured wake: the crest behind it turns from cream to accent
  by a dash offset in step with the ride.
- **The climax.** At the peak week the surfer launches off the lip, does one full backflip in a real arc, and
  lands. A burst of 10 to 14 spray drops flies, and a flag pops: `163 ON 5 DEC` (from `facts.peak`).
- A large counter (use `counter()`) sits in the metrics row as "contributions" and climbs with each week he
  passes, so the number jumps when the big wave hits. It ends on `facts.total`.
- Then he rides out of the right edge, the wake fades, and the loop restarts from the left. Total loop about 17s.
- Month labels small along the water. Metrics row as in the original: contributions, commits, active days, day
  best streak, pull requests.
- Still poster: surfer at the top of the flip above the peak wave, flag shown, wake fully drawn, total shown.

## B. Breakout (`breakout.js`, `renderBreakout`): "a year of work, smashed"

A self-playing arcade game. The bricks are the contribution calendar and the name is hidden behind them.

- Plate 1200 x about 640. Top HUD in mono: `1UP` + name, `SCORE` (use `counter()`), `HI-SCORE 163 ON 5 DEC`.
- **The wall** covers the name exactly: 53 columns x 7 rows over x 44 to 1156, sized to the name's cap height
  (the name is cream display type, full width). Every active day is a solid brick coloured by its count, from
  `theme.barBg` through to accent, with the peak day brightest and slightly special. Days with no contributions
  are gaps, so the name shows through from the first frame.
- **Really simulate it.** At render time, run a fixed-step 2D simulation with a seeded PRNG: two or three balls,
  wall and brick reflections, and a paddle at the bottom that moves at a believable speed to meet the next
  landing ball. Record each ball's bounce points and each brick's break time. Between bounces motion is
  straight, so ball keyframes are just the bounce points with linear timing. The first brick breaks within 0.6s.
  Balls must never visibly pass through a live brick.
- About 18s of play. If bricks are left, finish with a chain reaction sweeping outwards from the last hit, so
  every brick is gone by the end. Put break times in 0.1s buckets that share keyframes. A hit brick flashes
  cream, then drops and shrinks in about 0.35s.
- Breaking the peak-day brick pops `+163`. The score is the running total of contributions broken and must end
  on the sum of all days.
- **Payoff:** the whole name stands clear, pulses once, and `YEAR CLEARED` with active days and best streak
  shows under it for about 3.5s. Then the bricks drop back in column by column and the loop restarts, about 26s.
- Still poster: the wall about 60% smashed (later break times still standing), balls and paddle mid-play,
  final score. The name must be readable.

## C. Swarm (`swarm.js`, `renderSwarm`): "371 days, one swarm"

One dot per day, and the same dots keep rearranging themselves. People watch to see what it turns into.

- Plate 1200 x about 620. One dot for each entry in `facts.days`, coloured by count (no contributions: a faint
  dot from `subtleBorder`; then cream through to accent; the peak day is largest).
- Scenes, about 3.6s each with about 1.3s of travel, 18 to 20s in all:
  1. **The name**, in dots. Build the letters from a bold bitmap alphabet (A to Z, 0 to 9, space, and - . ').
     Spread all the dots evenly over the lit area (search for the lattice spacing that yields enough positions)
     so any name uses every dot. All dots are cream or accent and similar in size here: it must read instantly.
  2. **The calendar:** 53 x 7, dot size by count, month labels.
  3. **The months:** every active day stacked into a column per month like a bar chart made of beads, month
     labels and totals under them; inactive days fall to a thin line along the floor.
  4. **The peak:** the swarm becomes one big ring of orbiting dots around a huge `163` with `ON 5 DEC`.
  5. Back to the name, seamlessly.
- Travel must feel alive: stagger departures across the swarm (by position, so waves pass through it), and use
  an ease with slight overshoot. Never a uniform cross-fade.
- A large mono caption changes with each scene, saying what you are looking at, for example `371 DAYS`,
  `202 OF THEM SPENT CODING`, `DECEMBER GOT LOUD` (derive the month from the data), `163 IN ONE DAY`.
- Size: use a few shared keyframes that read per-dot custom properties (`--a`, `--b`, ...) set inline, so each
  dot costs under 200 bytes.
- It opens on the name, already formed, with a gentle ripple running through it.
- Still poster: the name in dots, with the caption and the metrics.

## D. Departures (`board.js`, `renderBoard`): "now departing"

A split-flap airport board, clattering through the year.

- Plate 1200 x about 640. The name fills the top as large split-flap cells in the display face: dark cells
  (a step darker than `bg`), cream characters, a thin hinge line across the middle, small gaps.
- The big row flips through messages and always comes home to the name: name, `2,398` / contributions, `163` /
  busiest day, 5 Dec, `25 DAYS` / longest streak, back to the name. A caption line beside or under it, also in
  flaps or mono, says what the number is. The name holds longest. About 18s in all.
- **The flip is the craft.** Each cell runs through 2 to 4 wrong characters before landing, staggered left to
  right, with the top half folding down (`scaleY` on a half-cell, hinge at the middle) so it reads as a
  mechanical flap and not as a text swap. Cells that do not change stay still.
- Below it, the departures table in mono: the last six months as flights, newest first. Columns: TIME (year and
  month), FLIGHT (`BL 012`, from initials and month), DESTINATION (a short dry phrase from the data), ACTIVE DAYS,
  CONTRIBUTIONS, STATUS. Status comes from the data: the current month `BOARDING`, the peak month `FULL FLIGHT`
  in accent (peak wins if both), above the average `ON TIME`, below it `DELAYED`, zero `CANCELLED`.
- Rows ripple-flip once per loop, top to bottom, and the status lamp of the peak month blinks.
- Still poster: the name on the big row and the full table.

---

## E. Static build (`tooling/scripts/build_live_cards.js`, `.github/workflows/cards.yml`)

Owner's cards only, rendered to files.

- `LIVE_CARDS` is a plain array of `{ file, path, query }`. Render each through `handleRequest(path, { query })`
  from `src/runtime/handleRequest.js`, so a file is exactly what Netlify would have served.
  - `signature-ridges.svg`, `-surf`, `-breakout`, `-swarm`, `-board`: `/cubewin07/signature`, `name: 'Brian Le'`,
    `layout`.
  - `hero.svg`: the same card with the layout taken from `HERO_ROTATION` by week number
    (`Math.floor(now / 604800000) % length`), so the profile has a new opener every Monday behind one stable
    URL. Leaving one entry in the array pins it. Say so in a comment.
  - The other cards on the profile README: `trace.svg` (`/cubewin07/trace`); `stats-dark.svg` and
    `stats-light.svg` (`layout: 'hud'`); `languages-dark.svg` and `-light` (`layout: 'treemap'`);
    `clock-dark.svg` and `-light` (`tz: 'Pacific/Auckland'`); `activity-dark.svg` and `-light`
    (`layout: 'radial'`); `city.svg` (`/cubewin07/city`).
- `export async function buildLiveCards({ outDir, now, render = handleRequest })` so tests can inject a fake.
- **All or nothing.** Render everything first. If any card returns a status other than 200, or a body that does
  not start with `<svg` or that contains `NaN`, `undefined` in an attribute, retry that card once after 2s; if
  it still fails, throw naming the file, and write nothing. Last week's files then stay in place. GitHub errors must fail
  the run, never publish an error card.
- Never print the token. CLI entry: writes to `assets/live`, prints one line per file with its size.
- `package.json`: `"cards:build": "node tooling/scripts/build_live_cards.js"`.
- Workflow `cards.yml`: `schedule` cron `17 12 * * 0` (Monday just after midnight in New Zealand),
  `workflow_dispatch`, and `pull_request` limited to the paths that affect cards. Node 24, `npm ci`,
  `npm test`, `npm run cards:build` with `GITHUB_TOKEN: ${{ secrets.VITE_GITHUB_TOKEN || github.token }}`.
  On a pull request it stops there, as a dry run. Otherwise it commits `assets/live` only if it changed, as
  `github-actions[bot]`, with the message `chore(cards): weekly refresh`, and pushes. `permissions: contents: write`,
  a `concurrency` group, and `timeout-minutes: 10`. Follow the style of `deploy.yml`.
- `tests/live-cards.test.js`: uses a temp directory and a fake `render`. Covers: every file written; a failing card
  writes nothing and names the file; retry succeeds; the hero rotates weekly and is stable within a week; every
  `file` is unique; every `path` resolves to a registered card.
- README: a short "Static cards, rebuilt weekly" section (why, how to embed from
  `https://raw.githubusercontent.com/cubewin07/customReadmeSVG/main/assets/live/hero.svg`, how to run it, how to
  pin the hero, how to point it at your own account), and the four new layouts under the Signature plate.

Owner's files: the script, the workflow, `package.json`, `README.md`, `tests/live-cards.test.js`. Nothing else.
