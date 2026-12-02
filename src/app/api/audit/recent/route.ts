import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data, error } = await ctx.supabase
    .from('audit_logs')
    .select('id, seq_no, actor_role, action, entity_type, entity_id, payload_json, prev_hash, entry_hash, created_at')
    .order('seq_no', { ascending: false })
    .limit(25);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ entries: data ?? [] });
}
