import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({ profile: ctx.profile });
}
