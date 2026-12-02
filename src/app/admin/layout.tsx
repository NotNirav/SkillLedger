import { redirect } from 'next/navigation';
import {
  getAuthenticatedContext,
  getDefaultRedirectForRole,
  isAdminRole,
} from '@/lib/auth-context';
import { AppShell } from '@/components/shell/app-shell';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect('/');
  }
  if (!isAdminRole(ctx.profile.role)) {
    redirect(getDefaultRedirectForRole(ctx.profile.role));
  }

  return (
    <AppShell profile={ctx.profile} workspace="admin">
      {children}
    </AppShell>
  );
}
