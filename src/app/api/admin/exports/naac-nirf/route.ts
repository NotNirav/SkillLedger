import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';
import { evaluateFairnessFourFifths } from '@/lib/engines/fairness-engine';
import {
  generateAccreditationPdf,
  generateAccreditationXlsx,
} from '@/lib/exports/accreditation-export';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function GET(request: Request) {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  const { searchParams } = new URL(request.url);
  const format = searchParams.get('format') === 'xlsx' ? 'xlsx' : 'pdf';

  const [studentsRes, skillsRes, workshopsRes] = await Promise.all([
    ctx.supabase
      .from('profiles')
      .select(
        'id, full_name, email, branch, batch_year, gender, category, college_tier, cgpa, placement_status, placed_company, offered_ctc_lpa'
      )
      .eq('role', 'student')
      .order('branch', { ascending: true }),
    ctx.supabase
      .from('student_skills')
      .select('student_id, status')
      .eq('status', 'verified'),
    ctx.supabase
      .from('workshop_cohorts')
      .select('title, skill_slug, conducted_date, participants_count, pre_avg_score, post_avg_score, verified_gain_count')
      .order('conducted_date', { ascending: true }),
  ]);

  const verifiedCounts = new Map<string, number>();
  for (const sk of skillsRes.data ?? []) {
    verifiedCounts.set(sk.student_id, (verifiedCounts.get(sk.student_id) ?? 0) + 1);
  }

  const students = (studentsRes.data ?? []).map((s) => ({
    full_name: s.full_name,
    email: s.email,
    branch: s.branch,
    batch_year: s.batch_year,
    gender: s.gender,
    category: s.category,
    cgpa: Number(s.cgpa),
    placement_status: s.placement_status,
    placed_company: s.placed_company,
    offered_ctc_lpa: s.offered_ctc_lpa ? Number(s.offered_ctc_lpa) : null,
    verified_skill_count: verifiedCounts.get(s.id) ?? 0,
  }));

  const fairness = evaluateFairnessFourFifths(
    (studentsRes.data ?? []).map((s) => ({
      student_id: s.id,
      gender: s.gender,
      category: s.category,
      branch: s.branch,
      college_tier: s.college_tier,
      selected: s.placement_status === 'placed' || s.placement_status === 'shortlisted',
    }))
  );

  const payload = {
    tenantName: ctx.profile.tenant?.name ?? 'VPPCOE&VA',
    universityName: ctx.profile.university?.name ?? 'University of Mumbai',
    naacGrade: ctx.profile.tenant?.naac_grade ?? 'A+',
    batchYear: 2027,
    students,
    workshops: (workshopsRes.data ?? []).map((w) => ({
      ...w,
      pre_avg_score: Number(w.pre_avg_score),
      post_avg_score: Number(w.post_avg_score),
    })),
    fairness,
  };

  await appendAuditLog(ctx.supabase, {
    tenant_id: ctx.profile.tenant_id,
    actor_id: ctx.profile.id,
    actor_role: ctx.profile.role,
    action: `export.naac_nirf_${format}`,
    entity_type: 'accreditation_report',
    entity_id: ctx.profile.tenant_id,
    payload_json: { format, student_count: students.length },
  });

  if (format === 'xlsx') {
    const bytes = generateAccreditationXlsx(payload);
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="SkillLedger-NAAC-NIRF-Report.xlsx"`,
      },
    });
  }

  const pdfBytes = generateAccreditationPdf(payload);
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="SkillLedger-NAAC-NIRF-Report.pdf"`,
    },
  });
}
