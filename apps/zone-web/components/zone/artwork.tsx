'use client';

import { useEffect, useRef, useState } from 'react';
import type { Track } from '@/lib/zone/types';

function hash(seed: string) {
  let mark = 2166136261;
  for (const char of seed) mark = Math.imul(mark ^ char.codePointAt(0)!, 16777619) >>> 0;
  // stirred once more, so tracks whose names start alike still land on different patterns
  mark = Math.imul(mark ^ (mark >>> 16), 2246822507);
  mark = Math.imul(mark ^ (mark >>> 13), 3266489909);
  return (mark ^ (mark >>> 16)) >>> 0;
}

/** Greys only: the ground, the pattern's lines, and a lighter one for the single accent. */
const TONES = [
  ['#19191b', '#303033', '#4b4b4f'],
  ['#202022', '#39393c', '#56565b'],
  ['#28282b', '#424246', '#626267'],
  ['#141415', '#2a2a2c', '#444447'],
  ['#2f2f32', '#48484c', '#6a6a70'],
];
const PATTERNS = 8;

/**
 * The square of a track with no artwork yet: one of eight quiet patterns in one of five greys,
 * always the same for the same track, so the canvas is never a row of identical boxes.
 */
function Placeholder({ seed }: { seed: string }) {
  const mark = hash(seed);
  const [ground, line, accent] = TONES[(mark >>> 5) % TONES.length];
  const pick = mark % PATTERNS;
  // a few more numbers from the same seed, for where things sit
  const at = (n: number, of: number) => (Math.imul(mark ^ (n * 2654435761), 2246822519) >>> 8) % of;
  const corner = [
    [0, 0],
    [100, 0],
    [100, 100],
    [0, 100],
    [50, 50],
  ][at(1, 5)];
  let shapes: React.ReactNode;
  if (pick === 0) {
    // rings, like a record seen from a corner
    shapes = (
      <>
        {Array.from({ length: 11 }, (_, i) => (
          <circle key={i} cx={corner[0]} cy={corner[1]} r={10 + i * 11} fill="none" stroke={line} strokeWidth={1.6} />
        ))}
        <circle cx={corner[0]} cy={corner[1]} r={5} fill={accent} />
      </>
    );
  } else if (pick === 1) {
    // slanted stripes
    shapes = (
      <g transform={`rotate(${at(2, 2) ? 45 : -45} 50 50)`}>
        {Array.from({ length: 21 }, (_, i) => (
          <rect key={i} x={-55 + i * 10} y={-50} width={4} height={200} fill={i === 6 + at(3, 9) ? accent : line} />
        ))}
      </g>
    );
  } else if (pick === 2) {
    // a field of dots, one of them lit
    const lit = at(4, 64);
    shapes = Array.from({ length: 64 }, (_, i) => <circle key={i} cx={6.25 + (i % 8) * 12.5} cy={6.25 + Math.floor(i / 8) * 12.5} r={i === lit ? 3.6 : 2.2} fill={i === lit ? accent : line} />);
  } else if (pick === 3) {
    // waves
    shapes = Array.from({ length: 10 }, (_, i) => <path key={i} d={`M-15 ${8 + i * 10} q 12.5 -9 25 0 t 25 0 t 25 0 t 25 0 t 25 0`} fill="none" stroke={i === 2 + at(5, 6) ? accent : line} strokeWidth={1.8} />);
  } else if (pick === 4) {
    // a ruled grid with one square filled
    shapes = (
      <>
        <rect x={at(6, 8) * 12.5} y={at(7, 8) * 12.5} width={12.5} height={12.5} fill={accent} />
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${i * 12.5} 0V100M0 ${i * 12.5}H100`} stroke={line} strokeWidth={1} />
        ))}
      </>
    );
  } else if (pick === 5) {
    // rays from a corner
    shapes = Array.from({ length: 36 }, (_, i) => {
      const angle = (i / 36) * Math.PI * 2;
      return <path key={i} d={`M${corner[0]} ${corner[1]}L${(corner[0] + Math.cos(angle) * 160).toFixed(1)} ${(corner[1] + Math.sin(angle) * 160).toFixed(1)}`} stroke={line} strokeWidth={1.2} />;
    });
  } else if (pick === 6) {
    // bars, like a level meter
    shapes = Array.from({ length: 12 }, (_, i) => {
      const height = 14 + at(10 + i, 68);
      return <rect key={i} x={5 + i * 7.7} y={100 - height} width={4.6} height={height} fill={i === at(8, 12) ? accent : line} />;
    });
  } else {
    // quarter circles, each tile turned its own way
    shapes = Array.from({ length: 16 }, (_, i) => {
      const x = (i % 4) * 25;
      const y = Math.floor(i / 4) * 25;
      const turn = at(20 + i, 4);
      const [cx, cy] = [x + (turn % 2) * 25, y + (turn > 1 ? 25 : 0)];
      return <path key={i} d={`M${cx} ${cy}L${cx + (turn % 2 ? -25 : 25)} ${cy}A25 25 0 0 ${(turn % 2 ? 1 : 0) ^ (turn > 1 ? 1 : 0) ? 0 : 1} ${cx} ${cy + (turn > 1 ? -25 : 25)}Z`} fill={i === at(9, 16) ? accent : line} />;
    });
  }
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden className="absolute inset-0 h-full w-full" style={{ background: ground }}>
      {shapes}
    </svg>
  );
}

/** A track's square: its release artwork, or, while there is none, a grey pattern of its own. */
export function Artwork({ track, eager, className = '' }: { track: Pick<Track, 'title' | 'artwork' | 'ref'>; eager?: boolean; className?: string }) {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // a picture that failed before the page woke up never tells React: look once
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth === 0) setFailed(true);
  }, []);
  return (
    <span className={`relative block aspect-square overflow-hidden bg-[#1c1c1e] ${className}`}>
      {track.artwork && !failed ? (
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
      ) : (
        <Placeholder seed={track.ref} />
      )}
    </span>
  );
}
