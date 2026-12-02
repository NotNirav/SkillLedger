import { NextResponse } from 'next/server';
import { requireRecruiterContext } from '@/lib/recruiter-auth';

export async function GET() {
  const { ctx, response } = await requireRecruiterContext();
  if (!ctx) return response!;

  const [drivesRes, appsRes] = await Promise.all([
    ctx.supabase
      .from('drives')
      .select('*, company:companies(name, package_lpa)')
      .order('drive_date', { ascending: true }),
    ctx.supabase
      .from('drive_applications')
      .select(
        '*, student:profiles!drive_applications_student_id_fkey(id, full_name, email, branch, cgpa), drive:drives(title)'
      )
      .order('updated_at', { ascending: false }),
  ]);

  return NextResponse.json({
    drives: drivesRes.data ?? [],
    applications: appsRes.data ?? [],
  });
}
