// Header search + theme behaviour for the top bar, extracted from
// `src/components/HeaderNewTab.astro` so the component stays under the
// repository's 5 000-token file budget. Imported from that component's
// module script, so Astro still bundles it client-side.

  import {
    highlightRanges,
    prepareIndex,
    rankEntries,
    tokenize,
    type PreparedIndex,
    type SearchEntry,
  } from '../lib/search-rank';
  import { track, whenAnalyticsReady } from '../lib/analytics';
  import { asLocale, INTL_TAG, type Locale } from '../lib/i18n';

  const MAX_ROWS = 6;

  function init() {
    const root = document.querySelector<HTMLElement>('[data-nth]');
    if (!root) return;

    const locale = INTL_TAG[asLocale(document.documentElement.lang)];
    const clock = document.getElementById('nt-clock') as HTMLTimeElement | null;
    const dateEl = document.getElementById('nt-date');

    // Minute precision, so a 10s tick only exists to catch the rollover without
    // a busy loop.
    const timeFmt = new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const dateFmt = new Intl.DateTimeFormat(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    if (clock && dateEl) {
      const tick = () => {
        const now = new Date();
        clock.textContent = timeFmt.format(now);
        clock.dateTime = now.toISOString();
        dateEl.textContent = dateFmt.format(now).replace(/^\p{Ll}/u, (c) => c.toUpperCase());
      };
      tick();
      setInterval(tick, 10_000);
    }

    const form = document.getElementById('nt-form') as HTMLFormElement | null;
    const input = document.getElementById('nt-input') as HTMLInputElement | null;
    const results = document.getElementById('nt-results');
    const status = document.getElementById('nt-status');
    const indexUrl = root.dataset.indexUrl;
    if (!form || !input || !results || !indexUrl) return;

    // A phone bar has ~168px for the field; the desktop placeholder needs 246,
    // so it was cut after «Поиск». Short text instead of hiding the brand.
    const shortPlaceholder = root.dataset.placeholderShort;
    if (shortPlaceholder && window.matchMedia('(max-width: 767px)').matches) {
      input.placeholder = shortPlaceholder;
    }

    // The magnifier opens the field in place; Escape — or a click outside it —
    // collapses it again. `data-open` on the wrapper is the whole state, so the
    // collapsed bar and the open field are one element and no layout is re-run
    // on load.
    const toggle = document.getElementById('nt-toggle') as HTMLButtonElement | null;
    const wrap = form.parentElement;
    const setOpen = (open: boolean, focusBack = false): void => {
      if (!wrap || !toggle) return;
      if (open) wrap.dataset.open = '1';
      else delete wrap.dataset.open;
      toggle.setAttribute('aria-expanded', String(open));
      if (open) {
        input.focus();
        return;
      }
      input.value = '';
      close();
      if (focusBack) toggle.focus();
    };
    if (toggle) {
      toggle.addEventListener('click', () => setOpen(!wrap?.hasAttribute('data-open')));
      // A click anywhere else means "done": collapse, but do not steal focus
      // from whatever the visitor aimed at.
      document.addEventListener('click', (e) => {
        if (wrap?.hasAttribute('data-open') && !wrap.contains(e.target as Node)) setOpen(false);
      });
      // Bound on the wrapper, not the input: once focus moves into the results
      // list, an Escape aimed at the input never arrived.
      wrap?.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && wrap.hasAttribute('data-open')) {
          e.stopPropagation();
          setOpen(false, true);
        }
      });
    }

    const explorerUrl = root.dataset.explorerUrl || '/';
    const typeOf = (tp: string) => root.dataset[`type${tp[0].toUpperCase()}${tp.slice(1)}`] || tp;

    // `<html lang>` is the only locale signal the client has. Narrow it to the
    // known set: a French page must not read as Russian here, or the search
    // facet labels come back in the wrong language.
    const htmlLang = document.documentElement.lang;
    const lang: Locale = htmlLang === 'en' || htmlLang === 'fr' ? htmlLang : 'ru';

    let index: PreparedIndex | null = null;
    let rows: SearchEntry[] = [];
    let active = -1;
    let lastReported = '';

    async function getIndex(): Promise<void> {
      if (!index) {
        try {
          const res = await fetch(indexUrl!);
          if (res.ok) index = prepareIndex((await res.json()) as SearchEntry[]);
        } catch {
          // Leave `index` null: one flaky fetch used to disable the search for
          // the rest of the page session, with no way to recover.
        }
      }
    }

    function close() {
      results!.hidden = true;
      results!.innerHTML = '';
      input!.setAttribute('aria-expanded', 'false');
      input!.removeAttribute('aria-activedescendant');
      if (status) status.textContent = '';
      active = -1;
    }

    /** Marked result text as DOM nodes: `highlightRanges` returns code-unit
     *  offsets into the untouched string, so case/`ё` folding never travels
     *  through an HTML string. Index data is set as text nodes and can never be
     *  parsed as markup. */
    function markedFragment(text: string, tokens: string[]): DocumentFragment {
      const frag = document.createDocumentFragment();
      let at = 0;
      for (const [rawStart, rawEnd] of highlightRanges(text, tokens)) {
        // Contract: sorted and non-overlapping. The clamp only guards against
        // duplicating or dropping text if that ever slips.
        const start = Math.max(at, rawStart);
        const end = Math.min(text.length, Math.max(start, rawEnd));
        if (start > at) frag.append(document.createTextNode(text.slice(at, start)));
        if (end > start) {
          const mark = document.createElement('mark');
          mark.append(document.createTextNode(text.slice(start, end)));
          frag.append(mark);
        }
        at = end;
      }
      if (at < text.length) frag.append(document.createTextNode(text.slice(at)));
      return frag;
    }

    function render() {
      const raw = input!.value.trim();
      const tokens = tokenize(raw);
      if (!tokens.length) {
        close();
        return;
      }

      rows = rankEntries(index || [], tokens, lang, MAX_ROWS);

      results!.innerHTML = '';
      if (!rows.length) {
        const empty = document.createElement('li');
        empty.className = 'nt-result nt-result-empty';
        empty.textContent = root!.dataset.empty || '';
        results!.append(empty);
      } else {
        rows.forEach((r, i) => {
          const li = document.createElement('li');
          li.className = 'nt-result';
          li.setAttribute('role', 'option');
          li.setAttribute('aria-selected', 'false');
          li.dataset.idx = String(i);
          li.id = `nt-option-${i}`;

          const a = document.createElement('a');
          a.href = r.href;

          const type = document.createElement('span');
          type.className = 'nt-result-type';
          type.textContent = typeOf(r.type);

          const title = document.createElement('span');
          title.className = 'nt-result-title';
          title.append(markedFragment(r.title, tokens));
          a.append(type, title);

          if (r.desc) {
            const desc = document.createElement('span');
            desc.className = 'nt-result-desc';
            // The CSS clamps this to two lines; without a title the cut text is
            // unreachable without opening the result. Same contract as
            // `SearchBox.astro` (DESIGN.md:368), and the plain text, not the
            // `<mark>`-highlighted fragment, so the tooltip reads cleanly.
            desc.title = r.desc;
            desc.append(markedFragment(r.desc, tokens));
            a.append(desc);
          }
          li.append(a);
          results!.append(li);
        });

        // The Explorer handoff only helps when the list has something;
        // offering "all results" over an empty state was a dead end.
        const more = document.createElement('li');
        more.className = 'nt-result nt-result-all';
        const moreLink = document.createElement('a');
        moreLink.href = `${explorerUrl}?q=${encodeURIComponent(raw)}`;
        moreLink.textContent = root!.dataset.all || '';
        more.append(moreLink);
        results!.append(more);
      }

      results!.hidden = false;
      input!.setAttribute('aria-expanded', 'true');
      input!.removeAttribute('aria-activedescendant');
      active = -1;
      if (status) {
        status.textContent = rows.length
          ? `${root!.dataset.found || ''}: ${rows.length}`
          : root!.dataset.empty || '';
      }

      if (raw !== lastReported) {
        lastReported = raw;
        track(rows.length ? 'search_used' : 'search_no_results', {
          query: raw.slice(0, 100),
          results_count: rows.length,
          locale: lang,
          // Kept as `hero` on purpose: the event series predates the move and
          // renaming it would split the history at 2026-11-28 for no gain.
          surface: 'hero',
        });
      }
    }

    let debounce: ReturnType<typeof setTimeout> | undefined;
    input.addEventListener('input', () => {
      clearTimeout(debounce);
      debounce = setTimeout(async () => {
        await getIndex();
        render();
      }, 120);
    });

    function move(delta: number) {
      const items = results!.querySelectorAll<HTMLElement>('.nt-result[data-idx]');
      if (!items.length) return;
      active = (active + delta + items.length) % items.length;
      items.forEach((it, i) => {
        it.classList.toggle('is-active', i === active);
        it.setAttribute('aria-selected', String(i === active));
      });
      const current = items[active];
      if (current?.id) input!.setAttribute('aria-activedescendant', current.id);
    }

    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        move(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        move(-1);
      } else if (e.key === 'Escape') {
        close();
        input.blur();
      }
    });

    // `/` and `⌘K` belong to the bar's search on this page. Capture phase plus
    // `stopPropagation` keeps SearchBox's bubble-phase handler from opening the
    // drawer panel at the same time; once the drawer is open, that handler wins.
    document.addEventListener(
      'keydown',
      (e) => {
        if (document.body.classList.contains('nav-open')) return;
        const el = document.activeElement;
        const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');
        // `e.code` is the physical key: with a ЙЦУКЕН layout `e.key` reports the
        // produced character (`ё`/`.`), so `e.key === '/'` alone never fired.
        // Same rule as SearchBox's handler.
        // `?` is Shift+Slash on the same physical key and belongs to the shortcut
        // sheet; without the `shiftKey` exclusion this handler swallowed it.
        const slash = (e.code === 'Slash' || e.key === '/') && !typing && !e.shiftKey;
        const cmdK = (e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey);
        if (!slash && !cmdK) return;
        e.preventDefault();
        e.stopPropagation();
        // The field is collapsed by default, and a `display: none` input cannot
        // take focus — the shortcut opens it first, same as SearchBox opens the
        // drawer before focusing its panel.
        setOpen(true);
      },
      true,
    );

    // The capture causes the navigation, so it must wait for the SDK (bounded)
    // — an in-flight capture dies with the page otherwise. Same as SearchBox.
    function go(href: string, rank: number, type: string) {
      whenAnalyticsReady(() => {
        track('search_result_click', {
          query: input!.value.trim().slice(0, 100),
          rank,
          href,
          type,
          locale: lang,
          surface: 'hero',
        });
        window.location.href = href;
      });
    }

    results!.addEventListener('click', (e) => {
      const a = (e.target as Element | null)?.closest('a');
      // Modified clicks (new tab, download) keep native behaviour.
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const idx = a.closest('.nt-result')?.getAttribute('data-idx');
      e.preventDefault();
      if (idx == null) {
        go(a.href, rows.length + 1, 'all');
        return;
      }
      go(a.href, Number(idx) + 1, rows[Number(idx)].type);
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const query = input.value.trim();
      if (!query) return;
      const i = active >= 0 && rows[active] ? active : 0;
      const target = rows[i];
      go(
        target ? target.href : `${explorerUrl}?q=${encodeURIComponent(query)}`,
        target ? i + 1 : rows.length + 1,
        target ? target.type : 'all',
      );
    });

    document.addEventListener('click', (e) => {
      if (!root.contains(e.target as Node)) close();
    });
  }

  init();
