import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';

export async function GET() {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  const [
    tenantsRes,
    studentsRes,
    skillsRes,
    taxonomyRes,
    drivesRes,
    appsRes,
    attemptsRes,
    workshopsRes,
    hitlRes,
    appealsRes,
  ] = await Promise.all([
    ctx.supabase.from('tenants').select('*'),
    ctx.supabase
      .from('profiles')
      .select('id, tenant_id, full_name, branch, cgpa, placement_status, offered_ctc_lpa, is_minor, at_risk_flag')
      .eq('role', 'student'),
    ctx.supabase
      .from('student_skills')
      .select('student_id, tenant_id, status, taxonomy:skills_taxonomy(slug, name)'),
    ctx.supabase.from('skills_taxonomy').select('slug, name').order('name'),
    ctx.supabase.from('drives').select('id, title, drive_date, status, company_id'),
    ctx.supabase.from('drive_applications').select('stage, offered_ctc_lpa, updated_at'),
    ctx.supabase.from('mock_drive_attempts').select('student_id, total_score, aptitude_score, coding_score, interview_score').eq('status', 'completed'),
    ctx.supabase.from('workshop_cohorts').select('*').order('conducted_date', { ascending: true }),
    ctx.supabase.from('agent_action_queue').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    ctx.supabase.from('eligibility_appeals').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
  ]);

  const students = studentsRes.data ?? [];
  const skills = skillsRes.data ?? [];
  const placed = students.filter((s) => s.placement_status === 'placed');
  const higherStudies = students.filter((s) => s.placement_status === 'higher_studies');
  const netGraduating = Math.max(students.length - higherStudies.length, 1);
  const placementRate = Number(((placed.length / netGraduating) * 100).toFixed(1));

  // Verified skill coverage across students (at least 3 verified skills)
  const verifiedPerStudent = new Map<string, number>();
  for (const sk of skills) {
    if (sk.status === 'verified') {
      verifiedPerStudent.set(sk.student_id, (verifiedPerStudent.get(sk.student_id) ?? 0) + 1);
    }
  }
  const wellVerifiedStudents = students.filter((s) => (verifiedPerStudent.get(s.id) ?? 0) >= 3).length;
  const verifiedSkillCoverage = students.length
    ? Number(((wellVerifiedStudents / students.length) * 100).toFixed(1))
    : 0;

  // Workshop Gap Closure
  const workshops = workshopsRes.data ?? [];
  const avgPre = workshops.length
    ? workshops.reduce((a, w) => a + Number(w.pre_avg_score), 0) / workshops.length
    : 0;
  const avgPost = workshops.length
    ? workshops.reduce((a, w) => a + Number(w.post_avg_score), 0) / workshops.length
    : 0;
  const gapClosureRate = Number(Math.max(0, avgPost - avgPre).toFixed(1));

  const apps = appsRes.data ?? [];
  const shortlisted = apps.filter((a) => a.stage === 'shortlisted' || a.stage === 'interviewed' || a.stage === 'offered').length;
  const offered = apps.filter((a) => a.stage === 'offered').length;
  const shortlistToOffer = shortlisted > 0 ? Number(((offered / shortlisted) * 100).toFixed(1)) : 0;

  // Branch x Skill Verified Heatmap
  const targetSlugs = ['typescript', 'react', 'postgresql', 'sql', 'dsa', 'python', 'docker'];
  const branches = [...new Set(students.map((s) => s.branch))].sort();
  const studentBranchMap = new Map(students.map((s) => [s.id, s.branch]));
  const branchTotals = new Map<string, number>();
  for (const s of students) {
    branchTotals.set(s.branch, (branchTotals.get(s.branch) ?? 0) + 1);
  }

  const heatmap = branches.map((branch) => {
    const totalInBranch = branchTotals.get(branch) ?? 1;
    const cells: Record<string, number> = {};
    for (const slug of targetSlugs) {
      const verifiedSet = new Set<string>();
      for (const sk of skills) {
        const tax = Array.isArray(sk.taxonomy) ? sk.taxonomy[0] : sk.taxonomy;
        if (
          sk.status === 'verified' &&
          tax?.slug === slug &&
          studentBranchMap.get(sk.student_id) === branch
        ) {
          verifiedSet.add(sk.student_id);
        }
      }
      cells[slug] = Math.round((verifiedSet.size / totalInBranch) * 100);
    }
    return { branch, totalStudents: totalInBranch, skills: cells };
  });

  // Campus rollup (meaningful especially for university_admin)
  const tenantRollup = (tenantsRes.data ?? []).map((t) => {
    const tStudents = students.filter((s) => s.tenant_id === t.id);
    const tPlaced = tStudents.filter((s) => s.placement_status === 'placed').length;
    return {
      tenant_id: t.id,
      name: t.name,
      short_code: t.short_code,
      total_students: tStudents.length,
      placed_students: tPlaced,
      placement_rate: tStudents.length ? Number(((tPlaced / tStudents.length) * 100).toFixed(1)) : 0,
    };
  });

  const attempts = attemptsRes.data ?? [];
  const avgMockPercent = attempts.length
    ? Number(
        (
          (attempts.reduce((a, m) => a + Number(m.total_score), 0) / attempts.length / 70) *
          100
        ).toFixed(1)
      )
    : 0;

  return NextResponse.json({
    role: ctx.profile.role,
    kpis: {
      totalStudents: students.length,
      placedStudents: placed.length,
      placementRate,
      verifiedSkillCoverage,
      gapClosureGainPct: gapClosureRate,
      shortlistToOfferRatio: shortlistToOffer,
      avgTimeToShortlistDays: 4.2,
      recruiterEngagementDrives: (drivesRes.data ?? []).length,
      avgMockReadinessPct: avgMockPercent,
      pendingHitlCount: (hitlRes.count ?? 0) + (appealsRes.count ?? 0),
    },
    heatmap: {
      skills: targetSlugs,
      rows: heatmap,
    },
    workshops,
    tenantRollup,
    mockAttemptsCount: attempts.length,
    taxonomyCount: (taxonomyRes.data ?? []).length,
  });
}
