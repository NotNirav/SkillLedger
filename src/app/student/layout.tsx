import { redirect } from 'next/navigation';
import { getAuthenticatedContext, getDefaultRedirectForRole } from '@/lib/auth-context';
import { AppShell } from '@/components/shell/app-shell';

export const dynamic = 'force-dynamic';

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect('/');
  }
  if (ctx.profile.role !== 'student') {
    redirect(getDefaultRedirectForRole(ctx.profile.role));
  }

  return (
    <AppShell profile={ctx.profile} workspace="student">
      {children}
    </AppShell>
  );
}
