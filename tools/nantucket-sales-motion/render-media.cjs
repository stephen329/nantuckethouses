#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

function readArg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index === -1 ? fallback : process.argv[index + 1];
}

const toolRoot = __dirname;
const dataPath = path.resolve(readArg('--data', 'tmp/nantucket-sales-motion-2026/sales-data.json'));
const outputDir = path.resolve(readArg('--output', 'tmp/nantucket-sales-motion-2026/render'));
const durationSeconds = Number(readArg('--duration', '30'));
const chromiumPath = readArg('--chromium', process.env.PLAYWRIGHT_CHROMIUM_PATH);
const stillsOnly = process.argv.includes('--stills-only');

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function createServer() {
  return http.createServer((request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    let filePath;
    if (url.pathname === '/sales-data.json') filePath = dataPath;
    else if (url.pathname === '/' || url.pathname === '/index.html') {
      filePath = path.join(toolRoot, 'render', 'index.html');
    } else {
      const relative = url.pathname.replace(/^\//, '');
      filePath = path.resolve(toolRoot, relative);
      if (!filePath.startsWith(toolRoot + path.sep)) {
        response.writeHead(403).end('Forbidden');
        return;
      }
    }
    fs.readFile(filePath, (error, body) => {
      if (error) {
        response.writeHead(error.code === 'ENOENT' ? 404 : 500).end(error.message);
        return;
      }
      response.writeHead(200, {
        'Content-Type': mimeTypes[path.extname(filePath)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      response.end(body);
    });
  });
}

async function main() {
  if (!fs.existsSync(dataPath)) throw new Error(`Missing export: ${dataPath}`);
  fs.mkdirSync(outputDir, { recursive: true });
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({
    headless: true,
    ...(chromiumPath ? { executablePath: path.resolve(chromiumPath) } : {}),
  });

  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
    page.on('console', (message) => console.log(`[browser:${message.type()}] ${message.text()}`));
    page.on('pageerror', (error) => console.error(`[browser:error] ${error.message}`));
    page.on('requestfailed', (request) =>
      console.error(`[browser:request] ${request.url()} ${request.failure()?.errorText || 'failed'}`)
    );
    await page.goto(`${baseUrl}/index.html`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__MOTION_READY === true);
    const canvasCheck = await page.evaluate(() => {
      const canvas = document.getElementById('scene');
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let nonTransparent = 0;
      let nonWhite = 0;
      for (let index = 0; index < pixels.length; index += 4) {
        if (pixels[index + 3] !== 0) nonTransparent += 1;
        if (pixels[index] < 250 || pixels[index + 1] < 250 || pixels[index + 2] < 250) nonWhite += 1;
      }
      return { width: canvas.width, height: canvas.height, nonTransparent, nonWhite };
    });
    if (canvasCheck.nonTransparent === 0 || canvasCheck.nonWhite === 0) {
      throw new Error(`Canvas validation failed: ${JSON.stringify(canvasCheck)}`);
    }
    for (const [name, progress] of [
      ['opening', 0.05],
      ['map', 0.42],
      ['comparison', 0.71],
      ['peak-month', 0.83],
      ['final', 0.96],
    ]) {
      await page.evaluate((value) => window.__setProgress(value), progress);
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
      await page.locator('#scene').screenshot({ path: path.join(outputDir, `${name}.png`) });
    }
    await page.close();

    if (!stillsOnly) {
      const videoDir = path.join(outputDir, '.video');
      fs.mkdirSync(videoDir, { recursive: true });
      const videoContext = await browser.newContext({
        viewport: { width: 1080, height: 1350 },
        recordVideo: { dir: videoDir, size: { width: 1080, height: 1350 } },
      });
      const videoPage = await videoContext.newPage();
      await videoPage.goto(
        `${baseUrl}/index.html?autoplay=1&duration=${encodeURIComponent(durationSeconds)}`,
        { waitUntil: 'networkidle' }
      );
      await videoPage.waitForFunction(() => window.__MOTION_READY === true);
      await videoPage.waitForFunction(() => window.__MOTION_DONE === true, null, {
        timeout: (durationSeconds + 10) * 1000,
      });
      const recordedVideo = videoPage.video();
      await videoContext.close();
      const recordedPath = await recordedVideo.path();
      fs.copyFileSync(recordedPath, path.join(outputDir, 'nantucket-mls-closings-2026.webm'));
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }

  console.log(`Rendered media to ${outputDir}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack : String(error));
  process.exitCode = 1;
});
