/** The site's mark and name, as the header shows them: the artist whose site it is, or the collective. */
export function Wordmark({ name = 'Zone Music' }: { name?: string }) {
  return (
    <>
      <span aria-hidden className="grid size-[22px] shrink-0 place-items-center rounded-[7px] bg-white">
        <span className="size-2 rounded-full bg-black" />
      </span>
      <span className="truncate">{name}</span>
    </>
  );
}
