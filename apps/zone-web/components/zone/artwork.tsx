'use client';

import { useEffect, useRef, useState } from 'react';
import type { Track } from '@/lib/zone/types';

function hues(seed: string) {
  let mark = 2166136261;
  for (const char of seed) mark = Math.imul(mark ^ char.codePointAt(0)!, 16777619) >>> 0;
  return [mark % 360, (mark % 360) + 40 + ((mark >>> 9) % 80)];
}

/**
 * A track's square: its release artwork, or, while there is none, a quiet gradient of its own with
 * the title set in it, so the grid is never a row of grey boxes.
 */
export function Artwork({ track, eager, className = '' }: { track: Pick<Track, 'title' | 'artwork' | 'ref'>; eager?: boolean; className?: string }) {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // a picture that failed before the page woke up never tells React: look once
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth === 0) setFailed(true);
  }, []);
  const [a, b] = hues(track.ref);
  return (
    <span
      className={`relative block aspect-square overflow-hidden bg-[#111] ${className}`}
      style={{ backgroundImage: `radial-gradient(120% 120% at 15% 10%, hsl(${a} 55% 28%) 0%, hsl(${b} 60% 12%) 55%, #050505 100%)` }}
    >
      <span className="absolute inset-0 flex items-end p-[9%] text-left text-[clamp(11px,1.5cqw,22px)] font-semibold leading-[1.05] tracking-tight text-white/85 [container-type:inline-size]">
        <span className="line-clamp-3 text-[12cqw]">{track.title}</span>
      </span>
      {track.artwork && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={img}
          src={`/art/${track.artwork}`}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </span>
  );
}
