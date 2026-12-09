/**
 * Pre-render script for The Provider System
 *
 * Renders every route to static HTML using Puppeteer so that search engines,
 * social-media crawlers, and AI bots receive fully-rendered pages without
 * needing to execute JavaScript.
 *
 * Usage:  node scripts/prerender.mjs          (after `vite build`)
 *   or:   npm run build   (which chains build + prerender automatically)
 */

import { createServer } from 'http';
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'fs';
import { join, extname, dirname } from 'path';
import { fileURLToPath } from 'url';
import puppeteer from 'puppeteer-core';
import { platform } from 'os';
import { canonicalRoutes } from './site-routes.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Resolve Chromium: use @sparticuz/chromium on Linux (Vercel/CI),
// local Chrome on macOS/Windows for development.
async function getBrowserOptions() {
  if (platform() === 'linux') {
    const chromium = (await import('@sparticuz/chromium')).default;
    return {
      args: chromium.args,
      defaultViewport: chromium.defaultViewport,
      executablePath: await chromium.executablePath(),
      headless: chromium.headless,
    };
  }
  // Local dev — find Chrome
  const paths = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ];
  const found = paths.find((p) => existsSync(p));
  if (!found) throw new Error('Chrome not found locally. Install Chrome or run on CI.');
  return {
    executablePath: found,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  };
}
const ROOT = join(__dirname, '..');
const DIST = join(ROOT, 'dist');
const PORT = 4173;

// ── Minimal static-file server for the built dist/ folder ──────────────

const MIME = {
  '.html': 'text/html',
  '.js':   'application/javascript',
  '.css':  'text/css',
  '.json': 'application/json',
  '.svg':  'image/svg+xml',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
  '.ttf':  'font/ttf',
  '.ico':  'image/x-icon',
};

function startServer() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const pathname = decodeURIComponent(new URL(req.url, `http://localhost:${PORT}`).pathname);
      let filePath = join(DIST, pathname === '/' ? 'index.html' : pathname);
      if (existsSync(filePath) && statSync(filePath).isDirectory()) {
        filePath = join(filePath, 'index.html');
      }
      if (!existsSync(filePath)) filePath = join(DIST, 'index.html'); // SPA fallback
      const ext = extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(readFileSync(filePath));
    });
    server.listen(PORT, () => {
      console.log(`  Static server running on http://localhost:${PORT}`);
      resolve(server);
    });
  });
}

// ── Render one route and write the HTML ────────────────────────────────

async function renderRoute(page, route) {
  const url = `http://localhost:${PORT}${route}`;
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });

  // Wait a moment for React lazy chunks and route metadata to settle.
  await page.evaluate(() => new Promise((r) => setTimeout(r, 800)));

  const routeState = await page.$eval('#root', (root) => ({
    canonical: document.querySelector('link[rel="canonical"]')?.href,
    hasContent: root.textContent.trim().length > 0,
    robots: document.querySelector('meta[name="robots"]')?.content,
  }));
  if (!routeState.hasContent) {
    throw new Error('React rendered an empty root');
  }
  const expectedCanonical = `https://theprovidersystem.com${route}`;
  if (routeState.canonical !== expectedCanonical) {
    throw new Error(
      `Canonical mismatch: expected ${expectedCanonical}, received ${routeState.canonical || 'none'}`,
    );
  }
  if (!routeState.robots?.toLowerCase().startsWith('index')) {
    throw new Error(`Canonical route is not indexable: ${routeState.robots || 'robots tag missing'}`);
  }

  const html = await page.content();

  // Write to dist/  e.g.  /about → dist/about/index.html
  const outDir = join(DIST, route === '/' ? '' : route);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'index.html'), html);
}

// ── Main ───────────────────────────────────────────────────────────────

async function main() {
  console.log('\n⚡ Pre-rendering all routes…\n');

  const routes = canonicalRoutes;
  console.log(`  Found ${routes.length} routes to pre-render.\n`);

  let server;
  let browser;
  let done = 0;
  const failures = [];

  try {
    server = await startServer();

    const browserOpts = await getBrowserOptions();
    browser = await puppeteer.launch(browserOpts);
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });
    // Tell the homepage not to mount the scroll engine while it is being captured, so the
    // static HTML is the plain React markup (no inline transforms, split words or hidden cues).
    await page.evaluateOnNewDocument(() => {
      window.__TPS_PRERENDER__ = true;
    });

    for (const route of routes) {
      try {
        await renderRoute(page, route);
        done++;
        process.stdout.write(`\r  Rendered ${done}/${routes.length}  ${route}`);
      } catch (err) {
        failures.push({ route, message: err.message });
        console.error(`\n  Failed: ${route} — ${err.message}`);
      }
    }

    if (failures.length > 0) {
      const summary = failures
        .map(({ route, message }) => `${route}: ${message}`)
        .join('\n');
      throw new Error(`Pre-render failed for ${failures.length} route(s):\n${summary}`);
    }
  } finally {
    if (browser) await browser.close();
    if (server) await new Promise((resolve) => server.close(resolve));
  }

  console.log(`\n\n  Pre-rendered ${done}/${routes.length} pages.\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
