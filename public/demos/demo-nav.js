/* demo-nav.js — prev / next / pick-a-board bar for the standalone demo boards.
 *
 * The boards under `public/demos/` are copied verbatim by Astro, so they cannot
 * import `src/lib/demos.ts`. The order they page through is therefore served as
 * `/demos/nav.json`, rendered from that same module (`src/pages/demos/nav.json.ts`):
 * the bar and the /demos/ hub share one sequence — track, then the catalogue's
 * own project rank — and no board list is copied here.
 *
 * Two conditions the boards impose:
 *   • inside an iframe (a case page's `Дашборд` panel) nothing is rendered —
 *     paging around inside a 680px frame is not navigation;
 *   • a failed fetch leaves the board exactly as it was. The bar is an
 *     enhancement, so there is no fallback UI and no `<noscript>` rule.
 *
 * Styles: `demo-nav.css`, linked by this script (three boards load no demo.css).
 */

const HUB_HREF = '/demos/';
const DATA_URL = '/demos/nav.json';

/** `/demos/churn/` → `churn`. Anything outside the hub yields `''`. */
export function slugOf(pathname, prefix = HUB_HREF) {
  const rest = pathname.startsWith(prefix) ? pathname.slice(prefix.length) : '';
  const match = /^([^/?#]+)/.exec(rest);
  return match ? decodeURIComponent(match[1]) : '';
}

/** The hub's groups, flattened into the one sequence prev/next walks. */
export function flatten(groups) {
  return (groups || []).flatMap((group) =>
    (group.demos || []).map((demo) => ({ ...demo, group: group.label })),
  );
}

/**
 * Neighbours of `slug`, wrapping at both ends so every board has a prev and a
 * next. A slug the manifest does not know yields `index: -1` and no links — the
 * caller renders nothing rather than guessing a position.
 */
export function neighbors(list, slug) {
  const index = list.findIndex((demo) => demo.slug === slug);
  if (index === -1) return { index, prev: null, next: null };
  const count = list.length;
  if (count < 2) return { index, prev: null, next: null };
  return {
    index,
    prev: list[(index - 1 + count) % count],
    next: list[(index + 1) % count],
  };
}

function step(demo, dir) {
  const el = document.createElement(demo ? 'a' : 'span');
  el.className = `demo-nav-step demo-nav-${dir}`;
  if (demo) {
    el.href = demo.href;
    el.setAttribute('aria-label', `${dir === 'prev' ? 'Предыдущая' : 'Следующая'} доска: ${demo.title}`);
  } else {
    el.classList.add('demo-nav-off');
    el.setAttribute('aria-hidden', 'true');
  }

  const arrow = document.createElement('span');
  arrow.className = 'demo-nav-dir';
  arrow.textContent = dir === 'prev' ? '←' : '→';

  const title = document.createElement('span');
  title.className = 'demo-nav-title';
  title.textContent = demo ? demo.title : '';

  // The arrow sits on the outside of the bar (left for prev, right for next).
  if (dir === 'prev') el.append(arrow, title);
  else el.append(title, arrow);
  return el;
}

function picker(groups, slug) {
  const select = document.createElement('select');
  select.className = 'demo-nav-select';
  select.setAttribute('aria-label', 'Все демо');
  select.add(new Option('Все демо', HUB_HREF, false, false));

  for (const group of groups) {
    const box = document.createElement('optgroup');
    box.label = group.label;
    for (const demo of group.demos || []) {
      box.append(new Option(demo.title, demo.href, false, demo.slug === slug));
    }
    select.add(box);
  }

  select.addEventListener('change', () => window.location.assign(select.value));
  return select;
}

/** The bar itself, or `null` when this path is not a board the manifest knows. */
export function buildNav(data, pathname) {
  const groups = (data && data.groups) || [];
  const slug = slugOf(pathname);
  const { index, prev, next } = neighbors(flatten(groups), slug);
  if (index === -1) return null;

  const nav = document.createElement('nav');
  nav.className = 'demo-nav';
  nav.setAttribute('aria-label', 'Переключение между досками');
  nav.append(step(prev, 'prev'), picker(groups, slug), step(next, 'next'));
  return nav;
}

function mount() {
  if (window.self !== window.top) return;

  // Linked from here, not from each board: three boards ship their own palette
  // and load no demo.css, so a tag in the markup would leave them unstyled.
  if (!document.querySelector('link[href="/demos/demo-nav.css"]')) {
    const sheet = document.createElement('link');
    sheet.rel = 'stylesheet';
    sheet.href = '/demos/demo-nav.css';
    document.head.append(sheet);
  }

  fetch(DATA_URL, { cache: 'no-cache' })
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
    .then((data) => {
      const nav = buildNav(data, window.location.pathname);
      if (!nav) return;
      document.body.append(nav);
      document.body.classList.add('has-demo-nav');

      // Alt+←/→, the browser's own back/forward gesture on other sites; here it
      // pages the boards. Skipped while a form control has focus.
      document.addEventListener('keydown', (event) => {
        if (!event.altKey || event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        const tag = event.target && event.target.tagName;
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
        const link = nav.querySelector(event.key === 'ArrowLeft' ? '.demo-nav-prev' : '.demo-nav-next');
        if (link && link.href) window.location.assign(link.href);
      });
    })
    .catch(() => {
      /* No manifest, no bar — never a broken board. */
    });
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
}
