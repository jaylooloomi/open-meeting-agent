// Reproducible social preview images.
// Writes the SVG sources and renders PNGs with the locally installed Google Chrome:
//   docs/images/social-preview.svg  (1280x640)  -> docs/images/social-preview.png
//   site/assets/social-preview.svg         (1200x630)  -> site/assets/social-preview.png
// Both come from one layout, scaled to fit. Run: node scripts/render-social-images.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const duck = fs.readFileSync(path.join(root, 'docs/images/duck-meeting-icon.svg'), 'utf8');
const duckInner = duck.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

// Design canvas: 1280x640. Every element stays inside a 40px safe area.
const DESIGN_W = 1280;
const DESIGN_H = 640;

function design() {
  return `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0b2a25"/>
      <stop offset="1" stop-color="#124b3e"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.2" r="0.6">
      <stop offset="0" stop-color="#24b49c" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#24b49c" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${DESIGN_W}" height="${DESIGN_H}" fill="url(#bg)"/>
  <rect width="${DESIGN_W}" height="${DESIGN_H}" fill="url(#glow)"/>
  <svg x="560" y="56" width="160" height="160" viewBox="0 0 64 64">${duckInner}</svg>
  <text x="640" y="268" text-anchor="middle" font-family="Segoe UI, Noto Sans TC, Arial, sans-serif" font-size="68" font-weight="700" fill="#fffef6">Open Meeting Agent</text>
  <text x="640" y="336" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="36" font-weight="600" fill="#ffce55">Record meetings. Let your Agent take notes.</text>
  <text x="640" y="410" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="27" fill="#d8efe9">Google Meet · Microsoft Teams</text>
  <text x="640" y="452" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="27" fill="#d8efe9">Codex · Claude Code · Antigravity</text>
  <text x="640" y="494" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="27" fill="#d8efe9">Windows 10/11 · Recordings stay on your computer</text>
  <text x="640" y="596" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="22" fill="#9fd3c7">jaylooloomi.github.io/open-meeting-agent</text>`;
}

function svgDoc(width, height) {
  // Scale the 1280x640 design to fit the target canvas, centred vertically.
  const scale = Math.min(width / DESIGN_W, height / DESIGN_H);
  const tx = (width - DESIGN_W * scale) / 2;
  const ty = (height - DESIGN_H * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<g transform="translate(${tx} ${ty}) scale(${scale})">${design()}
</g>
</svg>
`;
}

const targets = [
  {svg: 'docs/images/social-preview.svg', png: 'docs/images/social-preview.png', w: 1280, h: 640},
  {svg: 'site/assets/social-preview.svg', png: 'site/assets/social-preview.png', w: 1200, h: 630},
];

const browser = await chromium.launch({channel: 'chrome', headless: true});
try {
  for (const t of targets) {
    const svg = svgDoc(t.w, t.h);
    fs.writeFileSync(path.join(root, t.svg), svg);
    const page = await browser.newPage({viewport: {width: t.w, height: t.h}, deviceScaleFactor: 1});
    await page.setContent(`<!doctype html><html><head><style>html,body{margin:0;padding:0;overflow:hidden}</style></head><body>${svg}</body></html>`);
    await page.screenshot({path: path.join(root, t.png), clip: {x: 0, y: 0, width: t.w, height: t.h}});
    await page.close();
    const kb = Math.round(fs.statSync(path.join(root, t.png)).size / 1024);
    console.log(`${t.png}: ${t.w}x${t.h}, ${kb} KB`);
  }
} finally {
  await browser.close();
}
