import { STORE_ICON_PATHS } from '@/lib/zone/store-icons';
import type { ResolvedStore } from '@/lib/zone/stores';

/** A store's mark on a dark tile: its logo when there is one, else a lettermark in its colour. */
export function StoreBadge({ store, size = 32 }: { store: ResolvedStore; size?: number }) {
  const path = store.icon ? STORE_ICON_PATHS[store.icon] : undefined;
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center bg-white/[0.07] ring-1 ring-inset ring-white/[0.06]"
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.28), color: `#${store.color}` }}
    >
      {path ? (
        <svg viewBox="0 0 24 24" width={size * 0.56} height={size * 0.56} fill="currentColor">
          <path d={path} />
        </svg>
      ) : (
        <span className="font-semibold leading-none tracking-tight" style={{ fontSize: Math.max(9, size * (store.mark.length > 2 ? 0.3 : 0.4)) }}>
          {store.mark}
        </span>
      )}
    </span>
  );
}
