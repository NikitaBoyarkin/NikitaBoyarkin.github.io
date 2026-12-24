// Regression check for the writing ("Статьи") index: its shape and its filter.
//
// Two things this guards.
//
// 1. The shape. `/writing/` is an archive list (`blog-list--rows`): one row per
//    post, stacked top-down. It used to be a horizontal snap track, and the
//    regression is silent — the markup still renders, the arrows are just gone
//    or the cards win back their 340px basis and the archive reads sideways. So
//    the list is measured in a real browser: no horizontal scrollport, every row
//    at the same left edge, every row as wide as the list.
//
// 2. The CSS-cascade bug fixed in `src/styles/blog.css`: `.blog-list` and
//    `.pagination` set an author `display`, which beats the UA `[hidden] {
//    display: none }` rule. Without the explicit `[hidden]` guard the static list
//    stayed visible after a filter click and the filtered results were appended
//    below the fold — so the click looked like it did nothing.
//
// Run against a served build (dist), e.g.:
//   bun run serve-dist &            # http://localhost:4321
//   bun run scripts/verify-writing-filter.mjs
// Or point BASE_URL anywhere:
//   BASE_URL=http://localhost:4330/ bun run scripts/verify-writing-filter.mjs
import { chromium } from 'playwright';

const baseUrl = process.env.BASE_URL || 'http://localhost:4321/';
const path = process.env.WRITING_PATH || 'writing/';
const tag = process.env.WRITING_TAG || 'python';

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

  // ---- Shape: a vertical archive list, not a sideways track --------------
  const list = await page.$eval('#blog-list', (el) => {
    const rows = Array.from(el.children).map((c) => c.getBoundingClientRect());
    return {
      display: getComputedStyle(el).display,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      width: Math.round(el.getBoundingClientRect().width),
      tops: rows.map((r) => Math.round(r.top)),
      lefts: rows.map((r) => Math.round(r.left)),
      widths: rows.map((r) => Math.round(r.width)),
    };
  });
  check(
    'the index has no horizontal scrollport',
    list.scrollWidth <= list.clientWidth + 1,
    `${list.scrollWidth}px in ${list.clientWidth}px`,
  );
  check('the index renders rows', list.tops.length > 0, `${list.tops.length} rows`);
  check(
    'rows stack downward',
    list.tops.every((top, i) => i === 0 || top > list.tops[i - 1]),
    list.tops.join(', '),
  );
  check('rows share one left edge', new Set(list.lefts).size === 1, list.lefts.join(', '));
  check(
    'every row spans the list width',
    list.widths.every((w) => Math.abs(w - list.width) <= 1),
    `${[...new Set(list.widths)].join(', ')}px in ${list.width}px`,
  );
  check(
    'no carousel controls on the index',
    (await page.locator('[data-carousel="articles"]').count()) === 0,
  );

  // ---- Tags: one control, not a wall of chips ------------------------------
  // The row used to be a chip per tag, split into "always on" and a disclosure
  // tail with a phone cap — three rules that drifted. The contract now: the
  // select is the only tag control, and it lists every tag plus the "all" entry.
  const tagSelect = page.locator('[data-tag-select]');
  check('one tag control on the page', (await tagSelect.count()) === 1);
  check(
    'no tag chips left beside it',
    (await page.locator('.tag-chip').count()) === 0,
  );
  const optionValues = await tagSelect.evaluate((el) =>
    Array.from(el.options).map((o) => o.value),
  );
  const tagTotal = await page
    .locator('#writing-posts-data')
    .evaluate((el) => {
      const posts = JSON.parse(el.textContent || '[]');
      return new Set(posts.flatMap((p) => p.tags)).size;
    });
  check(
    'the select lists every tag plus "all topics"',
    optionValues.length === tagTotal + 1 && optionValues[0] === '',
    `${optionValues.length} options for ${tagTotal} tags`,
  );
  check(`tag "${tag}" is selectable`, optionValues.includes(tag));

  await tagSelect.selectOption(tag);
  await page.waitForTimeout(300);

  const staticList = page.locator('#blog-list');
  const staticHidden =
    (await staticList.getAttribute('hidden')) !== null &&
    (await staticList.evaluate((el) => getComputedStyle(el).display)) === 'none';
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
  const cards = await page.locator('#blog-filter-results .blog-card').count();
  check('filtered results are non-empty', cards > 0, `${cards} cards`);

  const status = (await page.locator('#blog-filter-status').textContent())?.trim() ?? '';
  check('status announces the filter', status.includes(tag), JSON.stringify(status));

  // The whole point: results must be visible in place, not pushed far below the
  // (previously still-visible) static list.
  const firstTop = await page
    .locator('#blog-filter-results .blog-card')
    .first()
    .evaluate((el) => Math.round(el.getBoundingClientRect().top));
  check('first result sits at the top of the list, not below the fold', firstTop < 1500, `top=${firstTop}px`);

  // ---- Category select + text search: one control per axis ----------------
  await page.goto(`${baseUrl}${path}`, { waitUntil: 'networkidle', timeout: 30000 });
  const categorySelect = page.locator('[data-category-select]');
  check('one category select on the page', (await categorySelect.count()) === 1);
  check(
    'no category chip buttons left',
    (await page.locator('.filter-row .filter-tag[data-filter]').count()) === 0,
  );
  const searchInput = page.locator('[data-search-input]');
  check('one search field on the page', (await searchInput.count()) === 1);
  check('search field is live after JS', await searchInput.isVisible());

  // A real word from the embedded list, so the query cannot be a fixture that
  // silently matches nothing.
  const needle = await page.locator('#writing-posts-data').evaluate((el) => {
    const posts = JSON.parse(el.textContent || '[]');
    return String(posts[0]?.title || '').split(/\s+/)[0] || '';
  });
  if (needle) {
    await searchInput.fill(needle);
    await page.waitForTimeout(200);
    const searchCards = await page.locator('#blog-filter-results .blog-card').count();
    check('typed query filters the archive', searchCards > 0, `${needle} → ${searchCards} cards`);
    const q = new URL(page.url()).searchParams.get('q');
    check('query is mirrored into ?q=', q === needle, JSON.stringify(q));
    await page.reload({ waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(200);
    check(
      'reload restores the typed query',
      (await page.locator('#blog-filter-results .blog-card').count()) === searchCards &&
        (await page.locator('[data-search-input]').inputValue()) === needle,
    );
  }

  // Category badge on a card: must filter, not navigate.
  await page.goto(`${baseUrl}${path}`, { waitUntil: 'networkidle', timeout: 30000 });
  const badge = page.locator('.blog-card [data-card-category]').first();
  check('card category badge is a filter control', (await badge.count()) > 0);
  const category = await badge.getAttribute('data-card-category');
  const pathBefore = new URL(page.url()).pathname;
  await badge.click();
  await page.waitForTimeout(300);
  check('badge click does not navigate', new URL(page.url()).pathname === pathBefore, page.url());
  check('badge click filters the list', (await page.locator('#blog-filter-results .blog-card').count()) > 0);
  const badgeStatus = (await page.locator('#blog-filter-status').textContent())?.trim() ?? '';
  check('badge status reflects the category', category ? badgeStatus.includes(category) : true, JSON.stringify(badgeStatus));

  // URL state: category in the hash, typed text in `?q=`. A reload of the URL
  // the reader is on must rebuild the filtered view, not the full list.
  const hashNow = await page.evaluate(() => location.hash);
  await page.reload({ waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(300);
  const reloadedCards = await page.locator('#blog-filter-results .blog-card').count();
  const reloadedStaticHidden = (await page.locator('#blog-list').getAttribute('hidden')) !== null;
  check(
    'reload of the category hash restores the filtered view',
    hashNow.length > 1 && reloadedCards > 0 && reloadedStaticHidden,
    `hash ${JSON.stringify(hashNow)}, ${reloadedCards} cards`,
  );

  check('no page errors', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
}

if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed: ${failures.join(', ')}`);
  process.exit(1);
}
console.log('\nAll writing-filter checks passed.');
