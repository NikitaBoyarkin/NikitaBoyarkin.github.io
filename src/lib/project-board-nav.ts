// Arrow-key movement across the project board's card grid.
//
// The board is a grid on screen and a flat DOM list, so "down" cannot be
// `index + 1`: that walks sideways on a wide viewport and vertically on a
// narrow one, matching neither. The grid is therefore rebuilt from what the
// browser actually laid out (`offsetTop`), and movement is resolved in that
// geometry — which keeps working when the columns reflow at a breakpoint
// without the script knowing the breakpoint.
//
// What this does NOT do: roving `tabindex`. Tab already reaches every card, and
// demoting the rest to `-1` would break the one path a screen-reader user has.
// The arrows are an addition, not a replacement.
export type GridKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown';

const GRID_KEYS: readonly string[] = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];

/** Move within a row-major grid described as row → card indices.
 *
 *  Pure and geometry-free so it is testable: the caller builds `rows` from the
 *  DOM, this decides where focus lands. Horizontal movement clamps at the row
 *  ends (no wrap: a wrap makes Right feel like it jumped a line); vertical
 *  movement keeps the column, or the last card when the next row is shorter,
 *  which is what every grid on the web does with a ragged final row. */
export function moveInGrid(rows: readonly (readonly number[])[], index: number, key: string): number {
  if (!GRID_KEYS.includes(key)) return index;
  const rowIndex = rows.findIndex((row) => row.includes(index));
  if (rowIndex === -1) return index;
  const row = rows[rowIndex];
  const column = row.indexOf(index);

  switch (key as GridKey) {
    case 'ArrowRight':
      return row[Math.min(column + 1, row.length - 1)];
    case 'ArrowLeft':
      return row[Math.max(column - 1, 0)];
    case 'ArrowDown': {
      const next = rows[rowIndex + 1];
      return next ? next[Math.min(column, next.length - 1)] : index;
    }
    case 'ArrowUp': {
      const prev = rows[rowIndex - 1];
      return prev ? prev[Math.min(column, prev.length - 1)] : index;
    }
  }
}

/** Cards the board is currently showing: a filtered-out card is hidden on
 *  itself or inside a `.is-hidden` group, and moving into one would drop focus
 *  into an invisible element. */
export function visibleCards(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('.project')).filter(
    (card) => !card.closest('[hidden]') && !card.closest('.is-hidden'),
  );
}

/** Group card indices into visual rows by their layout offset. */
export function rowsFromLayout(cards: readonly HTMLElement[]): number[][] {
  const rows: number[][] = [];
  let currentTop: number | null = null;
  cards.forEach((card, index) => {
    if (currentTop === null || Math.abs(card.offsetTop - currentTop) > 1) {
      rows.push([]);
      currentTop = card.offsetTop;
    }
    rows[rows.length - 1].push(index);
  });
  return rows.filter((row) => row.length > 0);
}

/** Bind arrow movement to one board. Scoped to the root, so `/hire/`'s three
 *  boards each move inside themselves. */
export function initBoardNav(root: HTMLElement, doc: Document = document): void {
  if (root.dataset.keyboardNav === '1') return;
  root.dataset.keyboardNav = '1';

  root.addEventListener('keydown', (event) => {
    if (event.defaultPrevented) return;
    if (!GRID_KEYS.includes(event.key)) return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;

    const active = doc.activeElement as HTMLElement | null;
    const card = active?.closest<HTMLElement>('.project');
    if (!card || !root.contains(card)) return;
    // Only the card's "open" link owns the arrows. On the Demo or GitHub link
    // the reader is reaching for that link or scrolling the page, so an arrow
    // must keep scrolling instead of jumping to another card — and because the
    // grid always lands on the next card's open link, that keeps the control
    // the reader is on the same kind of control they land on.
    const viewLink = card.querySelector<HTMLElement>('[data-analytics-project]');
    if (viewLink && active !== viewLink) return;

    const cards = visibleCards(root);
    const index = cards.indexOf(card);
    if (index === -1) return;

    const target = moveInGrid(rowsFromLayout(cards), index, event.key);
    if (target === index) return;

    event.preventDefault();
    // Keep the reader on the same control they were on — the card's "open"
    // button is the only focusable element the grid guarantees, so that is the
    // one to land on. ponytail: always the view button | when: a card gains a
    // second focusable control and readers start arrowing from it.
    const link = cards[target].querySelector<HTMLElement>('[data-analytics-project]') ??
      cards[target].querySelector<HTMLElement>('a');
    (link ?? cards[target]).focus();
  });
}
