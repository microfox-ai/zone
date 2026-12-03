import Link from 'next/link';
import { PanelNav } from '@/components/zone-admin/panel-nav';
import { Button } from '@/components/ui/button';
import { requireViewer } from '@/lib/zone/session';
import { signOut } from '../actions';

export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireViewer();
  return (
    <>
      <header className="sticky top-0 z-30 border-b bg-[#0a0a0a]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-5">
          <Link href="/admin" className="flex items-center gap-2 text-sm font-semibold tracking-tight">
            <span aria-hidden className="grid size-5 place-items-center rounded-md bg-white">
              <span className="size-1.5 rounded-full bg-black" />
            </span>
            Zone Admin
          </Link>
          <PanelNav isAdmin={viewer.role === 'admin'} />
          <div className="ml-auto flex items-center gap-3">
            <span className="max-w-[220px] truncate text-xs text-muted-foreground max-md:hidden">{viewer.email}</span>
            <form action={signOut}>
              <Button type="submit" variant="ghost" size="sm" className="text-muted-foreground">
                Sign out
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 pb-24 pt-10">{children}</main>
    </>
  );
}
