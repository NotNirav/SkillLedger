import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';
import { evaluateSkillStatus, type EvidenceRecord, type SkillStatus } from '@/lib/engines/skill-engine';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [skillsRes, taxonomyRes, consentsRes, attemptsRes] = await Promise.all([
    ctx.supabase
      .from('student_skills')
      .select(
        `
        id, status, proficiency_score, confidence_rationale, last_verified_at, expires_at, updated_at,
        taxonomy:skills_taxonomy(id, slug, name, category, esco_uri, esco_code, onet_code, nsqf_level, description),
        evidence:skill_evidence(id, source_type, title, source_url, evidence_date, metadata_json, verifier_name, is_valid)
      `
      )
      .eq('student_id', ctx.profile.id)
      .order('updated_at', { ascending: false }),
    ctx.supabase.from('skills_taxonomy').select('*').order('category', { ascending: true }),
    ctx.supabase.from('consent_records').select('*').eq('student_id', ctx.profile.id),
    ctx.supabase
      .from('mock_drive_attempts')
      .select('id, target_role, status, aptitude_score, coding_score, interview_score, total_score, completed_at')
      .eq('student_id', ctx.profile.id)
      .order('started_at', { ascending: false })
      .limit(5),
  ]);

  const enrichedSkills = (skillsRes.data ?? []).map((row) => {
    const evidence = (row.evidence ?? []) as EvidenceRecord[];
    const evaluated = evaluateSkillStatus({
      currentStatus: row.status as SkillStatus,
      evidenceRecords: evidence,
    });
    return {
      ...row,
      effective_status: evaluated.status,
      status_reason: evaluated.reason,
      fresh_evidence_count: evaluated.freshEvidenceCount,
    };
  });

  return NextResponse.json({
    profile: ctx.profile,
    skills: enrichedSkills,
    taxonomy: taxonomyRes.data ?? [],
    consents: consentsRes.data ?? [],
    recentAttempts: attemptsRes.data ?? [],
  });
}
