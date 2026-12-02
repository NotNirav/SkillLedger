import { getAuthenticatedContext, getDefaultRedirectForRole } from '@/lib/auth-context';
import { LandingPortal } from '@/components/landing/landing-portal';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const ctx = await getAuthenticatedContext();

  const activeSession = ctx
    ? {
        fullName: ctx.profile.full_name,
        role: ctx.profile.role,
        tenantName: ctx.profile.tenant?.name ?? 'College Tenant',
        redirectPath: getDefaultRedirectForRole(ctx.profile.role),
      }
    : null;

  return <LandingPortal activeSession={activeSession} />;
}
