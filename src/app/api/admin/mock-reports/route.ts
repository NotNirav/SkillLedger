import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';

export async function GET() {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  const { data, error } = await ctx.supabase
    .from('mock_drive_attempts')
    .select(
      'id, target_role, status, aptitude_score, coding_score, interview_score, total_score, completed_at, student:profiles!mock_drive_attempts_student_id_fkey(full_name, branch, cgpa)'
    )
    .eq('status', 'completed')
    .order('completed_at', { ascending: false })
    .limit(40);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ attempts: data ?? [] });
}
