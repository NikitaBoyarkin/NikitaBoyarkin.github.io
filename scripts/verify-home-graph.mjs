// Regression check for the homepage's 3D section graph (`src/lib/rpg-graph*.ts`,
// `HomeRpgMap.astro`).
//
// The failure a markup grep cannot see: the graph renders, and the drag does
// nothing — because the lazy module never loaded, because it resolved a node it
// could not find, or because a drag ended up navigating. Those are runtime
// facts, so this drives a real browser against the build.
//
// Run against a served build (dist):
//   bun run serve-dist &                      # http://localhost:4321
//   bun run verify:home-graph
// Or point BASE_URL anywhere:
//   BASE_URL=http://localhost:4330/ bun run verify:home-graph
import { chromium } from 'playwright';

const baseUrl = process.env.BASE_URL || 'http://localhost:4321/';

const failures = [];
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
}

const browser = await chromium.launch();
const errors = [];

async function open(width, { reducedMotion = 'no-preference' } = {}) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    reducedMotion,
  });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto(new URL('index.html', baseUrl).href, { waitUntil: 'load' });
  return page;
}

try {
  // ---- Desktop: the toggle draws a graph, the drag rotates it ----------
  {
    const page = await open(1440);
    const flatEdges = await page.$eval('.rpg-edges', (layer) => getComputedStyle(layer).display);
    check('flat board hides the graph layer', flatEdges === 'none', flatEdges);

    await page.click('label[for="rpg-3d"]');
    await page.waitForSelector('.rpg-edge', { state: 'visible' });

    const beforeDrag = await page.$$eval('.rpg-edge', (lines) =>
      lines.map((line) => line.getAttribute('x2')).join(','),
    );
    const drawn = await page.$$eval('.rpg-edge', (lines) => lines.length);
    check('3D state draws the edges', drawn > 0, `${drawn} lines`);

    const opacity = await page.$eval('.rpg-loc[data-key="projects"]', (node) =>
      getComputedStyle(node).opacity,
    );
    check('nodes are placed by the projection', Number(opacity) > 0.3, `opacity ${opacity}`);

    const box = await page.$eval('.rpg-scene', (scene) => {
      const rect = scene.getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    });
    await page.mouse.move(box.x, box.y);
    await page.mouse.down();
    await page.mouse.move(box.x + 120, box.y + 40, { steps: 8 });
    await page.mouse.up();
    const afterDrag = await page.$$eval('.rpg-edge', (lines) =>
      lines.map((line) => line.getAttribute('x2')).join(','),
    );
    check('dragging rotates the graph', beforeDrag !== afterDrag);
    check('the URL did not change on a drag', page.url().endsWith('index.html'));

    // Depth is carried by the circle, not by the whole node: a faded label in
    // the back of the sphere is a label nobody reads.
    const opacities = await page.$$eval('.rpg-loc', (nodes) =>
      nodes.map((node) => Number(getComputedStyle(node).opacity)),
    );
    const faint = opacities.filter((value) => value < 0.9);
    check('depth does not fade the labels', faint.length === 0, `${faint.length} node(s) below 0.9`);

    // The legend is what makes the three dash patterns mean something without a
    // hover, and its counts are computed from the same edges the SVG draws.
    const legend = await page.evaluate(() => {
      const list = document.querySelector('.rpg-legend');
      if (!list) return null;
      return {
        display: getComputedStyle(list).display,
        chips: list.querySelectorAll('.rpg-legend-item').length,
        counts: [...list.querySelectorAll('.rpg-legend-count')].map((el) => Number(el.textContent)),
      };
    });
    check('the legend is shown with the graph', legend?.display === 'flex', String(legend?.display));
    check('one chip per edge kind', legend?.chips === 3, `${legend?.chips} chips`);
    check(
      'the legend counts every drawn edge',
      legend?.counts.reduce((sum, count) => sum + count, 0) === drawn,
      `${legend?.counts} vs ${drawn} lines`,
    );

    // Hovering a node explains why it is connected.
    await page.hover('.rpg-loc[data-key="projects"] .rpg-card');
    const tip = await page.$eval(
      '.rpg-loc[data-key="projects"] .rpg-tip',
      (node) => getComputedStyle(node).display,
    );
    check('the hover card explains the edges', tip !== 'none', `display ${tip}`);

    // A plain click on a node still navigates.
    await Promise.all([
      page.waitForURL(/projects\/$/, { timeout: 5000 }).catch(() => {}),
      page.click('.rpg-loc[data-key="projects"] .rpg-card'),
    ]);
    check('a click on a node still navigates', /projects\/$/.test(page.url()), page.url());
    await page.close();
  }

  // ---- Reduced motion: no 3D state to enter ----------------------------
  {
    const page = await open(1440, { reducedMotion: 'reduce' });
    const switchVisible = await page.$eval('.rpg-switch', (node) => getComputedStyle(node).display);
    check('reduced motion keeps the flat board', switchVisible === 'none', switchVisible);
    const legend = await page.$eval('.rpg-legend', (node) => getComputedStyle(node).display);
    check('reduced motion has no legend', legend === 'none', legend);
    await page.close();
  }

  // ---- Phone: reading order, no dead switch ---------------------------
  {
    const page = await open(390);
    const switchVisible = await page.$eval('.rpg-switch', (node) => getComputedStyle(node).display);
    check('the phone hides the 3D switch', switchVisible === 'none', switchVisible);
    const legend = await page.$eval('.rpg-legend', (node) => getComputedStyle(node).display);
    check('the phone has no legend', legend === 'none', legend);
    await page.close();
  }

  check('no console or page errors', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
}

if (failures.length) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log('\nall checks passed');
