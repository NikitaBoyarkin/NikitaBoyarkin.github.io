#!/usr/bin/env node
// Import the «Моя библиотека» artifact into the site as one MDX page per book.
//
// The artifact (`https://claude.ai/artifact/RnG66rJPWHw2JJpAr5Vd2q`) is a
// self-contained page: `const BOOKS=[…]` holds 154 books with their covers
// inlined as base64 JPEGs, `const SECS=[…]` holds the seven sections. Neither
// array is reachable through the public JSON API — the frame endpoint returns
// metadata only — so the source is a saved copy of
// `https://<uuid>.frame.claudeusercontent.com/_f/<ver>/index.html`.
//
// What this writes, per book:
//   src/content/library/<slug>.mdx       RU note — frontmatter only. The page
//   src/content/library-en/<slug>.mdx    EN mirror, same slug.   renders the
//   src/content/library-fr/<slug>.mdx    FR mirror, same slug.   edition's cover, author and section;
//                                        prose is added by hand when a book
//                                        earns a note.
//   public/images/library/<slug>.webp    the cover, ~10 KB, lazy-loaded.
//   src/data/library-sections.json       the seven section names, in order.
//
// Why the collection and not a JSON catalogue: the owner asked for a page per
// book, so the book *is* a page. Two consequences follow and both are fine —
// RU/EN parity (a test binds it), and `audit:content` sees the digits in titles
// like «Цель-2»; run `bun run audit:content:snapshot` after an import and read
// the diff.
//
// The catalogue and the methodology shelf share one collection but not one
// meaning: `/library/` renders `status: shelf` entries as the catalogue and the
// rest as the shelf the methodology rests on (`src/lib/library.ts`).
//
// Deterministic: same input → same slugs, same order, same dimensions.
// Usage: node scripts/import-library-catalog.mjs <path-to-artifact.html> [--jpg]
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_RU = join(ROOT, 'src', 'content', 'library');
const CONTENT_EN = join(ROOT, 'src', 'content', 'library-en');
const CONTENT_FR = join(ROOT, 'src', 'content', 'library-fr');
const COVER_DIR = join(ROOT, 'public', 'images', 'library');
const SECTIONS_OUT = join(ROOT, 'src', 'data', 'library-sections.json');

const EXPECTED_SECTIONS = 7;
const EXPECTED_BOOKS = 154;
/** The two hand-authored sources rank first; the catalogue starts after them. */
const FIRST_ORDER = 3;

const srcPath = process.argv[2];
if (!srcPath) {
  console.error('usage: node scripts/import-library-catalog.mjs <artifact.html> [--jpg]');
  process.exit(2);
}
// `--jpg` skips the WebP encode (a machine without cwebp); the frontmatter
// records the extension it actually wrote, so the page never points at a
// missing file.
const wantWebp = !process.argv.includes('--jpg');

/** Cyrillic → Latin, the same table `sync-talks-data.mjs` uses for talk slugs;
 *  one transliteration in the repo beats two that disagree on «щ». */
