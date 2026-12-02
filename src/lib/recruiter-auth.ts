import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from './auth-context';

export async function requireRecruiterContext() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return {
      ctx: null,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }
  if (ctx.profile.role !== 'recruiter' || !ctx.profile.recruiter_approved) {
    return {
      ctx: null,
      response: NextResponse.json(
        { error: 'Forbidden: T&P Officer-approved recruiter account required.' },
        { status: 403 }
      ),
    };
  }
  return { ctx, response: null };
}
