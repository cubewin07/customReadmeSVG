# customReadmeSVG

Dynamic, extensible SVG card generator for GitHub profile READMEs, powered by the GitHub GraphQL API, Axios, and a pluggable cache engine.

![Custom Readme SVG Banner](https://img.shields.io/badge/Architecture-Extensible%20Card%20Plugins-blue)
![GraphQL](https://img.shields.io/badge/API-GitHub%20GraphQL-pink)
![Vite](https://img.shields.io/badge/Runtime-Vite%20Middleware-purple)

---

## 🚀 Overview & Features

`customReadmeSVG` generates dynamic, customizable SVG cards designed for embedding directly in your GitHub profile `README.md`.

* **Extensible Plugin Registry**: Easily register custom card plugins conforming to a simple `CardPlugin` contract.
* **GraphQL Data Layer**: Efficiently fetches profile, repository, language byte count, and metric data via GitHub GraphQL API.
* **Pluggable Caching**: Built-in memory cache engine with customizable TTLs to stay well within GitHub API rate limits.
* **Dev Server Middleware**: Seamless local development experience serving raw SVG requests directly via Vite dev server.
* **Theme System**: 16 built-in themes, plus `accent` and transparent background overrides. See Query Parameters below.

---

## 🖼 Plates

Three wide flagship cards, each built from a form engineers already read, drawn from live GitHub data with embedded fonts. They default to the `cobalt` theme and accept any other `theme`.

### Signature: `/:user/signature`
> Your name set huge, with a year of contributions rising in front of it as ridgelines. Each ridge is four weeks, oldest at the back. Set `name` and `role` to control the wording.

<p align="center">
  <img src="assets/cards/plate-signature.svg" alt="Signature plate" width="100%" />
</p>

Five more layouts play the same year as a short looping scene. Every number in them comes from the calendar, and with reduced motion each one rests on a finished poster.

| `layout=` | What happens |
|---|---|
| `surf` | The year is a sea drawn from your weekly totals. A surfer pumps, carves and pops small airs along it, a shark tails him through your longest quiet stretch, and he backflips off your busiest week. |
| `breakout` | Your active days are the bricks. A self-playing game smashes them to light up your name. The busiest day is a boss, and a laser clears the rest. |
| `swarm` | One dot per day: they spell your name, become the calendar, stack into months, then the busiest day swells into the finale. |
| `board` | A split-flap departures board. Recent months are flights, and their status comes from the data. |
| `neon` | Your name as a neon sign over a wet street at night. Every reflection on the road is a week, as long as the week was busy. |

<p align="center">
  <img src="assets/live/signature-surf.svg" alt="Surf: a surfer riding a year of contributions" width="49%" />
  <img src="assets/live/signature-breakout.svg" alt="Breakout: a game smashing a wall of active days" width="49%" />
</p>
<p align="center">
  <img src="assets/live/signature-swarm.svg" alt="Swarm: one dot per day spelling a name" width="49%" />
  <img src="assets/live/signature-board.svg" alt="Departures: a split-flap board of the year" width="49%" />
</p>
<p align="center">
  <img src="assets/live/signature-neon.svg" alt="Neon: a name in lights over a wet street" width="99%" />
</p>

### Scenes: forty-three layouts for the other cards
> Ask any of these cards for its `layout` and the same numbers become a small looping scene. Each comes in its own print colours; add `theme` to use yours instead.

| Card | `layout=` | What happens |
|---|---|---|
| `activity` | `vinyl` | The year is pressed into a record, one groove a week, and the needle jumps on your busiest day. |
| `activity` | `hanabi` | One firework a month, as high as its total. The best month is the finale. |
| `clock` | `windows` | An apartment block with a window per hour of the week, lit when you commit. A cat sits in the busiest one. |
| `repos` | `marquee` | Your repositories take turns on a cinema sign. |
| `stats` | `trading` | A holographic trading card, with your rank as its rarity. |
| `stats` | `fightbill` | A boxing poster: you against the year, scored row by row. |
| `profile` | `passport` | Your account as a passport, with a stamp for each milestone. |
| `terminal` | `train` | You typed `sl` instead of `ls`, so a steam train made of your languages goes by first. |
| `trace` | `metro` | A transit map: a line per repository, a stop per active month, and a hub at the busiest one. |
| `stats` | `gazette` | A newspaper front page: the year is the headline, its months are the photograph. |
| `languages` | `elements` | A periodic table: each language is an element, numbered by its share. |
| `activity` | `garden` | A plant for each week, as tall as that week was busy, with a sunflower for the best one. |
| `languages` | `aquarium` | A tank of fish: the bigger the share, the bigger the fish. |
| `city` | `planets` | A solar system of repositories, oldest closest to the sun, sized by commits. |
| `trace` | `ducks` | A duck race: each repository paddles as far as its commits, month by month. |
| `activity` | `coaster` | A roller coaster whose track is your year of weeks. |
| `profile` | `wanted` | A wanted poster: your contributions are the charge, your stars the reward. |
| `stack` | `burger` | A burger with one filling per language, as thick as its share. |
| `rhythm` | `xylophone` | A bar per weekday: the busier the day, the longer the bar. |
| `pulse` | `scarf` | A scarf with a stitch for every day, in deeper red the busier it was. |
| `repos` | `claw` | A claw machine that always goes for the repository you pushed to last. |
| `terminal` | `invaders` | Forty invaders shared out between your languages, with contributions as the score. |
| `dossier` | `figure` | You as an action figure, with your top languages as the accessories. |
| `receipt` | `cereal` | A box of Commit Crunch, with your year as the nutrition label. |
| `clock` | `cuckoo` | A cuckoo clock whose bird comes out at your busiest hour. |
| `trace` | `pianola` | A player piano: a key per repository, a note per week it got commits. |
| `city` | `islands` | A treasure map: repositories as islands, with an X on the one with the most commits. |
| `activity` | `kaiju` | A monster tramples your year, week by week, until the busiest week shoots back. |
| `stats` | `pinball` | A pinball table whose bumpers pay your real commits, pull requests, issues and reviews. |
| `languages` | `sushi` | A sushi belt with twenty plates shared out by language, and a cat that steals the favourite. |
| `repos` | `moles` | Whack-a-mole: the hammer goes for the repositories without a push in 30 days. |
| `stats` | `waiter` | A waiter balancing one plate for every day of the current streak, with the best one marked on the wall. |
| `pulse` | `dash` | A dog runs through your year and jumps a sofa for every long rest. |
| `stack` | `rocket` | A rocket with a stage per language: the biggest burns first and falls away. |
| `dossier` | `casefile` | A detective's board that ties the facts about your account together with red string. |
| `rhythm` | `striker` | A fairground high striker: each weekday swings once, and the busiest rings the bell. |
| `receipt` | `oracle` | An octopus tells your fortune, based entirely on what already happened. |
| `activity` | `dominoes` | A domino for every week, as tall as the week was busy. One push takes the whole year down. |
| `languages` | `festival` | A festival poster: your languages are the line-up, billed by share. |
| `languages` | `gumball` | A gumball machine with exactly a hundred balls, one for each percent of your code. |
| `dossier` | `manual` | Flat-pack instructions for a developer, with your counts as the parts list. |
| `rhythm` | `beatbox` | A drum machine: weekdays are the tracks, the last sixteen weeks are the steps. |
| `repos` | `radar` | A radar scope: the longer since a push, the further out the repository is. |

<p align="center">
  <img src="assets/live/activity-dominoes.svg" alt="Dominoes: a year of weeks toppling" width="49%" />
  <img src="assets/live/languages-festival.svg" alt="Festival: languages as a line-up" width="49%" />
</p>
<p align="center">
  <img src="assets/live/dossier-manual.svg" alt="Manual: a developer as flat-pack furniture" width="49%" />
  <img src="assets/live/rhythm-beatbox.svg" alt="Beatbox: weekdays as drum tracks" width="49%" />
</p>
<p align="center">
  <img src="assets/live/repos-radar.svg" alt="Radar: repositories by time since the last push" width="49%" />
  <img src="assets/live/languages-gumball.svg" alt="Gumball: a ball for every percent of code" width="49%" />
</p>
<p align="center">
  <img src="assets/live/pulse-dash.svg" alt="Dash: a dog jumping the long rests of the year" width="49%" />
  <img src="assets/live/stack-rocket.svg" alt="Rocket: a stage for every language" width="49%" />
</p>
<p align="center">
  <img src="assets/live/dossier-casefile.svg" alt="Casefile: an account on a detective's board" width="49%" />
  <img src="assets/live/rhythm-striker.svg" alt="Striker: weekdays on a fairground high striker" width="49%" />
</p>
<p align="center">
  <img src="assets/live/receipt-oracle.svg" alt="Oracle: an octopus telling fortunes from the past year" width="49%" />
  <img src="assets/live/trace-metro.svg" alt="Metro: repositories as a transit map" width="49%" />
</p>
<p align="center">
  <img src="assets/live/repos-marquee.svg" alt="Marquee: repositories on a cinema sign" width="49%" />
  <img src="assets/live/activity-vinyl.svg" alt="Vinyl: a year pressed into a record" width="49%" />
</p>
<p align="center">
  <img src="assets/live/activity-hanabi.svg" alt="Hanabi: a firework for every month" width="49%" />
  <img src="assets/live/stats-trading.svg" alt="Trading card: stats on a holographic card" width="49%" />
</p>
<p align="center">
  <img src="assets/live/clock-windows.svg" alt="Windows: commit hours as lit windows" width="49%" />
  <img src="assets/live/profile-passport.svg" alt="Passport: milestones as stamps" width="49%" />
</p>
<p align="center">
  <img src="assets/live/stats-fightbill.svg" alt="Fight bill: you against the year" width="49%" />
  <img src="assets/live/stats-gazette.svg" alt="Gazette: the year as a newspaper front page" width="49%" />
</p>
<p align="center">
  <img src="assets/live/languages-elements.svg" alt="Elements: languages as a periodic table" width="49%" />
  <img src="assets/live/activity-garden.svg" alt="Garden: a plant for every week" width="49%" />
</p>
<p align="center">
  <img src="assets/live/city-planets.svg" alt="Planets: repositories in orbit" width="49%" />
  <img src="assets/live/languages-aquarium.svg" alt="Aquarium: languages as fish" width="49%" />
</p>
<p align="center">
  <img src="assets/live/activity-coaster.svg" alt="Coaster: the year as a roller coaster" width="49%" />
  <img src="assets/live/profile-wanted.svg" alt="Wanted: the year as a wanted poster" width="49%" />
</p>
<p align="center">
  <img src="assets/live/terminal-train.svg" alt="Train: languages as carriages behind a steam engine" width="49%" />
  <img src="assets/live/stack-burger.svg" alt="Burger: a filling for every language" width="49%" />
</p>
<p align="center">
  <img src="assets/live/repos-claw.svg" alt="Claw: repositories as toys in a claw machine" width="49%" />
  <img src="assets/live/pulse-scarf.svg" alt="Scarf: a stitch for every day" width="49%" />
</p>
<p align="center">
  <img src="assets/live/terminal-invaders.svg" alt="Invaders: languages as a fleet of space invaders" width="49%" />
  <img src="assets/live/rhythm-xylophone.svg" alt="Xylophone: contributions by weekday" width="49%" />
</p>
<p align="center">
  <img src="assets/live/dossier-figure.svg" alt="Figure: a developer action figure" width="49%" />
  <img src="assets/live/receipt-cereal.svg" alt="Cereal: the year as a nutrition label" width="49%" />
</p>
<p align="center">
  <img src="assets/live/clock-cuckoo.svg" alt="Cuckoo: the busiest hour of the day" width="49%" />
  <img src="assets/live/city-islands.svg" alt="Islands: repositories on a treasure map" width="49%" />
</p>
<p align="center">
  <img src="assets/live/activity-kaiju.svg" alt="Kaiju: a monster tramples the year" width="49%" />
  <img src="assets/live/stats-pinball.svg" alt="Pinball: contributions as bumpers" width="49%" />
</p>
<p align="center">
  <img src="assets/live/languages-sushi.svg" alt="Sushi: languages on a conveyor belt" width="49%" />
  <img src="assets/live/repos-moles.svg" alt="Moles: quiet repositories get the hammer" width="49%" />
</p>
<p align="center">
  <img src="assets/live/stats-waiter.svg" alt="Waiter: the current streak as a stack of plates" width="60%" />
</p>
<p align="center">
  <img src="assets/live/trace-ducks.svg" alt="Ducks: repositories racing by commits" width="99%" />
</p>
<p align="center">
  <img src="assets/live/trace-pianola.svg" alt="Pianola: repositories as piano keys" width="99%" />
</p>

### Stack: `/:user/stack`
> A flame graph of your code: all code, then family, language, and repository, with width as bytes. Private repositories count toward the totals but are never named. Use `hide=Less,SCSS` to leave out languages.

<p align="center">
  <img src="assets/cards/plate-stack.svg" alt="Stack flame graph" width="100%" />
</p>

### Trace: `/:user/trace`
> A distributed-trace waterfall of the last 12 months: one lane per public repository, with weekly commits as bars.

<p align="center">
  <img src="assets/cards/plate-trace.svg" alt="Shipping trace" width="100%" />
</p>

```markdown
![Signature](https://your-deployment.netlify.app/USERNAME/signature?name=Your%20Name&role=Backend%20/%20Systems)
![Stack](https://your-deployment.netlify.app/USERNAME/stack)
![Trace](https://your-deployment.netlify.app/USERNAME/trace)
```

---

## 🎨 Live Card Showcase

SVG outputs generated directly by `customReadmeSVG`, rendered here with sample data:

### 1. Developer Showcase (Flagship Animated Cyber World)
> 36s synchronized multi-act animation featuring hologram workstation telemetry, platformer contribution runner, and isometric voxel city.

<p align="center">
  <img src="assets/cards/developer-showcase.svg" alt="Developer Showcase" width="100%" />
</p>

### 2. GitHub Stats (Telemetry HUD & Ring Gauge)
> Powered by the enhanced rank scoring engine with impact gating (peer-reviewed PRs, star density, code reviews, and community traction).

<p align="center">
  <img src="assets/live/stats-dark.svg" alt="GitHub Stats Cyberpunk HUD" width="100%" />
</p>

<p align="center">
  <img src="assets/cards/stats-ring.svg" alt="GitHub Stats Ring Gauge" width="100%" />
</p>

### 3. Top Languages (Polyglot Waffle) & Top Repositories
> A hundred-cell waffle with one cell per percent of code, alongside a ruled repository table with stars, forks, and last push.

<p align="center">
  <img src="assets/cards/languages-polyglot.svg" alt="Top Languages Polyglot" width="100%" />
</p>

<p align="center">
  <img src="assets/cards/repos-grid.svg" alt="Top Repositories Grid" width="100%" />
</p>

### 4. Profile Overview
> Identity under a banner built from the account's real contribution calendar, with language share and core counts.

<p align="center">
  <img src="assets/cards/profile-overview.svg" alt="Profile Overview" width="100%" />
</p>

---

## 📌 Available SVG Routes & Embed Examples

### Routes

| Route | Card Plugin | Default TTL | Description |
|---|---|---|---|
| `/:user/signature` | Signature Plate | 1 Hour | Your name set huge, with a year of contributions rising in front of it as ridgelines |
| `/:user/stack` | Stack Flame Graph | 6 Hours | Flame graph of code by family, language, and repository, with private repositories unnamed |
| `/:user/trace` | Shipping Trace | 2 Hours | Waterfall of the last 12 months with one lane per public repository and weekly commits as bars |
| `/:user` or `/:user/profile` | Profile Overview | 1 Hour | Name, bio, repository count, follower/following counts, location, & company |
| `/:user/developer` | Developer Showcase | 1 Hour | 36s animated story: an arcade boot screen, shipping at the desk, a run across your contribution graph, an isometric voxel city and your languages in orbit |
| `/:user/languages` | Top Languages | 6 Hours | Top 5–8 programming languages aggregated by byte size with color dots & percentages |
| `/:user/repos` | Top Repositories | 2 Hours | Top 6 public non-fork repositories ordered by stargazers |
| `/:user/stats` | GitHub Stats | 1 Hour | Total stars earned, total forks, commit contributions, repo count, & followers |
| `/:user/pulse` | Pulse Plate | 1 Hour | Daily contributions drawn as an ECG trace, with a peak marker and a rhythm reading (steady, variable or bursty) |
| `/:user/rhythm` | Rhythm Plate | 1 Hour | Weekday distribution beside a 52-week volume equaliser |
| `/:user/dossier` | Dossier Plate | 1 Hour | Spec sheet: stack, flagship repo, tenure and activity |
| `/:user/activity` | Contribution Activity | 1 Hour | A year of contributions as a heatmap, radial year ring, pulse curve or isometric city |
| `/:user/clock` | Commit Clock | 2 Hours | Which hours you commit in, as a 24-hour clock or a weekday-by-hour punchcard, with a persona (early bird, night owl) |
| `/:user/city` | Repo City | 2 Hours | Your public repos as an isometric city: height from commits, colour from language, lit windows for a push this week, cranes for open PRs, beacons for stars and vines for repos quiet 90+ days. Repos keep their plot as the city grows |
| `/:user/terminal` | Developer Terminal | 1 Hour | Your profile as `neofetch` or `htop` |
| `/:user/receipt` | Year Receipt | 1 Hour | A thermal receipt for your year, itemised, with a barcode made of your weekly commits |

### Query Parameters

* `theme`: `light` | `dark` | `cobalt` | `obsidian` | `paper` | `mono` | `aurora` | `sunset` | `forest` | `tokyonight` | `catppuccin` | `dracula` | `nord` | `gruvbox` | `radical` | `synthwave`. Plates default to `cobalt`, the receipt to thermal paper and the repo city to `dark`; other cards default to `light`.
* `layout`: Pick a design for cards that have several:
  * `signature`: `ridges` | `surf` | `breakout` | `swarm` | `board` | `neon`
  * `profile`: `classic` | `hero` | `compact` | `dashboard` | `bento` | `passport` | `wanted`
  * `stats`: `ring` | `bars` | `hero` | `dashboard` | `compact` | `streak` | `hud` | `trading` | `fightbill` | `gazette` | `pinball` | `waiter`
  * `languages`: `polyglot` | `treemap` | `donut` | `compact` | `evolution` | `bars` | `elements` | `aquarium` | `sushi` | `gumball` | `festival`
  * `repos`: `grid` | `featured` | `timeline` | `compact` | `marquee` | `claw` | `moles` | `radar`
  * `activity`: `heatmap` | `radial` | `sparkline` | `isometric` | `vinyl` | `hanabi` | `garden` | `coaster` | `kaiju` | `dominoes`
  * `clock`: `clock` | `punchcard` | `windows` | `cuckoo`
  * `trace`: `lanes` | `metro` | `ducks` | `pianola`
  * `stack`: `flame` | `burger` | `rocket`
  * `pulse`: `ecg` | `scarf` | `dash`
  * `rhythm`: `equaliser` | `xylophone` | `striker` | `beatbox`
  * `dossier`: `sheet` | `figure` | `casefile` | `manual`
  * `receipt`: `thermal` | `cereal` | `oracle`
  * `city`: `planets` | `islands` (the isometric city is the default)
  * `terminal`: `neofetch` | `htop` | `train` | `invaders`
* `accent`: Hex color without `#` to override the theme accent (e.g. `?accent=FF7A2F`)
* `bg`: Set `?bg=transparent` to drop the card background
* `width`: `405` or `830` for half and full README width on standard cards
* `tz`: Time zone for the commit clock, as an offset (`7`, `-5`, `5.5`, `UTC+13`) or an IANA name (`Asia/Ho_Chi_Minh`). Defaults to UTC.
* `name`: Display name override for the signature, dossier, receipt, profile and stats cards, and for the scene layouts that print a name
* `repos`: Number of buildings on the repo city, 1 to 36 (Default: `16`). With more public repos than this, the ones with the most commits are kept.
* `langs_count`: Number of languages on the languages card (Default: `8`)
* `role`: Custom role / title override for the Developer Showcase card (e.g. `?role=Senior+Software+Engineer`)
* `status`: Custom status message for the Developer Showcase card (e.g. `?status=Shipping+v2.0+🚀`)
* `bio`: Custom focus description override for the Developer Showcase card
* `cache`: Set `?cache=0` to bypass server-side cache.

### Markdown Embed Examples

```markdown
<!-- Developer Showcase (36s story card) -->
![Developer Showcase](https://custom-readme-svg.example.com/octocat/developer?theme=tokyonight)

<!-- Profile Overview -->
![Profile Overview](https://custom-readme-svg.example.com/octocat?theme=radical)

<!-- Top Languages -->
![Top Languages](https://custom-readme-svg.example.com/octocat/languages?theme=nord)

<!-- Top Repositories -->
![Top Repositories](https://custom-readme-svg.example.com/octocat/repos?theme=dracula)

<!-- GitHub Stats -->
![GitHub Stats](https://custom-readme-svg.example.com/octocat/stats?theme=gruvbox)
```

---

## 🔑 Token & Environment Setup

The GitHub GraphQL API requires authentication. Set your Personal Access Token in `.env`:

```bash
# Copy env template
cp .env.example .env
```

Add your token:
```env
GITHUB_TOKEN=ghp_your_github_personal_access_token
# or for Vite environment loading
VITE_GITHUB_TOKEN=ghp_your_github_personal_access_token
```

When running locally with GitHub CLI (`gh`), you can pass your authenticated token directly:

```bash
export GITHUB_TOKEN=$(gh auth token)
npm run dev
```

---

## 🧩 Adding a Custom Card Plugin

To create a new card plugin, implement the `CardPlugin` interface and register it in `src/cards/index.js`:

```javascript
// src/cards/my-custom-card/index.js
import { registerCard } from '../../core/cards/registry.js';
import { graphql } from '../../core/github/client.js';

export const myCustomCard = {
  id: 'my-card',
  title: 'My Custom Card',
  aliases: ['custom'],
  cacheTtlMs: 3600000, // 1 hour in ms

  async fetchData(username, options = {}) {
    const data = await graphql(MY_QUERY, { login: username }, options);
    return normalizeMyData(data);
  },

  renderSvg(data, theme, options = {}) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="150">
      <rect width="400" height="150" fill="${theme.bg}" />
      <text x="20" y="40" fill="${theme.title}">${data.title}</text>
    </svg>`;
  },
};

// Register in registry
registerCard(myCustomCard);
```

---

## ⚡ Hosting Architecture & Deployment Notice

### GitHub Pages vs Dynamic SVG Generation

* **GitHub Pages**: Static site host. Used in this repo to publish the interactive **Card Playground SPA**. Static Pages cannot execute per-request GraphQL queries or dynamic SVG parameters (`?theme=...`).
* **Dynamic SVG Serving**: Dynamic SVG routes (`/:user`, `/:user/languages`, etc.) are processed on-demand via the pure request handler `handleRequest` in `src/runtime/handleRequest.js`.
* **Deployment Options**:
  1. **Vite Middleware**: Serves dynamic SVGs during local development (`npm run dev`).
  2. **Edge / Serverless Host**: Import `handleRequest` directly into Cloudflare Workers, Vercel Edge Functions, or Node.js serverless handlers for live production README embeds.

---

## 📦 Static cards, rebuilt weekly

A README image should appear at once, and a serverless function that is asleep takes about two seconds. So a GitHub Action (`.github/workflows/cards.yml`) renders the owner's cards to plain files in `assets/live/` every Monday, New Zealand time, and commits them if they changed. GitHub serves those files directly.

`hero.svg` shows a different signature layout each week behind one stable URL:

```markdown
![Signature](https://raw.githubusercontent.com/cubewin07/customReadmeSVG/main/assets/live/hero.svg)
```

* **Run locally:** `GITHUB_TOKEN=$(gh auth token) npm run cards:build` writes all files in `assets/live/` (all-or-nothing: if any card fails after one retry, nothing is overwritten).
* **Pin the hero:** leave a single entry in `HERO_ROTATION` in `tooling/scripts/build_live_cards.js` (e.g. `['surf']`) to stop it rotating weekly.
* **Use your own account:** fork the repo, replace `cubewin07` and `Brian Le` in `LIVE_CARDS` inside `tooling/scripts/build_live_cards.js`, and enable the workflow (optionally setting a `VITE_GITHUB_TOKEN` secret).

---

## 🛠️ Local Development

```bash
# Install dependencies
npm install

# Start Vite dev server with SVG route middleware
export GITHUB_TOKEN=$(gh auth token)
npm run dev

# Test SVG endpoint in terminal
curl -s http://localhost:5173/octocat/stats | head -n 20

# Build production SPA bundle for GitHub Pages
npm run build
```