const TRANSLIT = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
  и: 'i', й: 'j', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'shh',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'ju', я: 'ja',
};

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/№/g, ' n ')
    .split('')
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join('')
    // Apostrophes and quotes vanish rather than become a separator, so
    // "The Innovator's Dilemma" slugs as `innovators-dilemma`, not `innovator-s`.
    .replace(/['’`"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/g, '');
}

/** One character, because the tile prints it at 56px: the first letter of the
 *  title, or the digit when the title opens with one («7 навыков…»). */
function monogram(title) {
  const first = [...title.trim()][0] ?? '·';
  return first.toLocaleUpperCase('ru-RU');
}

/** JPEG SOF parsing, because the artifact ships no dimensions and an `<img>`
 *  without width/height shifts the grid as covers arrive (CLS). */
function jpegSize(buf) {
  let p = 2;
  while (p < buf.length - 9) {
    if (buf[p] !== 0xff) {
      p += 1;
      continue;
    }
    const marker = buf[p + 1];
    if (
      marker === 0xc0 || marker === 0xc1 || marker === 0xc2 || marker === 0xc3 ||
      marker === 0xc5 || marker === 0xc6 || marker === 0xc7 || marker === 0xc9 ||
      marker === 0xca || marker === 0xcb || marker === 0xcd || marker === 0xce ||
      marker === 0xcf
    ) {
      return { h: (buf[p + 5] << 8) | buf[p + 6], w: (buf[p + 7] << 8) | buf[p + 8] };
    }
    p += 2 + ((buf[p + 2] << 8) | buf[p + 3]);
  }
  throw new Error('no JPEG SOF marker');
}

/** The artifact embeds `const BOOKS=[{…}]` as a literal. Bracket matching, not a
 *  regex: the array holds 2.3 MB of base64 with `[` nowhere, but a greedy regex
 *  would still have to backtrack across all of it. */
function arrayLiteral(html, name) {
  const at = html.indexOf(`const ${name}=`);
  if (at === -1) throw new Error(`artifact: no \`const ${name}=\` — is this the right file?`);
  const open = html.indexOf('[', at);
  let depth = 0;
  for (let i = open; i < html.length; i += 1) {
    if (html[i] === '[') depth += 1;
    else if (html[i] === ']') {
      depth -= 1;
      if (depth === 0) return JSON.parse(html.slice(open, i + 1));
    }
  }
  throw new Error(`artifact: unterminated ${name} array`);
}

const html = readFileSync(resolve(srcPath), 'utf8');
const books = arrayLiteral(html, 'BOOKS');
const secs = arrayLiteral(html, 'SECS');

if (books.length !== EXPECTED_BOOKS) {
  throw new Error(`artifact: expected ${EXPECTED_BOOKS} books, got ${books.length}`);
}
if (secs.length !== EXPECTED_SECTIONS) {
  throw new Error(`artifact: expected ${EXPECTED_SECTIONS} sections, got ${secs.length}`);
}

const sectionIds = new Set(secs.map((s) => s.id));
for (const book of books) {
  if (!book.t?.trim() || !book.a?.trim()) {
    throw new Error(`artifact: book without title or author: ${JSON.stringify(book).slice(0, 80)}`);
  }
  if (!sectionIds.has(book.s)) throw new Error(`artifact: unknown section ${book.s} for ${book.t}`);
  if (!book.img?.startsWith('data:image/')) throw new Error(`artifact: ${book.t} has no cover`);
}

mkdirSync(COVER_DIR, { recursive: true });
for (const dir of [CONTENT_RU, CONTENT_EN, CONTENT_FR]) mkdirSync(dir, { recursive: true });

/** JSON.stringify emits a double-quoted scalar with escapes, which is valid
 *  YAML — so a title carrying `:` or `"` cannot break the frontmatter. */
const q = (value) => JSON.stringify(value);

const takesSlug = new Map();
const entries = books.map((book, index) => {
  const base = slugify(book.t) || 'book';
  const seen = takesSlug.get(base) ?? 0;
  takesSlug.set(base, seen + 1);
  const slug = seen === 0 ? base : `${base}-${seen + 1}`;

  const raw = Buffer.from(book.img.slice(book.img.indexOf(',') + 1), 'base64');
  const { w, h } = jpegSize(raw);

  let ext = 'jpg';
  const jpgPath = join(COVER_DIR, `${slug}.jpg`);
  writeFileSync(jpgPath, raw);
  if (wantWebp) {
    const webpPath = join(COVER_DIR, `${slug}.webp`);
    const run = spawnSync(
      'cwebp',
      ['-quiet', '-q', '82', '-m', '6', '-metadata', 'none', jpgPath, '-o', webpPath],
      { encoding: 'utf8' },
    );
    if (run.status === 0) {
      rmSync(jpgPath);
      ext = 'webp';
    } else {
      // Keep the JPEG rather than fail the import: the frontmatter below names
      // the extension that actually landed on disk.
      console.warn(`cwebp failed for ${slug}, keeping JPEG`);
    }
  }

  const frontmatter = [
    '---',
    `title: ${q(book.t.trim())}`,
    `author: ${q(book.a.trim())}`,
    `mono: ${q(monogram(book.t))}`,
    'kind: "book"',
    // `shelf`, not `done`: listed and owned, and nothing is claimed about
    // whether it has been read. See `src/lib/source.ts`.
    'status: "shelf"',
    `order: ${FIRST_ORDER + index}`,
    `section: ${q(book.s)}`,
    `cover: ${q(`images/library/${slug}.${ext}`)}`,
    `coverW: ${w}`,
    `coverH: ${h}`,
    '---',
    '',
    '',
  ].join('\n');

  // Re-importing must not erase the blurb: the frontmatter is regenerated from
  // the artifact, the prose below it is authored by hand and is kept verbatim.
  const keepBody = (path) => {
    if (!existsSync(path)) return '';
    const existing = readFileSync(path, 'utf8');
    const block = /^---\r?\n[\s\S]*?\r?\n---\r?\n([\s\S]*)$/.exec(existing);
    const body = block?.[1].trim();
    return body ? `\n${body}` : '';
  };
  const ruPath = join(CONTENT_RU, `${slug}.mdx`);
  const enPath = join(CONTENT_EN, `${slug}.mdx`);
  const frPath = join(CONTENT_FR, `${slug}.mdx`);
  const ruBody = keepBody(ruPath);
  const enBody = keepBody(enPath);
  const frBody = keepBody(frPath);

  writeFileSync(ruPath, `${frontmatter}${ruBody}`, 'utf8');
  // The EN and FR mirrors carry the same frontmatter: these are the editions
  // on the shelf, so a title does not change with the reader's language (Q12=A).
  // Only the page chrome and the blurb do.
  writeFileSync(enPath, `${frontmatter}${enBody}`, 'utf8');
  writeFileSync(frPath, `${frontmatter}${frBody}`, 'utf8');

  return { slug, section: book.s, title: book.t.trim(), author: book.a.trim() };
});

const payload = {
  // Provenance, printed by nobody: the page's own copy never claims these came
  // from a scan. Regenerate with `node scripts/import-library-catalog.mjs <artifact.html>`.
  source:
    'https://claude.ai/artifact/RnG66rJPWHw2JJpAr5Vd2q — «Моя библиотека», 154 книги; разделы импортированы скриптом scripts/import-library-catalog.mjs',
  sections: secs.map((s) => ({ id: s.id, title: s.name })),
};
writeFileSync(SECTIONS_OUT, `${JSON.stringify(payload, null, 2)}\n`);

// A re-run after a rename in the artifact leaves the old page behind, and two
// pages then claim the same book. A generated page is identifiable by its
// `section:` field (the hand-authored sources have none), so the check lists
// what is stale instead of guessing.
const generated = new Set(entries.map((e) => e.slug));
const stale = [];
for (const dir of [CONTENT_RU, CONTENT_EN, CONTENT_FR]) {
  for (const file of readdirSync(dir).filter((f) => /\.mdx?$/.test(f))) {
    const slug = file.replace(/\.mdx?$/, '');
    const head = readFileSync(join(dir, file), 'utf8').slice(0, 600);
    if (/^section:/m.test(head) && !generated.has(slug)) stale.push(file);
  }
}
if (stale.length) {
  console.warn(
    `note: ${stale.length} generated page(s) are no longer in the artifact and were kept: ` +
      `${[...new Set(stale)].join(', ')}. Delete them by hand if the rename was intended.`,
  );
}

console.log(
  `library catalogue: ${entries.length} books → ${entries.length * 3} MDX pages, ` +
    `${generated.size} covers, ${payload.sections.length} sections`,
);
