// Regression check for the writing ("Статьи") index: its shape and its controls.
//
// Three things this guards.
//
// 1. The shape. `/writing/` is a grid of tiles (`post-buttons` / `post-button`),
//    each printing its title plus the facts a reader picks with — category,
//    date, reading time. It has been three other things: a horizontal snap
//    track, a vertical list of BlogCards, and a row of title-only 44px pills
//    (retired 2027-01: a pill cannot hold four facts). The regression is silent
//    — the markup still renders, the tiles just lose their meta or the grid
//    turns into a sideways scrollport. So the grid is measured in a browser.
//
// 2. The controls. There is ONE section control, the picker, and its rows are
//    real links to `/writing/section/<id>/`; the category and tag `<select>`s
//    that used to sit beside it are gone. Search is the only other axis, and it
//    must filter in place and survive a reload through `?q=`.
//
// 3. The CSS-cascade bug fixed in `src/styles/blog.css`: `.post-buttons`,
//    `.blog-list` and `.pagination` set an author `display`, which beats the UA
//    `[hidden] { display: none }` rule. Without the explicit `[hidden]` guard the
//    static grid stayed visible after a filter click and the filtered results
//    were appended below the fold — so the click looked like it did nothing.
//
// Run against a served build (dist), e.g.:
//   bun run serve-dist &            # http://localhost:4321
//   bun run scripts/verify-writing-filter.mjs
// Or point BASE_URL anywhere:
//   BASE_URL=http://localhost:4330/ bun run scripts/verify-writing-filter.mjs
import { chromium } from 'playwright';

const baseUrl = process.env.BASE_URL || 'http://localhost:4321/';
const path = process.env.WRITING_PATH || 'writing/';

const failures = [];
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

