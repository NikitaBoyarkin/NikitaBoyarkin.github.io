// Sphere + tool filters as one Base UI Menu button on the project boards.
//
// The two chip rows stay server-rendered — they are the source of truth for
// ProjectBoard's controller (?sphere= / ?tool=, empty state, disabled tool
// combinations) and for the built-HTML contract. This island only drives them:
// picking a radio item clicks the matching hidden chip. Its own state is a
// mirror, synced from the chips' aria-checked / aria-pressed / aria-disabled so
// back/forward and the empty-state reset need no second model.
//
// A Menu (not Select) is the right primitive here: the two facets are
// independent single-choice groups, and a Select holds only one value.
import { Menu } from '@base-ui/react/menu';
import { useEffect, useRef, useState } from 'react';

interface Option {
  value: string;
  label: string;
  count?: number;
}

interface Props {
  spheres: Option[];
  tools: Option[];
  sphereGroupLabel: string;
  toolGroupLabel: string;
  buttonLabel: string;
}

const ALL = 'all';

export default function FacetsMenu({
  spheres,
  tools,
  sphereGroupLabel,
  toolGroupLabel,
  buttonLabel,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [sphere, setSphere] = useState(ALL);
  const [tool, setTool] = useState(ALL);
  const [disabledTools, setDisabledTools] = useState<string[]>([]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    // The CSS hand-off: chips visible until this lands, button hidden until now.
    const bar = wrap.closest<HTMLElement>('.project-filter-row');
    if (bar) bar.dataset.facetsMenuReady = '';

    // Scope to this board: /hire/ mounts three boards in one document.
    const board = wrap.closest('[data-project-board]') ?? document;
    const sphereChips = Array.from(
      board.querySelectorAll<HTMLElement>('.project-sphere-filter [data-sphere-filter]'),
    );
    const toolChips = Array.from(
      board.querySelectorAll<HTMLElement>('.project-filter [data-tool-filter]'),
    );
    const sync = (): void => {
      const activeSphere = sphereChips.find((b) => b.getAttribute('aria-checked') === 'true');
      if (activeSphere) setSphere(activeSphere.dataset.sphereFilter || ALL);
      const activeTool = toolChips.find((b) => b.getAttribute('aria-pressed') === 'true');
      if (activeTool) setTool(activeTool.dataset.toolFilter || ALL);
      setDisabledTools(
        toolChips
          .filter((b) => b.getAttribute('aria-disabled') === 'true')
          .map((b) => b.dataset.toolFilter || '')
          .filter(Boolean),
      );
    };
    sync();
    const observer = new MutationObserver(sync);
    for (const chip of [...sphereChips, ...toolChips]) {
      observer.observe(chip, {
        attributes: true,
        attributeFilter: ['aria-checked', 'aria-pressed', 'aria-disabled'],
      });
    }
    return () => observer.disconnect();
  }, []);

  /** One real click on the server chip — the controller owns every consequence. */
  const choose = (attr: 'data-sphere-filter' | 'data-tool-filter', next: string): void => {
    const board = wrapRef.current?.closest('[data-project-board]');
    board?.querySelector<HTMLElement>(`[${attr}="${next}"]`)?.click();
  };

  const sphereLabel = spheres.find((item) => item.value === sphere)?.label ?? spheres[0]?.label;
  const toolLabel = tools.find((item) => item.value === tool)?.label ?? tools[0]?.label;

  return (
    <div className="facets-wrap" ref={wrapRef}>
      <Menu.Root modal={false}>
        <Menu.Trigger className="facets-trigger" aria-label={buttonLabel}>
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
          <span className="facets-summary">
            <span className="facets-summary-sphere">{sphereLabel}</span>
            <span className="facets-summary-dot" aria-hidden="true">·</span>
            <span className="facets-summary-tool">{toolLabel}</span>
          </span>
          <svg
            className="facets-caret"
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
        </Menu.Trigger>

        <Menu.Portal>
          <Menu.Positioner className="facets-positioner" sideOffset={6} align="start">
            <Menu.Popup className="facets-popup">
              <Menu.RadioGroup value={sphere} onValueChange={(next) => choose('data-sphere-filter', next)}>
                <Menu.GroupLabel className="facets-group-label">{sphereGroupLabel}</Menu.GroupLabel>
                {spheres.map((item) => (
                  <Menu.RadioItem key={item.value} value={item.value} className="facets-item">
                    <Menu.RadioItemIndicator className="facets-check">
                      <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="m5 12.5 4.5 4.5L19 7.5" />
                      </svg>
                    </Menu.RadioItemIndicator>
                    <span className="facets-item-label">{item.label}</span>
                    {item.count !== undefined && <span className="filter-count">{item.count}</span>}
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>

              <Menu.Separator className="facets-separator" />

              <Menu.RadioGroup value={tool} onValueChange={(next) => choose('data-tool-filter', next)}>
                <Menu.GroupLabel className="facets-group-label">{toolGroupLabel}</Menu.GroupLabel>
                {tools.map((item) => (
                  <Menu.RadioItem
                    key={item.value}
                    value={item.value}
                    className="facets-item"
                    disabled={disabledTools.includes(item.value)}
                  >
                    <Menu.RadioItemIndicator className="facets-check">
                      <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="m5 12.5 4.5 4.5L19 7.5" />
                      </svg>
                    </Menu.RadioItemIndicator>
                    <span className="facets-item-label">{item.label}</span>
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </div>
  );
}
