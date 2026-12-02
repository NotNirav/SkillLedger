import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';
import { ingestGitHubProfile } from '@/lib/ingestors/github-ingestor';
import { runCompetencyProfilerAgent } from '@/lib/agents/competency-profiler-agent';
import { evaluateSkillStatus, type EvidenceRecord, type SkillStatus } from '@/lib/engines/skill-engine';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { username?: string };
    const username = (body.username || ctx.profile.github_username || 'octocat').trim();

    if (username !== ctx.profile.github_username) {
      await ctx.supabase
        .from('profiles')
        .update({ github_username: username })
        .eq('id', ctx.profile.id);
    }

    const ingestResult = await ingestGitHubProfile({
      supabase: ctx.supabase,
      studentId: ctx.profile.id,
      username,
    });

    if (!ingestResult.allowed) {
      await appendAuditLog(ctx.supabase, {
        tenant_id: ctx.profile.tenant_id,
        actor_id: ctx.profile.id,
        actor_role: ctx.profile.role,
        action: 'ingest.github_blocked_dpdp',
        entity_type: 'consent_records',
        entity_id: ctx.profile.id,
        payload_json: { username, reason: ingestResult.blockedReason },
      });
      return NextResponse.json({ error: ingestResult.blockedReason }, { status: 403 });
    }

    const { data: taxonomyRows } = await ctx.supabase
      .from('skills_taxonomy')
      .select('id, slug');

    const taxBySlug = new Map((taxonomyRows ?? []).map((t) => [t.slug, t.id]));

    const agentRes = await runCompetencyProfilerAgent({
      studentName: ctx.profile.full_name,
      allowedSlugs: [...taxBySlug.keys()],
      artifacts: ingestResult.repos.map((r) => ({
        title: r.name,
        description: r.description,
        slugs: r.mapped_skill_slugs,
        proficiencyHint: r.commit_coherence === 'steady_multi_week' ? 84 : 74,
        sourceType: 'github_repo',
      })),
    });

    const syncedSkills: Array<{ slug: string; status: string; title: string }> = [];

    for (const item of ingestResult.discoveredSkills) {
      const taxonomyId = taxBySlug.get(item.slug);
      if (!taxonomyId) continue;

      let { data: skillRow } = await ctx.supabase
        .from('student_skills')
        .select('id, status, proficiency_score')
        .eq('student_id', ctx.profile.id)
        .eq('taxonomy_id', taxonomyId)
        .maybeSingle();

      if (!skillRow) {
        const { data: created } = await ctx.supabase
          .from('student_skills')
          .insert({
            tenant_id: ctx.profile.tenant_id,
            student_id: ctx.profile.id,
            taxonomy_id: taxonomyId,
            status: 'observed',
            proficiency_score: item.proficiencyHint,
          })
          .select('id, status, proficiency_score')
          .single();
        skillRow = created;
      }

      if (!skillRow) continue;

      const { data: existingEv } = await ctx.supabase
        .from('skill_evidence')
        .select('id')
        .eq('student_skill_id', skillRow.id)
        .eq('title', item.evidenceTitle)
        .maybeSingle();

      if (!existingEv) {
        await ctx.supabase.from('skill_evidence').insert({
          tenant_id: ctx.profile.tenant_id,
          student_id: ctx.profile.id,
          student_skill_id: skillRow.id,
          source_type: 'github_repo',
          title: item.evidenceTitle,
          source_url: item.sourceUrl,
          evidence_date: item.evidenceDate,
          metadata_json: item.metadata,
          verifier_name: 'GitHub REST Ingestor',
          is_valid: true,
        });
      }

      const { data: allEv } = await ctx.supabase
        .from('skill_evidence')
        .select('id, source_type, title, source_url, evidence_date, verifier_name, is_valid')
        .eq('student_skill_id', skillRow.id);

      const evaluated = evaluateSkillStatus({
        currentStatus: skillRow.status as SkillStatus,
        evidenceRecords: (allEv ?? []) as EvidenceRecord[],
      });

      const agentScore =
        agentRes.data.mapped_skills.find((m) => m.slug === item.slug)?.proficiency_score ??
        item.proficiencyHint;

      await ctx.supabase
        .from('student_skills')
        .update({
          status: evaluated.status,
          proficiency_score: Math.max(skillRow.proficiency_score, agentScore),
          confidence_rationale: evaluated.reason,
          last_verified_at: evaluated.lastVerifiedAt,
          expires_at: evaluated.expiresAt,
          updated_at: new Date().toISOString(),
        })
        .eq('id', skillRow.id);

      syncedSkills.push({ slug: item.slug, status: evaluated.status, title: item.evidenceTitle });
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'ingest.github_completed',
      entity_type: 'profile',
      entity_id: ctx.profile.id,
      payload_json: {
        username,
        source_mode: ingestResult.sourceMode,
        repo_count: ingestResult.repos.length,
        synced_count: syncedSkills.length,
        agent_mode: agentRes.mode,
      },
    });

    return NextResponse.json({
      ok: true,
      username,
      sourceMode: ingestResult.sourceMode,
      repos: ingestResult.repos,
      syncedSkills,
      agentProfile: agentRes.data,
      agentMode: agentRes.mode,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'GitHub ingestion error' },
      { status: 500 }
    );
  }
}
