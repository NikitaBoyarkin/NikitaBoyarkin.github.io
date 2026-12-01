import { describe, it, expect, beforeEach, beforeAll, mock } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  attachPosthog,
  flushAnalyticsQueue,
  readAudience,
  registerSuperProperties,
  resetAnalyticsForTests,
  track,
  writeAudience,
} from '../../src/lib/analytics';
import { AUDIENCES, DEFAULT_AUDIENCE } from '../../src/lib/projects';
import { CAL_BOOKING_URL } from '../../src/lib/contact';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ph = any;

const makePh = (): Ph => ({
  __loaded: true,
  capture: mock(() => {}),
  register: mock(() => {}),
});

/** Every capture() call as { event, props }. */
const captured = (ph: Ph) =>
  ph.capture.mock.calls.map((c: unknown[]) => ({ event: c[0] as string, props: c[1] as Record<string, unknown> }));

const lastPropsFor = (ph: Ph, event: string) =>
  captured(ph)
    .filter((c: { event: string }) => c.event === event)
    .pop()?.props;

const ROOT = join(__dirname, '..', '..');
const src = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

/**
 * A page from `dist/`, the same directory `tests/built/*.test.ts` reads. The
 * source greps below cannot tell a rendered branch from a comment or a dead
 * `if`, so anything about what a visitor actually gets is asserted against the
 * built artifact. `dist/` is a build precondition for this suite (see
 * `tests/built/homepage-gate.test.ts`); a missing page fails loudly with ENOENT
 * rather than skipping.
 */
const built = (rel: string) => readFileSync(join(ROOT, 'dist', rel), 'utf8');

/** The one `<header>` element of a built page, or `''` when it has none. */
const headerOf = (d: string) => d.match(/<header[\s\S]*?<\/header>/)?.[0] ?? '';

// ---------------------------------------------------------------------------
// Buffering — must run FIRST: it asserts the pre-attach state of the module,
// and `attachPosthog` is sticky for the rest of this file.
// ---------------------------------------------------------------------------
describe('buffering before PostHog attaches (the lazy-SDK window)', () => {
  // Order-independent: reset the module state ONCE before the describe, so a
  // sibling test file that attached an SDK earlier in the run cannot pre-empt
  // the pre-attach window. (Not beforeEach — this describe deliberately relies
  // on the event buffered by its first test being flushed by its second.)
  beforeAll(() => resetAnalyticsForTests());

  it('does not throw and does not capture when no SDK is attached yet', () => {
    expect(() =>
      track('persona_gate_view', { lang: 'ru', has_stored_choice: false })
    ).not.toThrow();
  });

  it('flushes the buffered gate view once the SDK attaches', () => {
    const ph = makePh();
    attachPosthog(ph);
    flushAnalyticsQueue();

    const props = lastPropsFor(ph, 'persona_gate_view');
    expect(props, 'buffered persona_gate_view was dropped on flush').toBeTruthy();
    expect(props).toEqual({ lang: 'ru', has_stored_choice: false });
  });
});

// ---------------------------------------------------------------------------
// AC6 — the two persona events reach PostHog with the PRD §11 props.
// ---------------------------------------------------------------------------
describe('persona events (PRD §11)', () => {
  let ph: Ph;

  beforeEach(() => {
    ph = makePh();
    attachPosthog(ph);
  });

  it('sends persona_gate_view { lang, has_stored_choice }', () => {
    track('persona_gate_view', { lang: 'en', has_stored_choice: true });
    expect(lastPropsFor(ph, 'persona_gate_view')).toEqual({
      lang: 'en',
      has_stored_choice: true,
    });
  });

  it('sends persona_selected { persona, lang, source } from the gate', () => {
    track('persona_selected', { persona: 'hr', lang: 'ru', source: 'gate' });
    expect(lastPropsFor(ph, 'persona_selected')).toEqual({
      persona: 'hr',
      lang: 'ru',
      source: 'gate',
    });
  });

  it('sends persona_selected with source:switch from the role switcher', () => {
    track('persona_selected', { persona: 'manager', lang: 'ru', source: 'switch' });
    expect(lastPropsFor(ph, 'persona_selected')).toMatchObject({ source: 'switch' });
  });

  it('never lets a throwing SDK break the caller', () => {
    const broken = makePh();
    broken.capture = mock(() => {
      throw new Error('sdk exploded');
    });
    attachPosthog(broken);
    expect(() => track('persona_selected', { persona: 'hr', lang: 'ru', source: 'gate' })).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// AC2 — the stored choice is the single source of truth for the attribute and
// the super-property.
// ---------------------------------------------------------------------------
describe('audience storage (AC2)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-audience');
  });

  it('writeAudience persists the key and mirrors it onto <html data-audience>', () => {
    writeAudience('hr');
    expect(window.localStorage.getItem('audience')).toBe('hr');
    expect(document.documentElement.getAttribute('data-audience')).toBe('hr');
    expect(readAudience()).toBe('hr');
  });

  it('accepts every taxonomy value', () => {
    for (const a of AUDIENCES) {
      writeAudience(a);
      expect(readAudience()).toBe(a);
    }
  });

  it('rejects the retired taxonomy instead of trusting it', () => {
    for (const stale of ['recruiter', 'analyst', 'learner', 'nonsense']) {
      window.localStorage.setItem('audience', stale);
      expect(readAudience(), `"${stale}" must not survive`).not.toBe(stale);
    }
  });

  it('returns null when nothing is stored', () => {
    expect(readAudience()).toBeNull();
  });

  it('registers audience as a super-property after a choice is made', () => {
    const ph = makePh();
    attachPosthog(ph);
    writeAudience('manager');
    registerSuperProperties();

    // register() may be called with (props) or (name, props); flatten the args
    // and look for any object carrying `audience`.
    const withAudience = ph.register.mock.calls
      .flat()
      .find((a: unknown) => a && typeof a === 'object' && 'audience' in (a as object));

    expect(withAudience, 'audience super-property was not registered').toBeTruthy();
    expect((withAudience as Record<string, unknown>).audience).toBe('manager');
  });
});

