'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function PanelNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname() ?? '';
  const items = [
    { href: '/admin', label: 'Artists', on: pathname === '/admin' || pathname.startsWith('/admin/artists') },
    ...(isAdmin ? [{ href: '/admin/team', label: 'Team', on: pathname.startsWith('/admin/team') }] : []),
    { href: '/admin/connection', label: 'MediaMake', on: pathname.startsWith('/admin/connection') },
  ];
  return (
    <nav className="flex items-center gap-1">
      {items.map(item => (
        <Link key={item.href} href={item.href} aria-current={item.on ? 'page' : undefined} className={`rounded-md px-2.5 py-1.5 text-sm transition-colors ${item.on ? 'bg-white/10 text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
