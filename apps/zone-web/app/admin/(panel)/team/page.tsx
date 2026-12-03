import { redirect } from 'next/navigation';
import { TeamEditor } from '@/components/zone-admin/team-editor';
import { listAdmins } from '@/lib/zone/admins';
import { requireViewer } from '@/lib/zone/session';

export default async function TeamPage() {
  const viewer = await requireViewer();
  if (viewer.role !== 'admin') redirect('/admin');
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
      <p className="mt-1 max-w-prose text-sm text-muted-foreground">Who can sign in to /admin. Each person signs in with the MediaMake account that has this email address. Admins manage this list; editors manage artists and tracks.</p>
      <TeamEditor users={await listAdmins()} me={viewer.email} />
    </>
  );
}
