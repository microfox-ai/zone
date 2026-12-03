import type { Metadata } from 'next';
import { Toaster } from '@/components/ui/sonner';

export const metadata: Metadata = { title: 'Zone Music Admin', robots: { index: false, follow: false } };

/** /admin is a hidden page: nothing on the site links to it and search engines are told to stay out. */
export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <div className="dark min-h-dvh bg-[#0a0a0a] text-foreground antialiased" style={{ colorScheme: 'dark' }}>
      <style>{'html,body{background:#0a0a0a}'}</style>
      {children}
      <Toaster theme="dark" position="bottom-right" />
    </div>
  );
}
