// The catalogue's track switcher as one Base UI Select island: a single button
// showing the current category and its count, with a popup of the five lenses.
//
// The five server-rendered chips in ProjectTrackFilter stay in the document —
// they are the source of truth for ProjectBoard's controller (filtering,
// #track- URL, analytics, disabled tools) and for the built-HTML gate. This
// island only *drives* them: picking an option dispatches a real click on the
// matching chip. Its label follows the chip carrying aria-checked, so back /
// forward and the empty-state reset stay in sync without a second state model.
//
// Before hydration (and with JS off) the chips are visible and this button is
// hidden by CSS; on mount the wrapper gets `data-track-select-ready` and the two
// swap. HTML is still the deliverable — see the Astro skill's core model.
import { Select } from '@base-ui/react/select';
import { useEffect, useRef, useState } from 'react';

interface TrackOption {
  value: string;
  label: string;
  count: number;
}

interface Props {
  options: TrackOption[];
  /** Accessible name for the select — there is no visible <Select.Label>. */
  label: string;
}

const ALL = 'all';

export default function TrackSelect({ options, label }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState<string>(ALL);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    // The CSS hand-off: chips visible until this lands, button hidden until now.
    // The attribute belongs on the outer wrapper (the island's own root is a
    // child of <astro-island>, so it cannot style its sibling chip row).
    const outer = wrap.closest<HTMLElement>('.project-track-filter-wrap');
    if (outer) outer.dataset.trackSelectReady = '';

    // Scope to this board: /hire/ mounts three boards in one document.
    const board = wrap.closest('[data-project-board]') ?? document;
    const chips = Array.from(
      board.querySelectorAll<HTMLElement>('.project-track-filter [data-track-filter]'),
    );
    const sync = (): void => {
      const checked = chips.find((chip) => chip.getAttribute('aria-checked') === 'true');
      if (checked) setValue(checked.dataset.trackFilter || ALL);
    };
    sync();
    const observer = new MutationObserver(sync);
    for (const chip of chips) {
      observer.observe(chip, { attributes: true, attributeFilter: ['aria-checked'] });
    }
    return () => observer.disconnect();
  }, []);

  const onValueChange = (next: string | null): void => {
    if (!next) return;
    setValue(next);
    const board = wrapRef.current?.closest('[data-project-board]');
    const chip = board?.querySelector<HTMLElement>(
      `.project-track-filter [data-track-filter="${next}"]`,
    );
    // The controller owns everything from here: filter, hash, analytics,
    // fade and the status line. No duplicated state.
    chip?.click();
  };

  return (
    <div className="track-select-wrap" ref={wrapRef}>
      <Select.Root value={value} onValueChange={onValueChange} items={options}>
        <Select.Trigger className="track-select-trigger" aria-label={label}>
          <Select.Value className="track-select-value">
            {(current: string) => {
              const option = options.find((item) => item.value === current) ?? options[0];
              return (
                <>
                  <svg
                    className="icon-tile pill-icon"
                    viewBox="0 0 24 24"
                    width={21}
                    height={21}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
                    <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />
                  </svg>
                  {option.label}
                  <span className="filter-count">{option.count}</span>
                </>
              );
            }}
          </Select.Value>
          <Select.Icon className="track-select-icon">
            <svg
              viewBox="0 0 24 24"
              width={21}
              height={21}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner className="track-select-positioner" sideOffset={6} alignItemWithTrigger={false}>
            <Select.Popup className="track-select-popup">
              <Select.List className="track-select-list">
                {options.map((option) => (
                  <Select.Item key={option.value} value={option.value} className="track-select-item">
                    <Select.ItemIndicator className="track-select-check">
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
                      >
                        <path d="m5 12.5 4.5 4.5L19 7.5" />
                      </svg>
                    </Select.ItemIndicator>
                    <Select.ItemText className="track-select-item-text">
                      {option.label}
                      <span className="filter-count">{option.count}</span>
                    </Select.ItemText>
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
