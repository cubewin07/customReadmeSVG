# More life in Surf and Breakout, and new variants in every category

Builds on `2026-12-19-living-signature-cards.md`. Its ten rules for every layout still apply (CSS only, hook
at once, seamless loop, finished still poster, honest numbers, deterministic, theme tokens, hostile input,
cheap to play, own namespace).

Reviewed by Neon on 19 December; its ideas are folded in below.

Done when Surf and Breakout hold attention for their whole loop, each category below has new variants that
look nothing like its existing ones, and `npm test` and `npx eslint .` pass.

## A. Surf, round two (`src/cards/plates/signature/surf.js`)

Weak today: the sea is a still drawing, so the surfer slides along a line; one pose throughout; January to May
is dull; the last three seconds are empty. Keep the wave silhouettes, colours, name and surfer style.

1. **A surfer with a body (matters most).** At least four poses swapped by stepped opacity: pump, low crouch,
   cutback with a fan of spray, airborne grab. Poses change with the slope. Short spray trails the board.
2. **A bigger climax (matters most).** He tucks under the curling lip, vanishes behind the foam, bursts out, does
   the backflip. The letters above the peak jolt and settle when the wave hits.
3. **A giant print-style sun** rises behind the name (`translateY`) as the year builds, half hidden by the sea at
   the start, and snaps into slowly turning flat rays on the backflip. It sits behind the letters in a tone
   between `bg` and accent, so the name keeps its contrast.
4. **Living water.** Swells drift visibly in parallax, foam caps bob, a few contour strokes slide. The wave shape
   itself stays the real data.
5. **Beats before the peak**, placed from the data: a small air off each secondary crest, and a shark fin that tails
   him through the longest quiet stretch, with a small label giving its real length in days.
6. **Ending:** he kicks out at the right edge, the wake fades quickly, the sun sets as the next lap starts. Nothing
   sits still for more than about a second.

The name must stay readable: no wave, label or sun may hide a whole stroke of a letter.

## B. Breakout, round two (`src/cards/plates/signature/breakout.js`, `breakout-sim.js`)

Weak today: no game feel, the name is 90 percent visible at once, and an unexplained chain reaction ends it.

1. **Impact (matters most).** Shards from broken bricks (shared keyframes), short ball trails, paddle squash on
   contact, one small court shake when the boss falls.
2. **A cause for the finish (matters most).** The peak brick drops a capsule. The paddle catches it and fires lasers
   that clear the remaining columns one after another. This replaces the chain reaction.
3. **Letters light up.** Each letter starts dim (about a third of the way from `bg` to `text`, still readable) and
   snaps to full brightness with a small pop when its last brick falls. The still poster shows a mix.
4. **The peak day is a boss brick:** it takes three real hits and cracks a little more each time. If no ball can
   finish it in time, the paddle's first shot does.
5. Keep: first break within 0.6s, 12 bricks in 2s on typical data, exact final score, no missed ball, capped
   deterministic search, under 200 ms a render on this Mac. No combo calls.

## C. New variants

Each is one file exporting `render<Name>(data, theme, options)` that returns `plate({ width: 840, ... })`, plus
`tests/variant-<card>-<layout>.test.js` for its own idea. Wiring and the shared contract
(`tests/card-variants.test.js`) are done. Think printed poster: flat shapes, big display type, one hot accent.
They must read at half size (420px wide), hook within 0.3s and loop in 8 to 14s.

| Card | Layout | Direction |
|---|---|---|
| activity | `vinyl` | A record bleeding half out of a Swiss-style album sleeve. Chunky notched rings are the weeks, it spins, and the tonearm jumps on the peak week. Sleeve carries the total as its title. |
| activity | `hanabi` | Japanese fireworks poster. Twelve rockets rise to their month's total and burst at the size of that month's best day, the peak month last and largest. |
| clock | `windows` | Flat Bauhaus apartment block, 24 columns by 7 floors. A twilight veil sweeps across and lights amber windows by commits in that hour; a cat or mug shows in the peak window. |
| languages | `pour` | Retro aperitivo poster. A giant glass fills with stripes, one per language by share, with bubbles and a flag for the first. |
| languages | `shelf` | Vintage paperback spines packed wall to wall, width by share, sliding up and settling, each with a bookmark tag for its percentage. |
| repos | `marquee` | A cinema marquee bills the public repos, bulbs chasing round the frame, title strips sliding in one after another. |
| repos | `vending` | A Japanese vending machine with repos as illustrated cans. A selector flashes and the top repo clunks into the chute. |
| stats | `trading` | A 90s holo card: thick ink frame, diagonal rarity stamp from the rank, prism bands sweeping across, stat bars slamming in. |
| stats | `slots` | A chunky mid-century cabinet whose reels overshoot and land on real numbers, lever pull, tokens bursting around the rank. |
| stats | `fightbill` | A woodblock boxing poster, the owner against THE YEAR, tale of the tape in real stats, belt dropping in. |
| profile | `passport` | An open passport: bold ID page left, crooked ink stamps slamming in on the right, one per language or milestone. |
| terminal | `train` | Someone types `sl` instead of `ls` and a steam train crosses the terminal, one carriage per language or figure. Then `ls` prints the real answer. |
| trace | `metro` | A 1970s subway poster on cream stock: one thick line per public repo, stations are active months, trains run straight and 45 degree tracks, interchanges pulse where repos were busy together. |

Only public repository names may be printed. Languages data carries private ones (`isPrivate`).

Try a variant with real data: `CDP_PORT=9555 node tooling/scripts/capture_frames.js languages:pour 0.3 1 3 6`

## D. Who

Neon high on Surf, Breakout and the most illustrated variants, Helium high on the more regular ones, at most five
panes. Claude plans, reviews and builds what the quota does not reach.
