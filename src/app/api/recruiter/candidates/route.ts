import { NextResponse } from 'next/server';
import { requireRecruiterContext } from '@/lib/recruiter-auth';
import { evaluateSkillStatus, type EvidenceRecord, type SkillStatus } from '@/lib/engines/skill-engine';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function GET(request: Request) {
  const { ctx, response } = await requireRecruiterContext();
  if (!ctx) return response!;

  const { searchParams } = new URL(request.url);
  const skillsParam = searchParams.get('skills') || '';
  const requestedSkills = skillsParam
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const minCgpa = Number(searchParams.get('minCgpa') || '0');
  const branchFilter = (searchParams.get('branch') || '').trim().toUpperCase();

  // RLS on profiles, student_skills, and skill_evidence enforces tenant isolation
  // AND DPDP recruiter_visibility consent + under-18 minor lock directly in PostgreSQL.
  const [studentsRes, skillsRes, taxonomyRes, drivesRes, appsRes] = await Promise.all([
    ctx.supabase
      .from('profiles')
      .select('id, full_name, email, branch, batch_year, cgpa, active_backlogs, placement_status, github_username, leetcode_username')
      .eq('role', 'student')
      .order('cgpa', { ascending: false }),
    ctx.supabase
      .from('student_skills')
      .select(
        `
        id, student_id, status, proficiency_score,
        taxonomy:skills_taxonomy(slug, name, esco_code, onet_code, nsqf_level),
        evidence:skill_evidence(id, source_type, title, source_url, evidence_date, verifier_name, is_valid)
      `
      ),
    ctx.supabase.from('skills_taxonomy').select('slug, name, category').order('name'),
    ctx.supabase.from('drives').select('id, title, drive_date, status').order('drive_date'),
    ctx.supabase.from('drive_applications').select('drive_id, student_id, stage'),
  ]);

  const skillsByStudent = new Map<
    string,
    Array<{
      slug: string;
      name: string;
      esco_code: string;
      onet_code: string;
      nsqf_level: number;
      proficiency_score: number;
      status: SkillStatus;
      evidence: EvidenceRecord[];
    }>
  >();

  for (const row of skillsRes.data ?? []) {
    const tax = Array.isArray(row.taxonomy) ? row.taxonomy[0] : row.taxonomy;
    const slug = String(tax?.slug || '').toLowerCase();
    if (!slug) continue;
    const evidence = (row.evidence ?? []) as EvidenceRecord[];
    const evaluated = evaluateSkillStatus({
      currentStatus: row.status as SkillStatus,
      evidenceRecords: evidence,
    });
    if (evaluated.status !== 'verified') continue;

    const list = skillsByStudent.get(row.student_id) ?? [];
    list.push({
      slug,
      name: tax?.name ?? slug,
      esco_code: tax?.esco_code ?? 'ESCO',
      onet_code: tax?.onet_code ?? '15-1252.00',
      nsqf_level: tax?.nsqf_level ?? 5,
      proficiency_score: row.proficiency_score,
      status: evaluated.status,
      evidence: evidence.filter((e) => e.is_valid !== false),
    });
    skillsByStudent.set(row.student_id, list);
  }

  const appByStudent = new Map<string, string>();
  for (const app of appsRes.data ?? []) {
    appByStudent.set(`${app.drive_id}:${app.student_id}`, app.stage);
  }

  const candidates = (studentsRes.data ?? [])
    .filter((s) => Number(s.cgpa) >= minCgpa)
    .filter((s) => (!branchFilter || branchFilter === 'ALL' ? true : s.branch.toUpperCase() === branchFilter))
    .map((stu) => {
      const verifiedSkills = skillsByStudent.get(stu.id) ?? [];
      const verifiedSlugs = new Set(verifiedSkills.map((v) => v.slug));

      const matchedRequested = requestedSkills.filter((req) => verifiedSlugs.has(req));
      const missingRequested = requestedSkills.filter((req) => !verifiedSlugs.has(req));

      const matchReasonCodes: Array<{ code: string; detail: string; passed: boolean }> = [
        {
          code: 'DPDP_CONSENT_VERIFIED',
          detail: 'Active recruiter_visibility consent confirmed via DB RLS.',
          passed: true,
        },
        {
          code: 'ACADEMIC_CGPA_CHECK',
          detail: `CGPA ${Number(stu.cgpa).toFixed(2)} (${stu.active_backlogs} active backlogs)`,
          passed: Number(stu.cgpa) >= minCgpa,
        },
      ];

      for (const req of requestedSkills) {
        const matchedSkill = verifiedSkills.find((v) => v.slug === req);
        if (matchedSkill) {
          matchReasonCodes.push({
            code: `VERIFIED_${req.toUpperCase()}`,
            detail: `${matchedSkill.name} verified (${matchedSkill.evidence.length} proof artifact(s), ${matchedSkill.esco_code})`,
            passed: true,
          });
        } else {
          matchReasonCodes.push({
            code: `UNVERIFIED_${req.toUpperCase()}`,
            detail: `No fresh (<=365d) verified evidence for '${req}'`,
            passed: false,
          });
        }
      }

      return {
        ...stu,
        cgpa: Number(stu.cgpa),
        verified_skills: verifiedSkills,
        matched_requested_count: matchedRequested.length,
        missing_requested: missingRequested,
        matches_all_filters: missingRequested.length === 0,
        match_reason_codes: matchReasonCodes,
        drive_stages: Object.fromEntries(
          (drivesRes.data ?? []).map((d) => [d.id, appByStudent.get(`${d.id}:${stu.id}`) ?? null])
        ),
      };
    })
    .filter((c) => (requestedSkills.length > 0 ? c.matches_all_filters : true));

  await appendAuditLog(ctx.supabase, {
    tenant_id: ctx.profile.tenant_id,
    actor_id: ctx.profile.id,
    actor_role: ctx.profile.role,
    action: 'recruiter.candidates_searched',
    entity_type: 'profiles',
    entity_id: ctx.profile.tenant_id,
    payload_json: {
      requested_skills: requestedSkills,
      min_cgpa: minCgpa,
      branch: branchFilter || 'ALL',
      returned_count: candidates.length,
    },
  });

  return NextResponse.json({
    candidates,
    taxonomy: taxonomyRes.data ?? [],
    drives: drivesRes.data ?? [],
    recruiterCompany: ctx.profile.recruiter_company || 'Partner Recruiter',
  });
}
