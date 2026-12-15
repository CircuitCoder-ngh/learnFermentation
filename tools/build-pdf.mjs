#!/usr/bin/env node
// Builds the printable booklet PDF from the site, the same way the "Print or save as PDF"
// button does, but without the print dialog.
//
// Setup, once (from the project folder):
//   npm install --no-save playwright
//   npx playwright install chromium
//
// Then:
//   node tools/build-pdf.mjs
//   node tools/build-pdf.mjs --size letter --out my-booklet.pdf
//   node tools/build-pdf.mjs --to Sam --from Alex --msg "Happy fermenting!" --recipes sauerkraut,kimchi,kombucha
//
// Options:
//   --size      half (default), a5, letter, a4
//   --out       output file (default: brine-and-bubbles-booklet.pdf in the project folder)
//   --recipes   comma-separated recipe ids from js/recipes.js (default: all of them)
//   --to, --from, --msg   the note inside the cover (optional)
//   --url       address printed on the back cover, e.g. you.github.io/brine-and-bubbles
//   --no-journal          leave out the two blank ferment-log pages

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize, resolve, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Playwright is not installed. From the project folder, run:\n' +
    '  npm install --no-save playwright\n  npx playwright install chromium');
  process.exit(1);
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const o = { size: 'half', out: join(ROOT, 'brine-and-bubbles-booklet.pdf'), journal: true, to: '', from: '', msg: '', url: '', recipes: '' };
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (key === '--no-journal') { o.journal = false; continue; }
    if (!key.startsWith('--') || i + 1 >= argv.length) throw new Error(`Unexpected argument: ${key}`);
    const name = key.slice(2);
    if (!(name in o)) throw new Error(`Unknown option: ${key}`);
    o[name] = argv[++i];
  }
  if (!['half', 'a5', 'letter', 'a4'].includes(o.size)) throw new Error(`--size must be half, a5, letter, or a4 (got "${o.size}")`);
  return o;
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json',
};

// A tiny static server for the project folder, so the page loads the same way it does on GitHub Pages.
function serve() {
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const file = normalize(join(ROOT, path.endsWith('/') ? path + 'index.html' : path));
      if (file !== ROOT && !file.startsWith(ROOT + sep)) { res.writeHead(403).end(); return; }
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream' }).end(body);
    } catch {
      res.writeHead(404).end('Not found');
    }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

function fail(err) {
  console.error(err.message);
  process.exit(1);
}

let opts;
try { opts = parseArgs(process.argv.slice(2)); } catch (err) { fail(err); }
const server = await serve();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'networkidle' });
  if (problems.length) throw new Error('The page reported errors:\n' + problems.join('\n'));

  const all = await page.evaluate(() => window.BrineBooklet.recipes);
  const ids = opts.recipes ? opts.recipes.split(',').map((s) => s.trim()).filter(Boolean) : all;
  const unknown = ids.filter((id) => !all.includes(id));
  if (unknown.length) throw new Error(`Unknown recipe id(s): ${unknown.join(', ')}\nKnown ids: ${all.join(', ')}`);

  await page.evaluate((o) => window.BrineBooklet.prepare(o), {
    ids, size: opts.size, journal: opts.journal, to: opts.to, from: opts.from, msg: opts.msg, url: opts.url,
  });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: opts.out, preferCSSPageSize: true, printBackground: true });
  console.log(`Saved ${opts.out} (${opts.size}, ${ids.length} recipe${ids.length === 1 ? '' : 's'})`);
} catch (err) {
  process.exitCode = 1;
  console.error(err.message);
} finally {
  await browser.close();
  server.close();
}
