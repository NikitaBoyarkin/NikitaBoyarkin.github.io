// B69 — the static diagram must not borrow the live board's promises.
//
// `ProjectDemo.astro` says every figure is computed from the project's data and
// invites the reader to move the controls. A diagram is a build-time SVG with
// neither. Before B69 the only honest rendering was a plain markdown link, so a
// component that reused the board's caption would have been a claims-vs-reality
// defect. This file pins both halves of the fix: the component's own copy, and
// the 40 case pages that now declare a diagram in frontmatter instead of a bare
// link in the body.
//
// The wiring is deliberately tab-free. A nav tab would flip every diagram case
// into the tabbed dashboard layout for one static image, far outside B69.

import { describe, it, expect } from 'bun:test';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

const COMPONENT = read('src/components/ProjectDiagram.astro');
const SCHEMA = read('src/content.config.ts');
const PATHS = {
  ru: 'src/content/projects',
  en: 'src/content/projects-en',
} as const;
type Locale = keyof typeof PATHS;

const FIELD = /^diagram:\s*"([a-z0-9-]+\/[^"]+\.html)"$/m;
const LABEL = /^diagramLabel:\s*"(.+)"$/m;

function cases(locale: Locale) {
  const dir = join(ROOT, PATHS[locale]);
  return readdirSync(dir)
    .filter((file) => file.endsWith('.md'))
    .map((file) => ({ file, body: readFileSync(join(dir, file), 'utf8') }))
    .filter(({ body }) => FIELD.test(body));
}

describe('honest copy', () => {
  it('never claims the diagram is live, computed or controllable', () => {
    for (const lie of [
      'Live board',
      'Живая панель',
      'every figure is computed',
      'каждое число посчитано',
      'move the controls',
      'контролы можно двигать',
    ]) {
      expect(COMPONENT).not.toContain(lie);
    }
  });

  it('says in both languages what the artifact actually is', () => {
    expect(COMPONENT).toContain('Static diagram');
    expect(COMPONENT).toContain('Статическая диаграмма');
    expect(COMPONENT).toContain('no controls, no live data');
    expect(COMPONENT).toContain('без контролов и живых данных');
  });

  it('keeps the board and the diagram in separate schema fields', () => {
    expect(SCHEMA).toMatch(/diagram: z\s*\.string\(\)/);
    expect(SCHEMA).toContain('diagramLabel: z.string().min(1).optional()');
    expect(SCHEMA).toContain('diagram must be a site-relative path');
  });
});

describe('rendering', () => {
  it('sizes the frame from the document it holds, with an SSR fallback height', () => {
    expect(COMPONENT).toContain("import '../lib/demo-frame-fit'");
    expect(COMPONENT).toMatch(/class="project-demo-frame"[\s\S]*?height="\d+"/);
    expect(COMPONENT).toContain('loading="lazy"');
  });

  it('resolves both the frame and the full-screen link against the site base', () => {
    expect(COMPONENT).toContain('import { withBase }');
    expect(COMPONENT).toContain('href={withBase(href)}');
    expect(COMPONENT).toContain('src={withBase(href)}');
  });

  it.each(['ru', 'en'] as Locale[])(
    '%s case page renders the component without adding a nav tab',
    (locale) => {
      const page = read(
        locale === 'ru'
          ? 'src/pages/projects/[slug].astro'
          : 'src/pages/en/projects/[slug].astro',
      );
      expect(page).toContain('<ProjectDiagram');
      expect(page).toContain('lang="' + locale + '"');
      expect(page).not.toContain("id: 'diagram'");
    },
  );
});

describe('content contract', () => {
  it.each(['ru', 'en'] as Locale[])('%s has 20 diagram cases, all declared', (locale) => {
    const found = cases(locale);
    expect(found.length).toBe(20);
    for (const { file, body } of found) {
      const path = FIELD.exec(body)![1];
      expect(path).toMatch(/^diagrams\/[a-z0-9-]+\.html$/);
      expect(existsSync(join(ROOT, 'public', path))).toBe(true);
      const label = LABEL.exec(body)?.[1];
      expect(label, `${file}: diagramLabel`).toBeTruthy();
      expect(body).not.toContain('(/diagrams/');
    }
  });

  it('RU and EN declare the same set of diagrams', () => {
    const paths = (locale: Locale) =>
      new Set(cases(locale).map(({ body }) => FIELD.exec(body)![1]));
    const ru = paths('ru');
    const en = paths('en');
    expect([...ru].sort()).toEqual([...en].sort());
  });
});
