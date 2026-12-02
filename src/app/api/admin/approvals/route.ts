import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';

export async function GET() {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  const [queueRes, appealsRes] = await Promise.all([
    ctx.supabase
      .from('agent_action_queue')
      .select('*')
      .order('created_at', { ascending: false }),
    ctx.supabase
      .from('eligibility_appeals')
      .select(
        '*, student:profiles!eligibility_appeals_student_id_fkey(full_name, email, branch, cgpa), drive:drives(title)'
      )
      .order('created_at', { ascending: false }),
  ]);

  return NextResponse.json({
    queueItems: queueRes.data ?? [],
    appeals: appealsRes.data ?? [],
  });
}
