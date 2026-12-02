import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';
import { ingestLeetCodeProfile } from '@/lib/ingestors/leetcode-ingestor';
import { evaluateSkillStatus, type EvidenceRecord, type SkillStatus } from '@/lib/engines/skill-engine';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { username?: string };
    const username = (body.username || ctx.profile.leetcode_username || 'rahul_sharma_dev').trim();

    if (username !== ctx.profile.leetcode_username) {
      await ctx.supabase
        .from('profiles')
        .update({ leetcode_username: username })
        .eq('id', ctx.profile.id);
    }

    const ingestResult = await ingestLeetCodeProfile({
      supabase: ctx.supabase,
      studentId: ctx.profile.id,
      username,
    });

    if (!ingestResult.allowed || !ingestResult.stats) {
      await appendAuditLog(ctx.supabase, {
        tenant_id: ctx.profile.tenant_id,
        actor_id: ctx.profile.id,
        actor_role: ctx.profile.role,
        action: 'ingest.leetcode_blocked_dpdp',
        entity_type: 'consent_records',
        entity_id: ctx.profile.id,
        payload_json: { username, reason: ingestResult.blockedReason },
      });
      return NextResponse.json({ error: ingestResult.blockedReason }, { status: 403 });
    }

    const { data: dsaTax } = await ctx.supabase
      .from('skills_taxonomy')
      .select('id')
      .eq('slug', 'dsa')
      .single();

    if (dsaTax) {
      let { data: skillRow } = await ctx.supabase
        .from('student_skills')
        .select('id, status, proficiency_score')
        .eq('student_id', ctx.profile.id)
        .eq('taxonomy_id', dsaTax.id)
        .maybeSingle();

      if (!skillRow) {
        const { data: inserted } = await ctx.supabase
          .from('student_skills')
          .insert({
            tenant_id: ctx.profile.tenant_id,
            student_id: ctx.profile.id,
            taxonomy_id: dsaTax.id,
            status: 'observed',
            proficiency_score: ingestResult.proficiencyHint,
          })
          .select('id, status, proficiency_score')
          .single();
        skillRow = inserted;
      }

      if (skillRow) {
        await ctx.supabase.from('skill_evidence').insert({
          tenant_id: ctx.profile.tenant_id,
          student_id: ctx.profile.id,
          student_skill_id: skillRow.id,
          source_type: 'leetcode_stats',
          title: `LeetCode Sync (${username}): ${ingestResult.stats.totalSolved} Solved (E:${ingestResult.stats.easy} M:${ingestResult.stats.medium} H:${ingestResult.stats.hard})`,
          source_url: `https://leetcode.com/${username}`,
          evidence_date: new Date().toISOString(),
          metadata_json: ingestResult.stats,
          verifier_name: 'LeetCode GraphQL Ingestor',
          is_valid: true,
        });

        const { data: allEv } = await ctx.supabase
          .from('skill_evidence')
          .select('id, source_type, title, source_url, evidence_date, verifier_name, is_valid')
          .eq('student_skill_id', skillRow.id);

        const evaluated = evaluateSkillStatus({
          currentStatus: skillRow.status as SkillStatus,
          evidenceRecords: (allEv ?? []) as EvidenceRecord[],
        });

        await ctx.supabase
          .from('student_skills')
          .update({
            status: evaluated.status,
            proficiency_score: Math.max(skillRow.proficiency_score, ingestResult.proficiencyHint),
            confidence_rationale: evaluated.reason,
            last_verified_at: evaluated.lastVerifiedAt,
            expires_at: evaluated.expiresAt,
            updated_at: new Date().toISOString(),
          })
          .eq('id', skillRow.id);
      }
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'ingest.leetcode_completed',
      entity_type: 'profile',
      entity_id: ctx.profile.id,
      payload_json: {
        username,
        source_mode: ingestResult.sourceMode,
        total_solved: ingestResult.stats.totalSolved,
      },
    });

    return NextResponse.json({ ok: true, ...ingestResult });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'LeetCode ingestion error' },
      { status: 500 }
    );
  }
}
