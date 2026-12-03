'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { addTeamMember, removeTeamMember } from '@/app/admin/actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { AdminRole, AdminUser } from '@/lib/zone/types';

const selectClass = 'h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30';

export function TeamEditor({ users, me }: { users: AdminUser[]; me: string }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AdminRole>('editor');
  const add = (event: React.FormEvent) => {
    event.preventDefault();
    start(async () => {
      const res = await addTeamMember(email, role);
      if (!res.ok) return void toast.error(res.error);
      toast.success(`${email.trim().toLowerCase()} can now sign in`);
      setEmail('');
      router.refresh();
    });
  };
  const change = (user: AdminUser, next: AdminRole) =>
    start(async () => {
      const res = await addTeamMember(user.email, next);
      if (!res.ok) toast.error(res.error);
      router.refresh();
    });
  const remove = (user: AdminUser) => {
    if (!window.confirm(`Remove ${user.email}? They are signed out at once.`)) return;
    start(async () => {
      const res = await removeTeamMember(user.email);
      if (!res.ok) return void toast.error(res.error);
      router.refresh();
    });
  };
  return (
    <>
      <form onSubmit={add} className="mt-8 flex max-w-xl flex-wrap gap-2">
        <Input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="name@example.com" aria-label="Email address" className="min-w-[220px] flex-1" required />
        <select value={role} onChange={event => setRole(event.target.value as AdminRole)} aria-label="Role" className={selectClass}>
          <option value="editor">Editor</option>
          <option value="admin">Admin</option>
        </select>
        <Button type="submit" disabled={busy || !email.trim()}>
          Add
        </Button>
      </form>
      <ul className="mt-6 divide-y overflow-hidden rounded-xl border bg-card/40">
        {users.map(user => (
          <li key={user.email} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">
                {user.email} {user.email === me && <span className="font-normal text-muted-foreground">(you)</span>}
              </span>
              <span className="block text-xs text-muted-foreground">{user.root ? 'The first admin, set by the deployment' : `Added by ${user.addedBy}`}</span>
            </span>
            {user.root || user.email === me ? (
              <Badge variant="secondary">{user.role === 'admin' ? 'Admin' : 'Editor'}</Badge>
            ) : (
              <>
                <select value={user.role} disabled={busy} onChange={event => change(user, event.target.value as AdminRole)} aria-label={`Role of ${user.email}`} className={selectClass}>
                  <option value="editor">Editor</option>
                  <option value="admin">Admin</option>
                </select>
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive" disabled={busy} onClick={() => remove(user)}>
                  Remove
                </Button>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
