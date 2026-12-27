// Explorer facet selects: every facet in the left rail (язык, тип, раздел,
// тема, тег, инструмент, год) as a Base UI Select button instead of a stack of
// tag rows.
//
// The server facet rows in ExplorerFacets stay in the document — they are the
// source of truth for the explorer island (filtering, URL state, counts,
// analytics) and the no-JS / built-HTML shell. This island only presents them
// as buttons: on mount it marks `.xp-panel` with `data-xp-selects-ready`, CSS
// swaps the tag stack for these triggers, and every pick is bridged to a real
// `.click()` on the matching hidden facet row.
//
// State is mirrored from the rows' `aria-pressed` through a MutationObserver,
// so back/forward, a shared `?lang=`/`?kind=` URL and the reset button keep the
// trigger label in step without a second state model.
import { Select } from '@base-ui/react/select';
import { useEffect, useRef, useState } from 'react';
import type { FacetKey } from '../lib/explorer';
import { ICON } from '../lib/icons';

export interface ExplorerSelectOption {
  value: string;
  label: string;
  count: number;
}

export interface ExplorerSelectGroup {
  key: FacetKey;
  label: string;
  allLabel: string;
  options: ExplorerSelectOption[];
}

interface Props {
  groups: ExplorerSelectGroup[];
  /** Whole-index record count — the honest count for the «all» choice. */
  total: number;
  /** Disclosure label for the secondary facets. */
  moreLabel: string;
}

type FacetCountMap = Record<string, { total: number; values: Record<string, number> }>;

const PRIMARY_KEYS = ['locale', 'kind', 'topic'];

interface Snapshot {
  value: string;
  label: string;
  count: number;
}

const ALL = 'all';
const MULTI = '__multi__';

const activeValues = (chips: HTMLButtonElement[]): string[] =>
  chips
    .filter((chip) => chip.getAttribute('aria-pressed') === 'true')
    .map((chip) => chip.dataset.xpValue || '')
    .filter(Boolean);

/**
 * Translate the hidden facet rows into what the trigger must show.
 *
 * - locale is a page scope, never empty: one active row → that language;
 *   both/neither active → the «all languages» choice.
 * - every other facet is an optional filter: none active → its «all» choice;
 *   one active → that value; several active (a shared `?tag=a,b` link) → their
 *   joined labels.
 */
function snapshotFor(group: ExplorerSelectGroup, active: string[], total: number): Snapshot {
  const picked = group.options.filter((option) => active.includes(option.value));

  if (group.key === 'locale') {
    if (picked.length === 1) {
      return { value: picked[0].value, label: picked[0].label, count: picked[0].count };
    }
    return { value: ALL, label: group.allLabel, count: total };
  }

  if (picked.length === 0) return { value: ALL, label: group.allLabel, count: total };
  if (picked.length === 1) {
    return { value: picked[0].value, label: picked[0].label, count: picked[0].count };
  }
  return {
    value: MULTI,
    label: picked.map((option) => option.label).join(', '),
    count: picked.reduce((sum, option) => sum + option.count, 0),
  };
}

