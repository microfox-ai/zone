/** The Zone Music mark and name, as the header shows them. */
export function Wordmark() {
  return (
    <>
      <span aria-hidden className="grid size-[22px] place-items-center rounded-[7px] bg-white">
        <span className="size-2 rounded-full bg-black" />
      </span>
      <span>
        Zone<span className="max-sm:hidden"> Music</span>
      </span>
    </>
  );
}
