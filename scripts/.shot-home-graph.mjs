/**
 * Screenshot the homepage graph after the 2026-11-29 pass, and measure the
 * label contrast the pass was about. Run against a served build:
 *   PORT=4330 bun run serve-dist &
 *   BASE_URL=http://localhost:4330 bun run /tmp/shot-graph.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const OUT = 'reports/home-graph-after';
const BASE = process.env.BASE_URL || 'http://localhost:4330';
mkdirSync(OUT, { recursive: true });

const lum = (rgb) => {
  const [r, g, b] = rgb.map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const parse = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number);

const browser = await chromium.launch();
for (const theme of ['light', 'dark']) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    colorScheme: theme,
  });
  await ctx.addInitScript((t) => {
    try {
      localStorage.setItem('theme', t);
    } catch {}
  }, theme);
  const page = await ctx.newPage();
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.click('label[for="rpg-3d"]');
  await page.waitForSelector('.rpg-edge', { state: 'visible' });
  await page.waitForTimeout(700);

  const scene = await page.$('.rpg');
  await scene.screenshot({ path: `${OUT}/desktop-1440-${theme}-graph.png` });

  const measured = await page.evaluate(() => {
    const pageBg = getComputedStyle(document.body).backgroundColor;
    const labels = [...document.querySelectorAll('.rpg-name-graph')].map((el) => {
      const line = el.closest('.rpg-loc');
      return {
        text: el.textContent.trim(),
        color: getComputedStyle(el).color,
        opacity: getComputedStyle(line).opacity,
      };
    });
    return { pageBg, labels };
  });
  const bg = parse(measured.pageBg);
  const ratios = measured.labels.map((label) => {
    const fg = parse(label.color);
    const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
    return { text: label.text, ratio: (hi + 0.05) / (lo + 0.05), opacity: label.opacity };
  });
  const worst = ratios.sort((a, b) => a.ratio - b.ratio)[0];
  console.log(
    theme,
    `labels ${ratios.length}, worst ${worst.text} ${worst.ratio.toFixed(2)}:1 (node opacity ${worst.opacity})`,
  );
  await ctx.close();
}

// Phone: the flat board, no graph and no legend.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const map = await page.$('.rpg');
  await map.screenshot({ path: `${OUT}/mobile-390-flat.png` });
  console.log('phone legend display:', await page.$eval('.rpg-legend', (n) => getComputedStyle(n).display));
  await ctx.close();
}

await browser.close();
console.log('shots →', OUT);