function FacetSelect({
  group,
  total,
  counts,
}: {
  group: ExplorerSelectGroup;
  total: number;
  counts?: { total: number; values: Record<string, number> };
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const liveTotal = counts?.total ?? total;
  const liveGroup: ExplorerSelectGroup = {
    ...group,
    options: group.options.map((option) => ({
      ...option,
      count: counts ? (counts.values[option.value] ?? 0) : option.count,
    })),
  };
  const items: ExplorerSelectOption[] = [
    { value: ALL, label: group.allLabel, count: liveTotal },
    ...liveGroup.options,
  ];
  const [snap, setSnap] = useState<Snapshot>(() => snapshotFor(group, [], total));

  useEffect(() => {
    const root = rootRef.current;
    const panel = root?.closest<HTMLElement>('.xp-panel');
    if (!panel) return;
    const chips = Array.from(
      panel.querySelectorAll<HTMLButtonElement>(`[data-xp-facet="${group.key}"]`),
    );
    const currentGroup: ExplorerSelectGroup = {
      ...group,
      options: group.options.map((option) => ({
        ...option,
        count: counts ? (counts.values[option.value] ?? 0) : option.count,
      })),
    };
    const currentTotal = counts?.total ?? total;
    const sync = (): void => setSnap(snapshotFor(currentGroup, activeValues(chips), currentTotal));
    sync();
    const observer = new MutationObserver(sync);
    for (const chip of chips) {
      observer.observe(chip, { attributes: true, attributeFilter: ['aria-pressed'] });
    }
    return () => observer.disconnect();
  }, [group, total, counts]);

  const choose = (next: string | null): void => {
    if (!next) return;
    const panel = rootRef.current?.closest<HTMLElement>('.xp-panel');
    if (!panel) return;
    const chips = Array.from(
      panel.querySelectorAll<HTMLButtonElement>(`[data-xp-facet="${group.key}"]`),
    );
    const active = activeValues(chips);
    const click = (value: string): void => {
      chips.find((chip) => chip.dataset.xpValue === value)?.click();
    };

    // The hidden rows are single-value per language/type in this control:
    // picking a type turns the others off, «all types» turns every one off,
    // and «all languages» turns both on. Reflect the target immediately; the
    // observer then reconciles with the real DOM after the clicks land.
    setSnap(
      snapshotFor(
        group,
        next === ALL
          ? group.key === 'locale'
            ? group.options.map((option) => option.value)
            : []
          : [next],
        total,
      ),
    );

    if (next === ALL) {
      if (group.key === 'locale') {
        for (const option of group.options) {
          if (!active.includes(option.value)) click(option.value);
        }
      } else {
        for (const value of active) click(value);
      }
      return;
    }

    // Locale has a non-empty invariant (turning the last one off lands on the
    // twin), so add the target before removing the others.
    if (!active.includes(next)) click(next);
    for (const value of active) {
      if (value !== next) click(value);
    }
  };

  return (
    <div className="xp-select" ref={rootRef}>
      <span className="xp-select-label">{group.label}</span>
      <Select.Root value={snap.value} onValueChange={choose} items={items}>
        <Select.Trigger className="xp-select-trigger" aria-label={group.label}>
          <Select.Value className="xp-select-value">
            {() => (
              <>
                <span className="xp-select-value-text">{snap.label}</span>
                <span className="xp-select-count">{snap.count}</span>
              </>
            )}
          </Select.Value>
          <Select.Icon className="xp-select-icon">
            <svg
              viewBox="0 0 24 24"
              width={18}
              height={18}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
              dangerouslySetInnerHTML={{ __html: ICON['chevron-down'] }}
            />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner
            className="xp-select-positioner"
            sideOffset={6}
            alignItemWithTrigger={false}
          >
            <Select.Popup className="xp-select-popup">
              <Select.List className="xp-select-list">
                {items.map((option) => (
                  <Select.Item key={option.value} value={option.value} className="xp-select-item">
                    <Select.ItemIndicator className="xp-select-check">
                      <svg
                        viewBox="0 0 24 24"
                        width={16}
                        height={16}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        focusable="false"
                        dangerouslySetInnerHTML={{ __html: ICON.check }}
                      />
                    </Select.ItemIndicator>
                    <Select.ItemText className="xp-select-item-label">
                      {option.label}
                    </Select.ItemText>
                    <span className="xp-select-item-count">{option.count}</span>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}

export default function ExplorerSelects({ groups, total, moreLabel }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [counts, setCounts] = useState<FacetCountMap>({});

  useEffect(() => {
    // The hand-off attribute belongs on the panel, not on the island's own
    // root: the CSS hides the panel's tag rows only once this figure.
    const panel = wrapRef.current?.closest<HTMLElement>('.xp-panel');
    if (panel) panel.dataset.xpSelectsReady = '';
    const scope = wrapRef.current?.closest<HTMLElement>('#xp-root') ?? panel;
    if (!scope) return;
    const onCounts = (event: Event): void => {
      setCounts((event as CustomEvent<FacetCountMap>).detail);
    };
    scope.addEventListener('xp-facet-counts', onCounts);
    return () => scope.removeEventListener('xp-facet-counts', onCounts);
  }, []);

  const primary = groups.filter((group) => PRIMARY_KEYS.includes(group.key));
  const secondary = groups.filter((group) => !PRIMARY_KEYS.includes(group.key));

  return (
    <div className="xp-selects" ref={wrapRef}>
      {primary.map((group) => (
        <FacetSelect
          key={group.key}
          group={group}
          total={counts[group.key]?.total ?? total}
          counts={counts[group.key]}
        />
      ))}
      {secondary.length > 0 && (
        <details className="xp-more">
          <summary className="xp-more-summary">
            {moreLabel} <span className="xp-more-count">{secondary.length}</span>
          </summary>
          <div className="xp-selects-more">
            {secondary.map((group) => (
              <FacetSelect
                key={group.key}
                group={group}
                total={counts[group.key]?.total ?? total}
                counts={counts[group.key]}
              />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
