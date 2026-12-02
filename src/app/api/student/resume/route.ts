import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';
import { evaluateSkillStatus, type EvidenceRecord, type SkillStatus } from '@/lib/engines/skill-engine';
import { generateStudentResumePdf } from '@/lib/exports/resume-generator';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [skillsRes, attemptsRes] = await Promise.all([
    ctx.supabase
      .from('student_skills')
      .select(
        `
        id, status, proficiency_score,
        taxonomy:skills_taxonomy(name, category, esco_code, onet_code, nsqf_level),
        evidence:skill_evidence(id, source_type, title, source_url, evidence_date, verifier_name, is_valid)
      `
      )
      .eq('student_id', ctx.profile.id),
    ctx.supabase
      .from('mock_drive_attempts')
      .select('target_role, total_score, completed_at')
      .eq('student_id', ctx.profile.id)
      .eq('status', 'completed')
      .order('completed_at', { ascending: false })
      .limit(3),
  ]);

  const verifiedSkills = (skillsRes.data ?? [])
    .filter((row) => {
      const ev = (row.evidence ?? []) as EvidenceRecord[];
      return (
        evaluateSkillStatus({
          currentStatus: row.status as SkillStatus,
          evidenceRecords: ev,
        }).status === 'verified'
      );
    })
    .map((row) => {
      const tax = Array.isArray(row.taxonomy) ? row.taxonomy[0] : row.taxonomy;
      const ev = (row.evidence ?? []) as Array<{
        title: string;
        source_type: string;
        source_url?: string | null;
        evidence_date: string;
      }>;
      return {
        name: tax?.name ?? 'Skill',
        category: tax?.category ?? 'Engineering',
        esco_code: tax?.esco_code ?? 'ESCO',
        onet_code: tax?.onet_code ?? '15-1252.00',
        nsqf_level: tax?.nsqf_level ?? 5,
        proficiency_score: row.proficiency_score,
        evidence: ev,
      };
    });

  const pdfBytes = generateStudentResumePdf({
    fullName: ctx.profile.full_name,
    email: ctx.profile.email,
    collegeName: ctx.profile.tenant?.name ?? 'VPPCOE&VA',
    branch: ctx.profile.branch,
    batchYear: ctx.profile.batch_year,
    cgpa: Number(ctx.profile.cgpa),
    activeBacklogs: ctx.profile.active_backlogs,
    githubUsername: ctx.profile.github_username,
    leetcodeUsername: ctx.profile.leetcode_username,
    verifiedSkills,
    mockScores: (attemptsRes.data ?? []).map((a) => ({
      targetRole: a.target_role,
      totalScore: Number(a.total_score),
      completedAt: a.completed_at ?? new Date().toISOString(),
    })),
  });

  await appendAuditLog(ctx.supabase, {
    tenant_id: ctx.profile.tenant_id,
    actor_id: ctx.profile.id,
    actor_role: ctx.profile.role,
    action: 'resume.generated_pdf',
    entity_type: 'profile',
    entity_id: ctx.profile.id,
    payload_json: { verified_skill_count: verifiedSkills.length },
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="SkillLedger-${ctx.profile.full_name.replace(/\s+/g, '-')}-Verified-Resume.pdf"`,
    },
  });
}
