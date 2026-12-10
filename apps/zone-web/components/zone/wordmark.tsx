/* eslint-disable @next/next/no-img-element */
import type { PublicArtist } from '@/lib/zone/types';

/**
 * The site's mark and name, as the header shows them: the artist whose site it is, or the
 * collective. An artist's logo takes the mark's place; a wide logo (a word mark, which already says
 * the name) stands alone.
 */
export function Wordmark({ name = 'Zone Music', logo }: { name?: string; logo?: PublicArtist['logo'] }) {
  if (logo?.wide) return <img src={logo.url} alt={name} className="h-7 w-auto max-w-[min(220px,100%)] object-contain object-left" />;
  return (
    <>
      {logo ? (
        <img src={logo.url} alt="" className="size-7 shrink-0 object-contain" />
      ) : (
        <span aria-hidden className="grid size-[22px] shrink-0 place-items-center rounded-[7px] bg-white">
          <span className="size-2 rounded-full bg-black" />
        </span>
      )}
      <span className="truncate">{name}</span>
    </>
  );
}
