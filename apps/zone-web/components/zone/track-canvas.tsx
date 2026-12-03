'use client';

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { PublicArtist, Track } from '@/lib/zone/types';
import { Artwork } from './artwork';

export type Tile = { track: Track; artist: PublicArtist; id: string; no: number };

/**
 * The homepage's canvas: small squares on a wide, staggered lattice with room between them, each
 * under its number and title. It has no scrollbars. It is moved in any direction by dragging, by
 * the wheel or trackpad, or by the arrow keys, and it glides to a stop. When the tracks fill more
 * than the screen, the canvas wraps around, so it never ends; when they don't, it is centred and
 * stays put.
 *
 * Every frame only writes transforms (never React state), so a few hundred tiles stay smooth.
 */
const HEADER = 56;
const LABEL = 26;
const FOOT = 72;

const mod = (value: number, by: number) => ((value % by) + by) % by;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

interface Space {
  base: { x: number; y: number }[];
  tile: number;
  w: number;
  h: number;
  wrapX: boolean;
  wrapY: boolean;
  min: { x: number; y: number };
  max: { x: number; y: number };
  start: { x: number; y: number };
}

/** Where each tile sits: columns a tile apart, every other column half a tile lower, as many columns as make the whole about twice as wide as tall. */
function arrange(count: number, vw: number, vh: number): Space {
  const tile = Math.round(clamp(vw * 0.0893, 108, 168));
  const pitchX = tile * 1.955;
  const pitchY = tile * 2.125;
  const stagger = tile * 0.51;
  let cols = Math.max(1, Math.ceil(Math.sqrt(count * 2)));
  if (cols > 2 && cols % 2) cols += 1; // an even count keeps the up-down rhythm across the seam
  cols = Math.min(cols, Math.max(count, 1));
  const rows = Math.max(1, Math.ceil(count / cols));
  const w = cols * pitchX;
  const h = rows * pitchY;
  const block = LABEL + tile + stagger;
  const base = Array.from({ length: count }, (_, i) => {
    const col = i % cols;
    return { x: col * pitchX + (pitchX - tile) / 2, y: Math.floor(i / cols) * pitchY + (col % 2 ? stagger : 0) + (pitchY - block) / 2 };
  });
  // one copy of a tile can stand for the whole wrapped canvas only when the canvas is wider than the screen by a tile
  const wrapX = w >= vw + tile;
  const wrapY = h >= vh + block;
  const top = HEADER + 8;
  const freeX = w > vw ? { min: vw - w, max: 0 } : { min: (vw - w) / 2, max: (vw - w) / 2 };
  // a canvas shorter than the screen sits in the middle, clear of what is shown at the foot when there is room
  const room = h <= vh - top - FOOT ? vh - top - FOOT : vh - top;
  const freeY = h > vh - top ? { min: vh - h - FOOT, max: top } : { min: top + (room - h) / 2, max: top + (room - h) / 2 };
  return {
    base,
    tile,
    w,
    h,
    wrapX,
    wrapY,
    min: { x: freeX.min, y: freeY.min },
    max: { x: freeX.max, y: freeY.max },
    start: { x: wrapX ? 0 : freeX.max, y: wrapY ? top : freeY.max },
  };
}

