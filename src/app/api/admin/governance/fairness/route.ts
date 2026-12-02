import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';
import { evaluateFairnessFourFifths } from '@/lib/engines/fairness-engine';

export async function GET(request: Request) {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  const { searchParams } = new URL(request.url);
  const requestedDriveId = searchParams.get('driveId');

  const [drivesRes, evalsRes, studentsRes] = await Promise.all([
    ctx.supabase.from('drives').select('id, title, drive_date').order('drive_date'),
    ctx.supabase
      .from('eligibility_evaluations')
      .select('drive_id, rule_version, student_id, eligible')
      .order('rule_version', { ascending: false }),
    ctx.supabase
      .from('profiles')
      .select('id, gender, category, branch, college_tier, placement_status')
      .eq('role', 'student'),
  ]);

  const drives = drivesRes.data ?? [];
  const allEvals = evalsRes.data ?? [];
  const students = studentsRes.data ?? [];

  // Choose drive with most evaluations if none specified
  let activeDriveId = requestedDriveId || '';
  if (!activeDriveId && drives.length > 0) {
    const counts = new Map<string, number>();
    for (const ev of allEvals) {
      counts.set(ev.drive_id, (counts.get(ev.drive_id) ?? 0) + 1);
    }
    const sortedDrives = [...drives].sort(
      (a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0)
    );
    activeDriveId = sortedDrives[0].id;
  }

  const driveEvals = allEvals.filter((e) => e.drive_id === activeDriveId);
  const latestVersion = driveEvals[0]?.rule_version ?? 1;
  const evalMap = new Map(
    driveEvals
      .filter((e) => e.rule_version === latestVersion)
      .map((e) => [e.student_id, e.eligible])
  );

  const cohortRecords = students.map((s) => ({
    student_id: s.id,
    gender: s.gender,
    category: s.category,
    branch: s.branch,
    college_tier: s.college_tier,
    selected: evalMap.has(s.id)
      ? Boolean(evalMap.get(s.id))
      : s.placement_status === 'placed' || s.placement_status === 'shortlisted',
  }));

  const fairness = evaluateFairnessFourFifths(cohortRecords);

  return NextResponse.json({
    drives,
    activeDriveId,
    activeRuleVersion: latestVersion,
    fairness,
  });
}