// ---------------------------------------------------------------------------
// Wiring — the components must call track() with the agreed props, and the six
// role routes from PRD §6 must exist. A source assertion is the mechanism here:
// nothing else fails if the component stops tracking.
// ---------------------------------------------------------------------------
describe('wiring (PRD §6, §9, §10)', () => {
  it('RoleTabs tracks a tab-sourced selection and stores it', () => {
    // 2026-11-15: the three bodies merged onto `/hire/`, so the surface that owns
    // the choice is the tab strip. It must do what `RoleSwitch` did — write the
    // choice and emit the event — and it is the only place that may.
    const s = src('src/components/RoleTabs.astro');
    expect(s).toContain("track('persona_selected'");
    expect(s).toMatch(/source:\s*'tab'/);
    expect(s, 'the tab strip must write the choice').toContain('writeAudience');
  });

  it('mounts the new-tab surface on / and /en/, and keeps the landings linked', () => {
    // The three gate cards left the homepage on 2026-10-24 by the owner's call.
    // The guard moves with the surface rather than disappearing: the homepage
    // must mount the new-tab hero, and the persona landings it used to open must
    // still be one tap away from the header. On 2026-11-13 the header's three
    // role buttons were replaced by a single «Найм» entry point into the hiring
    // hub, so the header assertion follows that anchor instead of the retired
    // role-buttons component.
    expect(src('src/pages/index.astro')).toMatch(/HomeNewTab[^>]*lang="ru"/);
    expect(src('src/pages/en/index.astro')).toMatch(/HomeNewTab[^>]*lang="en"/);

    const base = src('src/layouts/Base.astro');
    expect(base, 'the header lost its hiring entry point').toContain('class="nav-hire"');
    expect(base, 'the header no longer links the RU hiring hub').toContain(
      "withBase('hire/')",
    );
    expect(base, 'the header no longer links the EN hiring hub').toContain(
      "withBase('en/hire/')",
    );
    expect(base, 'the hiring entry point never marks itself current').toMatch(
      /nav-hire[\s\S]{0,400}?isNavCurrent\('hire'\)/,
    );

    // The greps above read the source, where a comment or a dead branch keeps
    // them green with the header entry point gone. These read the built pages
    // the browser gets: the anchor must be in the real `<header>`, and the
    // retired three-role-buttons surface must not be. Scoping to `<header>`
    // matters — the role landings link each other legitimately.
    for (const [file, lang] of [
      ['index.html', 'ru'],
      ['en/index.html', 'en'],
    ] as const) {
      const d = built(file);
      expect(d, `${file}: the built page has no hiring entry point`).toContain('class="nav-hire"');

      const header = headerOf(d);
      expect(header, `${file}: no <header> in the built page`).not.toBe('');
      expect(header, `${file}: the header lost its hiring entry point`).toContain('class="nav-hire"');

      const roleHref = (role: string) => (lang === 'en' ? `/en/hire/${role}/` : `/hire/${role}/`);
      for (const role of ['hr', 'manager', 'colleague']) {
        expect(
          header,
          `${file}: the header links the retired role route ${roleHref(role)}`,
        ).not.toContain(`href="${roleHref(role)}"`);
      }
      expect(header, `${file}: the retired role buttons are back in the header`).not.toContain(
        'data-persona',
      );
    }
  });

  it('keeps role-awareness on the merged hiring page', () => {
    // The binding the retired header role-buttons component carried: a page must
    // still know which role it is. It now lives in `RoleTabs`, mounted by `/hire/`
    // and its EN twin, which names all three roles and marks the active one, so
    // dropping role-awareness from the site still fails here.
    for (const page of ['src/pages/hire/index.astro', 'src/pages/en/hire/index.astro']) {
      expect(src(page), `${page} stopped mounting the tab strip`).toContain('<RoleTabs lang={lang} />');
      expect(src(page), `${page} stopped rendering the panel per role`).toMatch(
        /AUDIENCES\.map\(\(role\) => \(\s*<section[\s\S]*?data-role-panel=\{role\}/,
      );
    }

    const tabs = src('src/components/RoleTabs.astro');
    expect(tabs, 'the tab strip stopped naming every role').toMatch(/AUDIENCES\.map/);
    expect(tabs, 'the tab strip stopped publishing the selection').toContain("'aria-selected'");
    // The role survives a reload and a shared link in two places: `localStorage`
    // (via `writeAudience`) and the hash.
    expect(tabs).toContain('readAudience');
    expect(tabs).toMatch(/history\.replaceState\(null, '', `#\$\{role\}`\)/);
  });

  it('ships one merged hiring page and forwards the six old routes', () => {
    // 2026-11-15: the three persona routes merged into `/hire/` (and its EN twin),
    // where the bodies are tab panels. The old URLs are linked from CVs and old
    // chats, so they cannot 404 — the redirect map has to name each one, and it
    // has to point at the panel's hash rather than at the merged page's top.
    for (const r of ['src/pages/hire/index.astro', 'src/pages/en/hire/index.astro']) {
      expect(existsSync(join(ROOT, r)), `missing route ${r}`).toBe(true);
    }

    const retired = [
      'src/pages/hire/hr/index.astro',
      'src/pages/hire/manager/index.astro',
      'src/pages/hire/colleague/index.astro',
      'src/pages/en/hire/hr/index.astro',
      'src/pages/en/hire/manager/index.astro',
      'src/pages/en/hire/colleague/index.astro',
      'src/components/RoleSwitch.astro',
    ];
    for (const r of retired) {
      expect(existsSync(join(ROOT, r)), `${r} came back`).toBe(false);
    }

    const config = src('astro.config.mjs');
    for (const [from, to] of [
      ['/hr/', '/hire/#hr'],
      ['/manager/', '/hire/#manager'],
      ['/colleague/', '/hire/#colleague'],
      ['/hire/hr/', '/hire/#hr'],
      ['/hire/manager/', '/hire/#manager'],
      ['/hire/colleague/', '/hire/#colleague'],
      ['/en/hire/colleague/', '/en/hire/#colleague'],
    ]) {
      expect(config, `${from} no longer forwards to ${to}`).toContain(`"${from}": "${to}"`);
    }
  });

  it('keeps the default branch on colleague', () => {
    expect(DEFAULT_AUDIENCE).toBe('colleague');
  });

  it('does not leak the retired taxonomy into the shipped source', () => {
    for (const file of [
      'src/lib/analytics.ts',
      'src/lib/projects.ts',
      'src/components/HomeNewTab.astro',
    ]) {
      const s = src(file);
      for (const stale of ['recruiter', 'learner']) {
        expect(s, `${file} still mentions "${stale}"`).not.toContain(`'${stale}'`);
      }
    }
  });
});

// ---------------------------------------------------------------------------
// Homepage CTA — the regressions the "вопрос → ответ" rework left behind, now
// inverted. Each of those shipped as a bug once: a dead href, a primary action
// with no exposure event, a CTA pointing at a placeholder. (The "show all
// projects" link was removed from the hero on 2026-10-10.) The CV and Contact
// The CV came back on 2026-11-01 (site audit, wave 1) and went again the same
// day on the owner's call, so the 2026-10-24 removal guards are back in their
// original shape: the page must not offer a download, and the retired event
// names must stay dead. What changed permanently is the hero itself — it now
// carries a Telegram CTA above the fold, which this file also pins.
// ---------------------------------------------------------------------------
describe('homepage primary CTA (docs/cta-inventory.md)', () => {
  // The live surface. The gate card and the canvas were deleted on 2026-10-29
  // after the audit confirmed nothing imported them, so these guards follow the
  // surface that actually ships — `HomeNewTab` mounted by `/` and `/en/`.
  const gate = () => src('src/components/HomeNewTab.astro');
  const bar = () => src('src/layouts/Base.astro');

  it('offers no CV download, in the hero or in the drawer', () => {
    for (const [name, source] of [
      ['HomeNewTab', gate()],
      ['Base', bar()],
    ] as const) {
      // The PDF still sits in `public/cv/` on disk; nothing links it. A link here
      // is what makes it an offer, so the link is what this asserts against.
      expect(source, `${name} links the CV again`).not.toContain('cv/nikita-boyarkin.pdf');
      expect(source, `${name} emits the retired CV event`).not.toContain('cv_download');
    }
  });

  it('carries the Telegram action in the top bar, not in the body', () => {
    // The replacement for the CV button, and the reason the page still has a
    // primary action at all: a page whose only CTA is a footer link is the
    // finding this whole wave was built to fix. Moved from the hero to the bar
    // on 2026-11-28 (owner's call — «убери из body … Telegram»); the bar's CTA
    // is visible on `/` again, so the page still has one.
    expect(bar()).toContain('data-analytics="telegram_header"');
    expect(gate(), 'the hero Telegram CTA is back in the body').not.toContain(
      'data-analytics="telegram_hero"',
    );
    // The social chips left the bar in the new-tab pass and came back with this
    // one; they are the hero CTA's replacement on the homepage row.
    expect(bar()).toContain('class="nav-chips"');
    // The retired booking button stays retired, and the booking URL still belongs
    // to the contact pages even though the homepage no longer links it.
    expect(gate(), 'the booking button must not be back on the homepage').not.toContain('booking_click');
    expect(gate(), 'the hero must not reference the booking URL').not.toContain('CAL_BOOKING_URL');
    expect(CAL_BOOKING_URL, 'the contact pages still depend on it').toMatch(/^https:\/\/cal\.com\//);
  });

  it('fires no cta_exposure — the board carries no exposed CTA to have a rate for', () => {
    // Kept as a NEGATIVE assertion rather than deleted: a rate whose denominator
    // counts a button that is not on the page is worse than no rate.
    expect(gate()).not.toContain("track('cta_exposure'");
  });
});

// ---------------------------------------------------------------------------
// Header CTA across widths (2026-12-01). The Telegram ask used to be a desktop
// row-only button — `display: none` below 1024px, with the drawer's copy as the
// phone's sole route. Owner's call: the CTA belongs in the header at every
// width, including the phone bar, where it keeps only its glyph.
describe('header Telegram CTA across widths', () => {
  const bar = () => src('src/layouts/Base.astro');

  /** The body of the first `selector { … }` rule in the layout's <style>. */
  const rule = (source: string, selector: string) => {
    const at = source.indexOf(`${selector} {`);
    return at < 0 ? '' : source.slice(at, source.indexOf('}', at));
  };

  it('stays in the bar at every width instead of a display: none cutover', () => {
    const base = rule(bar(), '.nav-bar-cta');
    expect(base, 'the base rule must render the button, not drop it').toContain(
      'display: inline-flex',
    );
    expect(
      base,
      'a display: none base rule takes the ask off every phone again',
    ).not.toContain('display: none');
  });

  it('keeps the label as the accessible name while it is clipped', () => {
    // The glyph beside the label is `aria-hidden`, so `display: none` on the text
    // would leave a nameless button on the phone bar. It is clipped instead, and
    // the 1024px rule restores it in flow.
    expect(bar()).toContain('<span class="nav-bar-cta-label">');
    expect(rule(bar(), '.nav-bar-cta-label')).toContain('position: absolute');
  });
});

// ---------------------------------------------------------------------------
// Sticky action rail (D7) — retired 2026-10-24. The rail carried exactly one
// action, the CV download, so removing the CV removed the rail with it. These
// assertions guard the removal: Base.astro must not grow the rail, its prop, or
// its exposure event back.
// ---------------------------------------------------------------------------
describe('sticky action rail (Base.astro) — retired', () => {
  const base = () => src('src/layouts/Base.astro');

  it('carries no CV download anywhere in the layout', () => {
    const s = base();
    expect(s, 'the retired CV download is back in the layout').not.toContain(
      'data-analytics="cv_download_pdf"',
    );
    expect(s, 'the retired CV file link is back in the layout').not.toContain(
      'CV-Nikita-Boyarkin.pdf',
    );
    // The rail/nav booking button was removed on 2026-10-10; booking_click now
    // fires only from /contact and /en/contact.
    expect(s, 'the rail/nav must not carry the retired booking link').not.toContain(
      'booking_click',
    );
    expect(s).not.toContain('CAL_BOOKING_URL');
  });

  it('keeps the rail, its prop and its breakpoint out of the layout', () => {
    const s = base();
    expect(s, 'the rail markup is back').not.toContain('cta-rail');
    expect(s, 'the rail prop is back').not.toContain('showCtaRail');
    expect(s, 'the rail exposure event is back').not.toContain("track('cta_exposure'");
    expect(s, 'the rail breakpoint is back').not.toContain('min-width: 1860px');
    expect(src('src/pages/index.astro'), 'the homepage still asks for the rail').not.toContain(
      'showCtaRail',
    );
  });
});
