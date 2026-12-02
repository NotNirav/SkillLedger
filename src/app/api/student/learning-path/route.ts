import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [pathsRes, attemptsRes] = await Promise.all([
    ctx.supabase
      .from('learning_paths')
      .select('*')
      .eq('student_id', ctx.profile.id)
      .order('created_at', { ascending: false }),
    ctx.supabase
      .from('mock_drive_attempts')
      .select('id, target_role, aptitude_score, coding_score, interview_score, total_score, personal_report_json, completed_at')
      .eq('student_id', ctx.profile.id)
      .eq('status', 'completed')
      .order('completed_at', { ascending: false })
      .limit(5),
  ]);

  return NextResponse.json({
    learningPaths: pathsRes.data ?? [],
    attempts: attemptsRes.data ?? [],
  });
}
