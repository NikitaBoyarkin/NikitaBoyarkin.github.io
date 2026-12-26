import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// `/demos/` hub — the boards render as compact pill buttons, not bento cards.
//
// The defect this binds: /demos/ used to render each board as a 320px card
// carrying a description, an "Open board" action and a case link. The index is
// faster as a row of buttons: title only, description as tooltip, board opens
// in a new tab. The shared DemoTabs component owns all three locales, so one
// component change moves RU, EN and FR together.
//
// What fails when the claim stops being true:
//   - DemoTabs imports or renders DemoCard again (the card grid returns);
//   - DemoButton loses the new-tab safety attributes or the hidden new-tab note;
//   - the button CSS drops the shared 44px pill recipe or its ellipsis;
//   - the container stops wrapping content-sized buttons.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

const TABS = read('src/components/DemoTabs.astro');
const BUTTON = read('src/components/DemoButton.astro');
const CSS = read('src/styles/global.css');

describe('/demos/ hub — boards as pill buttons', () => {
  it('renders each board through DemoButton, not the old card grid', () => {
    expect(TABS).toContain("import DemoButton from './DemoButton.astro'");
    expect(TABS).toContain('<DemoButton');
    expect(TABS).not.toContain('DemoCard');
    expect(TABS).not.toContain('demo-card');
    expect(TABS).not.toContain('class="project-grid"');

    expect(BUTTON).toContain('class="demo-button reveal"');
    expect(BUTTON).toContain('target="_blank"');
    expect(BUTTON).toContain('rel="noopener noreferrer"');
    expect(BUTTON).toContain('title={description || undefined}');
    expect(BUTTON).toContain('visually-hidden');
    expect(BUTTON).not.toContain('<article');
    expect(BUTTON).not.toContain('demo-card');
  });

  it('styles demo buttons with the compact pill recipe and a wrapping row', () => {
    expect(CSS).toMatch(/\.demo-button \{/);
    expect(CSS).toMatch(/\.demo-button \{[\s\S]*?block-size: 2\.75rem;/);
    expect(CSS).toMatch(/\.demo-button \{[\s\S]*?border-radius: var\(--radius-full\);/);
    expect(CSS).toMatch(/\.demo-button-title \{[\s\S]*?text-overflow: ellipsis;/);
    expect(TABS).toMatch(/\.demo-buttons \{[\s\S]*?display: flex;[\s\S]*?flex-wrap: wrap;/);
  });
});
