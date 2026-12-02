import { NextResponse } from 'next/server';
import { getAuthenticatedContext, isAdminRole } from './auth-context';

export async function requireAdminContext() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return {
      ctx: null,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }
  if (!isAdminRole(ctx.profile.role)) {
    return {
      ctx: null,
      response: NextResponse.json(
        { error: 'Forbidden: T&P Officer or Admin role required.' },
        { status: 403 }
      ),
    };
  }
  return { ctx, response: null };
}
