import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';

export async function GET() {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  const { data, error } = await ctx.supabase
    .from('audit_logs')
    .select('*')
    .eq('tenant_id', ctx.profile.tenant_id)
    .order('seq_no', { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ entries: data ?? [] });
}
