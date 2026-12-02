import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';
import { verifyAuditChain } from '@/lib/engines/audit-chain';

export async function POST() {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  const verification = await verifyAuditChain(ctx.supabase, ctx.profile.tenant_id);
  return NextResponse.json(verification);
}
