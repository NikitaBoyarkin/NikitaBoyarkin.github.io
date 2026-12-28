// The site's keyboard shortcuts, and the one dialog that lists them.
//
// Only shortcuts that already exist are listed — a help sheet that advertises
// a key nobody bound is worse than no help sheet, because the reader concludes
// the site is broken rather than that the row is aspirational. Every entry here
// is bound somewhere real:
//   `?`      — this module
//   `/`      — SearchBox (also ⌘K / Ctrl+K, which the same field answers)
//   `Esc`    — SearchBox panel, glossary and writing filters
//   arrows   — ProjectBoard's grid (`project-board-nav.ts`), and the writing
//              list's ↑↓ between cards
//   ⌥⌘S      — side rail: collapse / expand the left column (drawer on phones)
//   ⌥⌘T      — opened-pages rail: show / hide the right tab strip
//   ⌥⌘←/→, ⌃⇥, ⌥⌘W — SiteTabs: prev/next tab, Zed tab switcher, close every
//              tab but the current page (production chrome since the shell
//              port from Interview Prep)
//
// `g h` / `g p` / `g w` sequences were considered and left out: the header rail
// and the search field already reach every section in one action, so a second
// hidden path would only add a shortcut nobody discovers.
import type { Locale } from './i18n';

export interface ShortcutRow {
  /** The key or key group, rendered in a `<kbd>`. */
  keys: string;
  label: string;
}

const ROWS: Record<Locale, ShortcutRow[]> = {
  ru: [
    { keys: '?', label: 'Этот список' },
    { keys: '/', label: 'Поиск по сайту' },
    { keys: '← → ↑ ↓', label: 'Перемещение по карточкам проектов' },
    { keys: 'Enter', label: 'Открыть карточку в фокусе' },
    { keys: 'Esc', label: 'Закрыть панель или сбросить фильтр' },
    { keys: '⌥⌘S', label: 'Свернуть / развернуть боковое меню' },
    { keys: '⌥⌘T', label: 'Показать / скрыть панель вкладок' },
    { keys: '⌥⌘← / ⌥⌘→', label: 'Предыдущая / следующая вкладка' },
    { keys: '⌃⇥', label: 'Переключатель вкладок (удерживайте ⌃)' },
    { keys: '⌥⌘W', label: 'Закрыть остальные вкладки' },
  ],
  en: [
    { keys: '?', label: 'This list' },
    { keys: '/', label: 'Search the site' },
    { keys: '← → ↑ ↓', label: 'Move across project cards' },
    { keys: 'Enter', label: 'Open the focused card' },
    { keys: 'Esc', label: 'Close a panel or clear a filter' },
    { keys: '⌥⌘S', label: 'Collapse / expand the side menu' },
    { keys: '⌥⌘T', label: 'Show / hide the opened-pages rail' },
    { keys: '⌥⌘← / ⌥⌘→', label: 'Previous / next tab' },
    { keys: '⌃⇥', label: 'Tab switcher (hold ⌃)' },
    { keys: '⌥⌘W', label: 'Close every tab but this one' },
  ],
  fr: [
    { keys: '?', label: 'Cette liste' },
    { keys: '/', label: 'Rechercher sur le site' },
    { keys: '← → ↑ ↓', label: 'Se déplacer entre les cartes de projets' },
    { keys: 'Enter', label: 'Ouvrir la carte sélectionnée' },
    { keys: 'Esc', label: 'Fermer un panneau ou réinitialiser un filtre' },
    { keys: '⌥⌘S', label: 'Réduire / développer le menu latéral' },
    { keys: '⌥⌘T', label: 'Afficher / masquer les onglets ouverts' },
    { keys: '⌥⌘← / ⌥⌘→', label: 'Onglet précédent / suivant' },
    { keys: '⌃⇥', label: 'Sélecteur d’onglets (maintenir ⌃)' },
    { keys: '⌥⌘W', label: 'Fermer tous les onglets sauf celui-ci' },
  ],
};

/** The rows the dialog renders. Pure, so the test can hold the localised copy
 *  without a DOM. Every row is production chrome since the shell port; the
 *  `dev` argument stays for callers and tests that only vary the label. */
export function shortcutRows(lang: Locale, _dev = false): ShortcutRow[] {
  return [...ROWS[lang]];
}

/** A keystroke typed into a field belongs to the field, not to the page. */
function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el || typeof el.tagName !== 'string') return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
}

/** Bind `?` to the help dialog. Idempotent: Base renders the component once per
 *  page, but a second call must not stack listeners on a re-import.
 *
 *  A native `<dialog>` carries the focus trap, the Esc key and the backdrop, so
 *  none of that is re-implemented here. */
export function initShortcuts(doc: Document = document): void {
  const dialog = doc.getElementById('shortcut-help') as HTMLDialogElement | null;
  if (!dialog || dialog.dataset.bound === '1') return;
  dialog.dataset.bound = '1';

  doc.addEventListener('keydown', (event) => {
    if (event.defaultPrevented) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (isTyping(event.target)) return;
    // `?` is Shift+/ on most layouts; comparing the produced character covers
    // that, and the numpad, without naming a key code.
    if (event.key !== '?') return;
    if (dialog.open) return;
    // Never stack this sheet on top of another open modal (the talk card is its
    // own <dialog>): two modals announce in sequence with no relationship.
    if (doc.querySelector('dialog[open]')) return;
    event.preventDefault();
    dialog.showModal();
  });

  // A backdrop click targets the dialog itself — and so does a click on the
  // dialog's own padding, so `target === dialog` alone would close the sheet
  // from the inside. Only a point outside the dialog's box is a backdrop click;
  // `detail === 0` is a scripted or keyboard click, never a tap outside. Same
  // rule as `TalkCard.astro`.
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog || event.detail === 0) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    ) {
      dialog.close();
    }
  });
  dialog.querySelector('[data-shortcut-close]')?.addEventListener('click', () => dialog.close());

  // The header's visible `?` trigger. Without it the sheet is reachable only by
  // guessing a key, which rules out touch, switch and screen-reader users. No
  // separate "already bound" guard: the `dataset.bound` return above runs first.
  doc.querySelectorAll('[data-shortcut-open]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      if (!dialog.open && !doc.querySelector('dialog[open]')) dialog.showModal();
    });
  });
}
