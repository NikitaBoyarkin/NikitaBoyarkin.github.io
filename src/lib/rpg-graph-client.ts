/**
 * Drag-to-orbit for the homepage section graph — the only JavaScript the 3D
 * state needs. Loaded on the first «Граф» (see the loader in
 * `HomeRpgMap.astro`), so it never sits in the initial chunk graph.
 *
 * The server already drew this exact view (`project()` at `CAMERA`), so the
 * module only recomputes positions while the pointer moves: nodes keep their
 * `<a>` semantics, edges keep their `<line>` elements, and a page without this
 * module is the static graph, not a broken one.
 *
 * Rotation is decoration: no content is reachable only by rotating. That is why
 * there is no keyboard orbit — the arrow keys must keep scrolling the page.
 */

import {
  CAMERA,
  placeLabels,
  project,
  sceneX,
  sceneY,
  type Camera,
  type GraphNodeView,
} from './rpg-graph';

interface Payload {
  nodes: { key: string; x: number; y: number; z: number }[];
  edges: { from: string; to: string }[];
}

/** A press must move this far before it becomes a drag, so a click on a node
 *  still navigates. */
const DRAG_THRESHOLD = 5;
const YAW_PER_PX = 0.007;
const PITCH_PER_PX = 0.006;
const PITCH_RANGE = { min: -0.55, max: 0.9 } as const;

export function initSectionGraph(root: HTMLElement): void {
  if (root.dataset.rpgGraphLive === '1') return;
  const data = root.querySelector<HTMLScriptElement>('script[data-rpg-graph]');
  const scene = root.querySelector<HTMLElement>('.rpg-scene');
  if (!data || !scene) return;

  let payload: Payload;
  try {
    payload = JSON.parse(data.textContent ?? '') as Payload;
  } catch {
    return; // a malformed payload leaves the server-rendered view untouched
  }
  root.dataset.rpgGraphLive = '1';

  const slots = new Map<string, HTMLElement>();
  for (const el of root.querySelectorAll<HTMLElement>('.rpg-loc[data-key]')) {
    if (el.dataset.key) slots.set(el.dataset.key, el);
  }
  const lines = [...root.querySelectorAll<SVGLineElement>('.rpg-edge')];

  // Label text never changes, so it is read once: `placeLabels()` needs it to
  // reserve a box, and it must be the same string the build used.
  const texts = new Map<string, string>();
  for (const [key, el] of slots) {
    const label = el.querySelector('.rpg-name-graph')?.textContent;
    if (label) texts.set(key, label);
  }

  // Hover or focus lights a node's own edges and steps every other node back.
  // The 3D state exists to show how one section is wired; a lit line among
  // twelve equal ones does not read. The attributes are matched by the
  // component's stylesheet, so this module owns no styling of its own.
  const focusNode = (key: string | null): void => {
    for (const line of lines) {
      const owns =
        key !== null && (line.dataset.from === key || line.dataset.to === key);
      if (owns) line.dataset.lit = '1';
      else delete line.dataset.lit;
      if (key !== null && !owns) line.dataset.dim = '1';
      else delete line.dataset.dim;
    }
    for (const [slotKey, el] of slots) {
      el.classList.toggle('is-dim', key !== null && slotKey !== key);
    }
  };

  for (const el of slots.values()) {
    const key = el.dataset.key;
    if (!key) continue;
    el.addEventListener('pointerenter', () => focusNode(key));
    el.addEventListener('pointerleave', () => focusNode(null));
    el.addEventListener('focusin', () => focusNode(key));
    el.addEventListener('focusout', () => focusNode(null));
  }

  let yaw = CAMERA.yaw;
  let pitch = CAMERA.pitch;
  const camera: Camera = { ...CAMERA };

  const draw = (): void => {
    camera.yaw = yaw;
    camera.pitch = pitch;
    const placed = new Map<string, { x: number; y: number; scale: number; depth: number }>();
    for (const node of payload.nodes) {
      const point = project(node, camera);
      placed.set(node.key, {
        x: sceneX(point),
        y: sceneY(point),
        scale: point.scale,
        depth: point.depth,
      });
    }

    for (const [key, el] of slots) {
      const point = placed.get(key);
      if (!point) continue;
      el.style.setProperty('--gx', `${point.x.toFixed(2)}%`);
      el.style.setProperty('--gy', `${point.y.toFixed(2)}%`);
      el.style.setProperty('--gs', point.scale.toFixed(3));
      // Nearer nodes are both larger and more opaque, so depth reads without a
      // second colour. Mirrors `depthOpacity` in `HomeRpgMap.astro`;
      // `scale` spans roughly 0.82–1.28 at this camera.
      el.style.setProperty('--go', Math.min(1, 0.42 + 0.58 * (point.scale - 0.82) / 0.46).toFixed(3));
      el.style.zIndex = String(Math.round((3.4 - point.depth) * 100));
    }

    // Same call the build makes: a label moves to whichever of the eight
    // directions is free, so rotating never buries one under a nearer circle.
    const views: GraphNodeView[] = payload.nodes.flatMap((node) => {
      const point = placed.get(node.key);
      return point ? [{ key: node.key, ...point }] : [];
    });
    for (const [key, placement] of placeLabels(views, texts)) {
      const el = slots.get(key);
      if (!el) continue;
      el.style.setProperty('--ldx', placement.dx.toFixed(2));
      el.style.setProperty('--ldy', placement.dy.toFixed(2));
    }

    for (const line of lines) {
      const from = placed.get(line.dataset.from ?? '');
      const to = placed.get(line.dataset.to ?? '');
      if (!from || !to) continue;
      line.setAttribute('x1', from.x.toFixed(2));
      line.setAttribute('y1', from.y.toFixed(2));
      line.setAttribute('x2', to.x.toFixed(2));
      line.setAttribute('y2', to.y.toFixed(2));
    }
  };

  let pointer: number | null = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let moved = false;

  scene.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    // A capture swallows the node's own `pointerleave`, so a highlight left over
    // from the hover would stay lit through the whole rotation.
    focusNode(null);
    pointer = event.pointerId;
    startX = lastX = event.clientX;
    startY = lastY = event.clientY;
    moved = false;
  });

  scene.addEventListener('pointermove', (event) => {
    if (pointer !== event.pointerId) return;
    if (!moved) {
      if (Math.hypot(event.clientX - startX, event.clientY - startY) < DRAG_THRESHOLD) return;
      moved = true;
      scene.setPointerCapture(event.pointerId);
      root.dataset.rpgDragging = '1';
    }
    yaw += (event.clientX - lastX) * YAW_PER_PX;
    pitch = Math.min(
      PITCH_RANGE.max,
      Math.max(PITCH_RANGE.min, pitch + (event.clientY - lastY) * PITCH_PER_PX),
    );
    lastX = event.clientX;
    lastY = event.clientY;
    draw();
  });

  const release = (event: PointerEvent): void => {
    if (pointer !== event.pointerId) return;
    pointer = null;
    delete root.dataset.rpgDragging;
  };
  scene.addEventListener('pointerup', release);
  scene.addEventListener('pointercancel', release);

  // A drag that ends on a node must not navigate: the click arrives after
  // `pointerup`, while `moved` is still true.
  scene.addEventListener(
    'click',
    (event) => {
      if (!moved) return;
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );
}