export function TrackCanvas({ tiles, collapsed, paused, onOpen }: { tiles: Tile[]; collapsed: boolean; paused: boolean; onOpen: (id: string) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const cells = useRef<(HTMLLIElement | null)[]>([]);
  const space = useRef<Space | null>(null);
  const cur = useRef({ x: 0, y: 0 });
  const target = useRef({ x: 0, y: 0 });
  const drawn = useRef({ x: NaN, y: NaN });
  const drag = useRef<{ id: number; x: number; y: number; moved: number; vx: number; vy: number; at: number; held: boolean } | null>(null);
  const dragged = useRef(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  /** Where tile `i` is on the screen when the canvas is at x, y. */
  const spot = useCallback((i: number, x: number, y: number) => {
    const s = space.current!;
    const block = LABEL + s.tile * 1.51;
    let px = s.base[i].x + x;
    let py = s.base[i].y + y;
    if (s.wrapX) px = mod(px + s.tile, s.w) - s.tile;
    if (s.wrapY) py = mod(py + block, s.h) - block;
    return [px, py];
  }, []);

  const place = useCallback(
    (x: number, y: number) => {
      const s = space.current;
      if (!s) return;
      for (let i = 0; i < s.base.length; i += 1) {
        const el = cells.current[i];
        if (!el) continue;
        const [px, py] = spot(i, x, y);
        el.style.transform = `translate3d(${px.toFixed(2)}px,${py.toFixed(2)}px,0)`;
      }
      drawn.current = { x, y };
    },
    [spot],
  );

  const bound = useCallback((point: { x: number; y: number }) => {
    const s = space.current;
    if (!s) return point;
    return { x: s.wrapX ? point.x : clamp(point.x, s.min.x, s.max.x), y: s.wrapY ? point.y : clamp(point.y, s.min.y, s.max.y) };
  }, []);

  /* lay the tiles out: again from the start when the tracks change, in place when the window does */
  const arrangeNow = useCallback(
    (fresh: boolean) => {
      const el = root.current;
      if (!el) return;
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      const s = arrange(tiles.length, vw, vh);
      space.current = s;
      el.style.setProperty('--tile', `${s.tile}px`);
      if (fresh) {
        cur.current = { ...s.start };
        target.current = { ...s.start };
        // each tile arrives a moment after the ones nearer the middle of the screen
        const reach = Math.hypot(vw, vh) / 2;
        s.base.forEach((_, i) => {
          const [px, py] = spot(i, s.start.x, s.start.y);
          const far = Math.hypot(px + s.tile / 2 - vw / 2, py + LABEL + s.tile / 2 - vh / 2) / reach;
          cells.current[i]?.style.setProperty('--d', `${Math.round(Math.min(1, far) * 420)}ms`);
        });
      } else {
        target.current = bound(target.current);
        cur.current = bound(cur.current);
      }
      place(cur.current.x, cur.current.y);
      el.setAttribute('data-ready', 'true');
    },
    [tiles.length, bound, place, spot],
  );
  useLayoutEffect(() => {
    cells.current.length = tiles.length;
    arrangeNow(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tiles]);
  useEffect(() => {
    const onResize = () => arrangeNow(false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [arrangeNow]);

  /* the glide: what is drawn follows where the canvas was sent, a fraction of the way each frame */
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const c = cur.current;
      const t = target.current;
      c.x += (t.x - c.x) * 0.11;
      c.y += (t.y - c.y) * 0.11;
      if (Math.abs(t.x - c.x) < 0.05) c.x = t.x;
      if (Math.abs(t.y - c.y) < 0.05) c.y = t.y;
      if (c.x !== drawn.current.x || c.y !== drawn.current.y) place(c.x, c.y);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [place]);

  const move = useCallback(
    (dx: number, dy: number) => {
      target.current = bound({ x: target.current.x + dx, y: target.current.y + dy });
    },
    [bound],
  );

  /* wheel and trackpad, and the arrow keys */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if (pausedRef.current || event.ctrlKey) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 32 : 1;
      // a mouse wheel only goes up and down: with Shift held it goes sideways
      move(-(event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX) * unit, -(event.shiftKey && !event.deltaX ? 0 : event.deltaY) * unit);
    };
    const onKey = (event: KeyboardEvent) => {
      if (pausedRef.current || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
      const step = (space.current?.tile ?? 140) * 1.955;
      const by: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
      if (!by[event.key]) return;
      event.preventDefault();
      move(...by[event.key]);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
    };
  }, [move]);

  /* dragging: the pointer is only taken once it has moved, so a plain click still opens a tile */
  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0 || paused) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0, vx: 0, vy: 0, at: performance.now(), held: false };
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const dx = event.clientX - d.x;
    const dy = event.clientY - d.y;
    const now = performance.now();
    const dt = Math.max(1, now - d.at);
    d.vx = d.vx * 0.7 + (dx / dt) * 0.3;
    d.vy = d.vy * 0.7 + (dy / dt) * 0.3;
    d.moved += Math.abs(dx) + Math.abs(dy);
    d.x = event.clientX;
    d.y = event.clientY;
    d.at = now;
    if (!d.held && d.moved > 6) {
      d.held = true;
      dragged.current = true;
      root.current?.setPointerCapture(event.pointerId);
      root.current?.setAttribute('data-dragging', 'true');
    }
    if (d.held) move(dx, dy);
  };
  const onPointerUp = (event: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    if (!d.held) return;
    root.current?.removeAttribute('data-dragging');
    // let go while moving and it carries on a little
    if (performance.now() - d.at < 80) move(d.vx * 260, d.vy * 260);
    window.setTimeout(() => (dragged.current = false), 0);
  };

  /* a tile reached with the Tab key is brought to the middle of the screen */
  const onFocus = (index: number, event: React.FocusEvent<HTMLButtonElement>) => {
    const s = space.current;
    const el = root.current;
    if (!s || !el || !event.currentTarget.matches(':focus-visible')) return;
    const box = cells.current[index]?.getBoundingClientRect();
    if (!box) return;
    // the tile is drawn where the canvas is now, which may still be gliding to where it was sent
    const ahead = { x: target.current.x - cur.current.x, y: target.current.y - cur.current.y };
    move(el.clientWidth / 2 - (box.left + box.width / 2) - ahead.x, el.clientHeight / 2 - (box.top + box.height / 2) - ahead.y);
  };

  return (
    <div
      ref={root}
      data-collapsed={collapsed}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className="zone-canvas fixed inset-0 cursor-grab touch-none select-none overflow-hidden data-[dragging=true]:cursor-grabbing"
    >
      <ul>
        {tiles.map((tile, index) => (
          <li
            key={tile.id}
            ref={el => {
              cells.current[index] = el;
            }}
            className="absolute left-0 top-0 w-[var(--tile)] will-change-transform"
          >
            <button
              type="button"
              tabIndex={paused ? -1 : 0}
              onFocus={event => onFocus(index, event)}
              onClick={() => !dragged.current && onOpen(tile.id)}
              aria-label={`${tile.track.title}, ${tile.artist.name}`}
              className="group block w-full cursor-pointer text-left outline-none"
            >
              <span className="zone-label flex items-baseline gap-2 text-[11px] leading-none text-white/45 transition-colors duration-300 group-hover:text-white group-focus-visible:text-white" style={{ height: LABEL }}>
                <span className="tabular-nums">{String(tile.no).padStart(2, '0')}</span>
                <span className="min-w-0 flex-1 truncate text-right text-white/75 transition-colors duration-300 group-hover:text-white">{tile.track.title}</span>
              </span>
              <span className="zone-cell block overflow-hidden group-focus-visible:ring-2 group-focus-visible:ring-white group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-black">
                <Artwork track={tile.track} eager={index < 24} className="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
