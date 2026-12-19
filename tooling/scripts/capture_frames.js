/**
 * Captures real playback of a signature layout as one contact sheet.
 *
 *   node tooling/scripts/capture_frames.js surf 0.2 1 3 6 12 [--reduced] [--theme=paper] [--data=standard|long|empty]
 *
 * The card plays inside an <img>, as it does on GitHub. `chrome --screenshot` does not advance
 * animations inside an <img>, so this drives Chrome over DevTools and shoots at wall-clock times.
 * Data comes from work/snapshots/live-signature.json when present, else the snapshot fixtures.
 * Set CDP_PORT to reuse a running headless Chrome.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { signatureCard } from '../../src/cards/plates/signature.js';
import { getTheme } from '../../src/svg/theme.js';
import { MOCK_DATA } from './snapshot_cards.js';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT_DIR = path.resolve('work/snapshots/frames');
const LIVE = path.resolve('work/snapshots/live-signature.json');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [layout = 'ridges', ...timeArgs] = args.filter((a) => !a.startsWith('--'));
const times = timeArgs.length ? timeArgs.map(Number).sort((a, b) => a - b) : [0.2, 1, 3, 6, 10, 15];
const reduced = 'reduced' in flags;

function cardSvg() {
  const live = !flags.data && fs.existsSync(LIVE);
  const data = live ? JSON.parse(fs.readFileSync(LIVE, 'utf8')) : MOCK_DATA[flags.data || 'standard'].signature;
  const options = { username: data.login, layout, ...(live ? { name: 'Brian Le' } : {}), ...(flags.theme ? { theme: flags.theme } : {}) };
  return signatureCard.renderSvg(data, getTheme(flags.theme), options);
}

async function launchChrome() {
  const port = 9300 + Math.floor(Math.random() * 600);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'frames-'));
  const child = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  return { port, close: () => child.kill() };
}

async function openPage(port) {
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
      const socket = new WebSocket(target.webSocketDebuggerUrl);
      await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
      const pending = new Map();
      let nextId = 0;
      socket.onmessage = (event) => {
        const message = JSON.parse(event.data);
        const handlers = pending.get(message.id);
        if (!handlers) return;
        pending.delete(message.id);
        if (message.error) handlers.reject(new Error(message.error.message));
        else handlers.resolve(message.result);
      };
      const send = (method, params = {}) => new Promise((resolve, reject) => {
        const id = ++nextId;
        pending.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params }));
      });
      return { send, close: () => fetch(`http://127.0.0.1:${port}/json/close/${target.id}`) };
    } catch {
      await sleep(200);
    }
  }
  throw new Error(`No Chrome DevTools on port ${port}.`);
}

async function main() {
  const svg = cardSvg();
  const [, width, height] = /viewBox="0 0 (\d+) (\d+)"/.exec(svg).map(Number);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const base = path.join(OUT_DIR, `${layout}${reduced ? '-reduced' : ''}${flags.theme ? `-${flags.theme}` : ''}${flags.data ? `-${flags.data}` : ''}`);
  fs.writeFileSync(`${base}.svg`, svg);

  const chrome = process.env.CDP_PORT ? { port: Number(process.env.CDP_PORT), close() {} } : await launchChrome();
  try {
    const page = await openPage(chrome.port);
    const evaluate = async (expression) => (await page.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    if (reduced) await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

    const source = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
    await evaluate(`document.body.style.margin=0; window.frames=0; (function tick(){window.frames++;requestAnimationFrame(tick)})();
      new Promise((done, fail) => { const img = new Image(); img.onload = () => { window.start = performance.now(); done(true); }; img.onerror = () => fail('the SVG did not load as an image'); img.src = ${JSON.stringify(source)}; document.body.replaceChildren(img); })`);
    const shots = [];
    for (const time of times) {
      const elapsed = await evaluate('(performance.now() - window.start) / 1000');
      await sleep(Math.max(0, (time - elapsed) * 1000));
      const at = await evaluate('(performance.now() - window.start) / 1000');
      const { data } = await page.send('Page.captureScreenshot', { format: 'png' });
      shots.push({ at, data });
    }
    const fps = await evaluate('window.frames / ((performance.now() - window.start) / 1000)');

    const cellWidth = 760;
    const cellHeight = Math.round((cellWidth * height) / width) + 26;
    const columns = Math.min(2, shots.length);
    const rows = Math.ceil(shots.length / columns);
    await page.send('Emulation.setDeviceMetricsOverride', { width: cellWidth * columns, height: cellHeight * rows, deviceScaleFactor: 1, mobile: false });
    await evaluate(`document.body.style.cssText='margin:0;overflow:hidden;background:#0d1117;color:#fff;font:16px monospace;display:grid;grid-template-columns:repeat(${columns},${cellWidth}px)';
      document.body.innerHTML=${JSON.stringify(shots.map((shot) => `<div><div style="height:26px;line-height:26px;padding-left:8px">${layout} at ${shot.at.toFixed(1)}s</div><img width="${cellWidth}" src="data:image/png;base64,${shot.data}" style="display:block"></div>`).join(''))};
      Promise.all([...document.images].map((img) => img.decode()))`);
    const sheet = await page.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`${base}.png`, Buffer.from(sheet.data, 'base64'));
    await page.close();
    console.log(`${base}.png  ${width}x${height}  ${(svg.length / 1024).toFixed(0)} KB  ~${fps.toFixed(0)} fps`);
  } finally {
    chrome.close();
  }
}

await main();
