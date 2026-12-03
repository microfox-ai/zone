import { ConnectionPanel } from '@/components/zone-admin/connection-panel';
import { connectionView, getConnection, mediamakeUrl } from '@/lib/zone/mediamake';
import { requireViewer } from '@/lib/zone/session';

export default async function ConnectionPage() {
  const viewer = await requireViewer();
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">MediaMake</h1>
      <p className="mt-1 max-w-prose text-sm text-muted-foreground">Songs come from your MediaMake Cloud Library. Signing in here already connected your account; an API key is the alternative that never runs out.</p>
      <ConnectionPanel connection={connectionView(await getConnection(viewer.email))} site={mediamakeUrl()} />
    </>
  );
}
