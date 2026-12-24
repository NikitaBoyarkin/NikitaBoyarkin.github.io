#!/usr/bin/env node
/**
 * gen-tiny-hub.mjs — renders the answers block of the tiny-projects hub case
 * from src/data/tiny-manifest.json (a copy of tiny-projects/manifest.json).
 *
 * The hub (src/content/projects/tiny.md + projects-en/tiny.md, and
 * projects-fr/tiny.md once its FR markers exist) keeps
 * `<!-- tiny-answers:start -->` / `<!-- tiny-answers:end -->` markers; this
 * script replaces everything between them with the list of answers, so the hub
 * cannot drift from the tiny-projects manifest.
 *
 *   bun run tiny:hub
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const MANIFEST = path.join(ROOT, 'src', 'data', 'tiny-manifest.json');

export const FILES = {
  ru: path.join(ROOT, 'src', 'content', 'projects', 'tiny.md'),
  en: path.join(ROOT, 'src', 'content', 'projects-en', 'tiny.md'),
  fr: path.join(ROOT, 'src', 'content', 'projects-fr', 'tiny.md'),
};
export const START = '<!-- tiny-answers:start -->';
export const END = '<!-- tiny-answers:end -->';

const REPO = 'https://github.com/NikitaBoyarkin/tiny-projects/tree/main';

/** The answers list for one locale, as markdown bullet lines.
 *  FR falls back to EN then RU while the manifest has no `fr` keys. */
export function renderBlock(manifest, lang) {
  return manifest.answers
    .map((a) => {
      const q =
        a.question?.[lang] ?? (lang === 'fr' ? a.question?.en : undefined) ?? a.question?.ru ?? '';
      const ans =
        a.answer?.[lang] ?? (lang === 'fr' ? a.answer?.en : undefined) ?? a.answer?.ru ?? '';
      return `- **${q}** — ${ans} [\`${a.path}\`](${REPO}/${a.path}) · ${a.as_of}`;
    })
    .join('\n');
}

/** Replace the marked block inside a hub markdown file. Throws when markers are gone. */
export function applyBlock(md, block, file = 'tiny.md') {
  const start = md.indexOf(START);
  const end = md.indexOf(END);
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`tiny-answers markers missing or out of order in ${file}`);
  }
  return md.slice(0, start + START.length) + '\n' + block + '\n' + md.slice(end);
}

/** Render hub files from a manifest; returns {file: expectedContent}.
 *  A locale whose hub has no markers (the short FR version today) is skipped
 *  rather than crashing the generator. */
export function renderHub(manifest) {
  const out = {};
  for (const [lang, file] of Object.entries(FILES)) {
    if (!fs.existsSync(file)) continue;
    const md = fs.readFileSync(file, 'utf8');
    if (md.indexOf(START) === -1 || md.indexOf(END) === -1) continue;
    out[file] = applyBlock(md, renderBlock(manifest, lang), file);
  }
  return out;
}

/** Read the manifest copy and rewrite both hub files; returns number of answers. */
export function generate({ write = true } = {}) {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  const rendered = renderHub(manifest);
  if (write) {
    for (const [file, content] of Object.entries(rendered)) {
      fs.writeFileSync(file, content, 'utf8');
    }
  }
  return { answers: manifest.answers.length, rendered };
}

if (import.meta.main) {
  const { answers } = generate();
  console.log(`tiny:hub — wrote ${answers} answers into ${Object.keys(rendered).length} hub file(s)`);
}
