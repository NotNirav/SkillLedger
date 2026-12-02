import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';

export async function GET() {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  const [drivesRes, rulesRes, evalsRes, taxonomyRes] = await Promise.all([
    ctx.supabase.from('drives').select('id, title, drive_date, status').order('drive_date'),
    ctx.supabase.from('eligibility_rules').select('*').order('version', { ascending: false }),
    ctx.supabase
      .from('eligibility_evaluations')
      .select(
        '*, student:profiles!eligibility_evaluations_student_id_fkey(full_name, email, branch, cgpa, active_backlogs)'
      )
      .order('evaluated_at', { ascending: false })
      .limit(120),
    ctx.supabase.from('skills_taxonomy').select('slug, name').order('name'),
  ]);

  return NextResponse.json({
    drives: drivesRes.data ?? [],
    rules: rulesRes.data ?? [],
    evaluations: evalsRes.data ?? [],
    taxonomy: taxonomyRes.data ?? [],
  });
}