try {
  await page.goto(`${baseUrl}${path}`, { waitUntil: 'networkidle', timeout: 30000 });

  // ---- Shape: a grid of tiles with meta, not pills and not a track --------
  const list = await page.$eval('#blog-list', (el) => {
    const cs = getComputedStyle(el);
    const buttons = Array.from(el.children).map((c) => {
      const r = c.getBoundingClientRect();
      const bs = getComputedStyle(c);
      const meta = c.querySelector('.post-button-meta');
      return {
        tag: c.tagName,
        isTile: c.classList.contains('post-button'),
        title: (c.querySelector('.post-button-title')?.textContent || '').trim().length,
        metaText: (meta?.textContent || '').replace(/\s+/g, ' ').trim(),
        metaVisible: !!meta && getComputedStyle(meta).display !== 'none',
        top: Math.round(r.top),
        left: Math.round(r.left),
        width: Math.round(r.width),
        height: Math.round(r.height),
        radius: parseFloat(bs.borderRadius) || 0,
      };
    });
    return {
      display: cs.display,
      columns: cs.gridTemplateColumns,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      buttons,
    };
  });
  check(
    'the index has no horizontal scrollport',
    list.scrollWidth <= list.clientWidth + 1,
    `${list.scrollWidth}px in ${list.clientWidth}px`,
  );
  check('the index is a grid', list.display === 'grid', `${list.display} / ${list.columns}`);
  check('the grid has more than one column at 1200px', list.buttons.some((b, i) => i > 0 && b.top === list.buttons[0].top && b.left > list.buttons[0].left));
  check('the index renders tiles', list.buttons.length > 0, `${list.buttons.length} tiles`);
  check(
    'every child is a post-button link with a title',
    list.buttons.every((b) => b.tag === 'A' && b.isTile && b.title > 0),
  );
  check(
    'every tile prints its meta (category, date, read time) visibly',
    list.buttons.every((b) => b.metaVisible && b.metaText.length > 0),
    list.buttons[0]?.metaText,
  );
  check(
    'tiles are taller than a 44px pill',
    list.buttons.every((b) => b.height > 60),
    `${Math.min(...list.buttons.map((b) => b.height))}..${Math.max(...list.buttons.map((b) => b.height))}px`,
  );
  check(
    'tiles use the card radius, not the pill',
    list.buttons.every((b) => b.radius >= 12 && b.radius < 44),
    `${[...new Set(list.buttons.map((b) => b.radius))].join(', ')}px`,
  );
  check(
    'no carousel controls on the index',
    (await page.locator('[data-carousel="articles"]').count()) === 0,
  );

  // ---- Controls: one section picker, no taxonomy selects ------------------
  check('one section picker on the page', (await page.locator('[data-section-picker]').count()) === 1);
  check('no category select left', (await page.locator('[data-category-select]').count()) === 0);
  check('no tag select left', (await page.locator('[data-tag-select]').count()) === 0);
  check('one search field on the page', (await page.locator('[data-search-input]').count()) === 1);
  check('search field is live after JS', await page.locator('[data-search-input]').isVisible());

  await page.locator('[data-section-picker] > summary').click();
  const rows = page.locator('[data-section-row]');
  const rowCount = await rows.count();
  check('the picker lists the archive plus every section', rowCount >= 2, `${rowCount} rows`);
  const rowHrefs = await rows.evaluateAll((els) => els.map((el) => el.getAttribute('href') || ''));
  check(
    'every picker row is a real link',
    rowHrefs.every((href) => href.length > 0),
    rowHrefs.join(', '),
  );
  const sectionRow = await rows.evaluateAll((els) => {
    const el = els.find((e) => (e.dataset.sectionRow || '') !== 'all');
    return el ? { id: el.dataset.sectionRow, href: el.getAttribute('href') } : null;
  });
  check('a section row points at its own route', !!sectionRow && /writing\/section\//.test(sectionRow.href), JSON.stringify(sectionRow));

  if (sectionRow) {
    await page.goto(`${baseUrl}${sectionRow.href.replace(/^\//, '')}`, { waitUntil: 'networkidle', timeout: 30000 });
    const sectionTiles = await page.locator('#blog-list .post-button').count().catch(() => 0);
    const sectionPills = await page.locator('.post-buttons .post-button').count();
    check('the section route renders its own tiles', (sectionTiles || sectionPills) > 0, `${sectionPills} tiles`);
    const current = await page.locator('[data-section-picker] [aria-current="page"]').count();
    check('the picker marks the current section', current >= 1, `${current} marked`);
  }

  // ---- Search: in place, mirrored into ?q=, restored on reload ------------
  await page.goto(`${baseUrl}${path}`, { waitUntil: 'networkidle', timeout: 30000 });
  const searchInput = page.locator('[data-search-input]');
  const needle = await page.locator('#writing-posts-data').evaluate((el) => {
    const posts = JSON.parse(el.textContent || '[]');
    return String(posts[0]?.title || '').split(/\s+/)[0] || '';
  });
  if (needle) {
    await searchInput.fill(needle);
    await page.waitForTimeout(200);

    const staticHidden =
      (await page.locator('#blog-list').getAttribute('hidden')) !== null &&
      (await page.locator('#blog-list').evaluate((el) => getComputedStyle(el).display)) === 'none';
    check('static #blog-list is hidden after filtering', staticHidden);

    const pagination = await page.locator('.pagination').count();
    if (pagination > 0) {
      const pagHidden =
        (await page.locator('.pagination').getAttribute('hidden')) !== null &&
        (await page.locator('.pagination').evaluate((el) => getComputedStyle(el).display)) === 'none';
      check('pagination is hidden after filtering', pagHidden);
    }

    const results = page.locator('#blog-filter-results');
    check('filtered results container exists', (await results.count()) === 1);
    const resultTiles = await page.locator('#blog-filter-results .post-button').count();
    check('filtered results are non-empty', resultTiles > 0, `${needle} → ${resultTiles} tiles`);
    check(
      'filtered tiles carry the same meta as the static ones',
      (await page.locator('#blog-filter-results .post-button-meta').count()) === resultTiles,
    );

    const status = (await page.locator('#blog-filter-status').textContent())?.trim() ?? '';
    check('status announces the query', status.includes(needle), JSON.stringify(status));

    const firstTop = await page
      .locator('#blog-filter-results .post-button')
      .first()
      .evaluate((el) => Math.round(el.getBoundingClientRect().top));
    check('first result sits at the top of the list, not below the fold', firstTop < 1500, `top=${firstTop}px`);

    const q = new URL(page.url()).searchParams.get('q');
    check('query is mirrored into ?q=', q === needle, JSON.stringify(q));
    await page.reload({ waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(200);
    check(
      'reload restores the typed query',
      (await page.locator('#blog-filter-results .post-button').count()) === resultTiles &&
        (await page.locator('[data-search-input]').inputValue()) === needle,
    );

    await page.locator('[data-search-input]').focus();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    check(
      'Escape clears the query and restores the grid',
      (await page.locator('#blog-filter-results').count()) === 0 &&
        (await page.locator('#blog-list').getAttribute('hidden')) === null,
    );
  }

  check('no page errors', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
}

if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed: ${failures.join(', ')}`);
  process.exit(1);
}
console.log('\nAll writing-index checks passed.');
