// Achievements section — source contract for `src/content/achievements*` and
// its PDF assets. The Zod schema in `src/content.config.ts` rejects a missing or
// mistyped field; what it cannot reject is a wrong value (a certificate path to
// a file that was never committed, an EN note with no RU twin, or a private
// contest URL with a token in it). Those are the drift classes bound here.
import { describe, it, expect } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

const ROOT = join(__dirname, '..', '..');
const CONTENT = join(ROOT, 'src', 'content');
const PUBLIC = join(ROOT, 'public');
const LANGS = { ru: 'achievements', en: 'achievements-en' } as const;
type Lang = keyof typeof LANGS;

interface Achievement {
  slug: string;
  title: string;
  issuer: string;
  date: string;
  description: string;
  certificate: string;
  previewWidth: number;
  previewHeight: number;
  skills: string[];
  draft: boolean;
}

function load(lang: Lang): Achievement[] {
  const dir = join(CONTENT, LANGS[lang]);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => /\.mdx?$/.test(f))
    .map((file) => {
      const raw = readFileSync(join(dir, file), 'utf8');
      const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
      if (!block) throw new Error(`${LANGS[lang]}/${file}: no frontmatter block`);
      const data = parse(block[1]) as Record<string, unknown>;
      return {
        slug: file.replace(/\.mdx?$/, ''),
        title: String(data.title ?? ''),
        issuer: String(data.issuer ?? ''),
        date: String(data.date ?? ''),
        description: String(data.description ?? ''),
        certificate: String(data.certificate ?? ''),
        previewWidth: Number(data.previewWidth ?? 0),
        previewHeight: Number(data.previewHeight ?? 0),
        skills: Array.isArray(data.skills) ? data.skills.map(String) : [],
        draft: data.draft === true,
      };
    });
}

const published = (lang: Lang) => load(lang).filter((a) => !a.draft);
const hasContent = published('ru').length > 0 && published('en').length > 0;
const suite = (name: string, fn: () => void) =>
  hasContent ? describe(name, fn) : describe.skip(name, fn);

suite('achievements — RU/EN parity', () => {
  it('publishes the same slugs in both locales', () => {
    const slugs = (lang: Lang) => published(lang).map((a) => a.slug).sort();
    expect(slugs('ru')).toEqual(slugs('en'));
  });
});

suite('achievements — the certificate is a committed binary', () => {
  it('points at a real file under public/ with a PDF extension', () => {
    for (const lang of ['ru', 'en'] as Lang[]) {
      for (const a of published(lang)) {
        expect(a.certificate, `${lang}/${a.slug}: empty certificate path`).not.toBe('');
        expect(a.certificate, `${lang}/${a.slug}: not a PDF`).toMatch(/\.pdf$/i);
        expect(a.certificate, `${lang}/${a.slug}: absolute path`).not.toMatch(/^(https?:|\/)/);
        expect(
          existsSync(join(PUBLIC, a.certificate)),
          `${lang}/${a.slug}: ${a.certificate} is missing from public/`,
        ).toBe(true);
      }
    }
  });

  it('ships a preview PNG whose intrinsic size matches frontmatter', () => {
    for (const lang of ['ru', 'en'] as Lang[]) {
      for (const a of published(lang)) {
        const png = a.certificate.replace(/\.pdf$/i, '.png');
        const file = join(PUBLIC, png);
        expect(existsSync(file), `${lang}/${a.slug}: ${png} is missing`).toBe(true);
        const bytes = readFileSync(file);
        expect(bytes.subarray(1, 4).toString(), `${png}: not a PNG`).toBe('PNG');
        expect(bytes.readUInt32BE(16), `${png}: width`).toBe(a.previewWidth);
        expect(bytes.readUInt32BE(20), `${png}: height`).toBe(a.previewHeight);
      }
    }
  });

  it('never publishes a private contest remote or its token', () => {
    for (const lang of ['ru', 'en'] as Lang[]) {
      for (const file of readdirSync(join(CONTENT, LANGS[lang])).filter((f) => /\.mdx?$/.test(f))) {
        const raw = readFileSync(join(CONTENT, LANGS[lang], file), 'utf8');
        expect(raw, `${lang}/${file}`).not.toMatch(/glpat-|contest\.gitlab/i);
      }
    }
  });
});

suite('achievements — the badge row is authored, bounded and meaningful', () => {
  it('carries 1–16 non-empty skill labels and a real issue date', () => {
    for (const lang of ['ru', 'en'] as Lang[]) {
      for (const a of published(lang)) {
        expect(a.skills.length, `${lang}/${a.slug}: no badges`).toBeGreaterThan(0);
        expect(a.skills.length, `${lang}/${a.slug}: too many badges`).toBeLessThanOrEqual(16);
        expect(a.skills.every((s) => s.trim().length > 0), `${lang}/${a.slug}`).toBe(true);
        expect(Number.isNaN(Date.parse(a.date)), `${lang}/${a.slug}: bad date`).toBe(false);
        expect(a.description.length, `${lang}/${a.slug}`).toBeGreaterThanOrEqual(120);
        expect(a.description.length, `${lang}/${a.slug}`).toBeLessThanOrEqual(300);
      }
    }
  });
});
