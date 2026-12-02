import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';
import {
  buildW3CVerifiableCredential,
  evaluateSkillStatus,
  type EvidenceRecord,
  type SkillStatus,
  type TaxonomyMapping,
} from '@/lib/engines/skill-engine';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const { data: skillRow, error } = await ctx.supabase
    .from('student_skills')
    .select(
      `
      id, status, proficiency_score,
      taxonomy:skills_taxonomy(slug, name, category, esco_uri, esco_code, onet_code, nsqf_level),
      evidence:skill_evidence(id, source_type, title, source_url, evidence_date, verifier_name, is_valid)
    `
    )
    .eq('id', id)
    .eq('student_id', ctx.profile.id)
    .maybeSingle();

  if (error || !skillRow) {
    return NextResponse.json({ error: 'Skill record not found.' }, { status: 404 });
  }

  const taxonomy = Array.isArray(skillRow.taxonomy)
    ? (skillRow.taxonomy[0] as TaxonomyMapping)
    : (skillRow.taxonomy as unknown as TaxonomyMapping);
  const evidence = (skillRow.evidence ?? []) as EvidenceRecord[];
  const evaluated = evaluateSkillStatus({
    currentStatus: skillRow.status as SkillStatus,
    evidenceRecords: evidence,
  });

  try {
    const vc = buildW3CVerifiableCredential({
      credentialId: skillRow.id,
      studentId: ctx.profile.id,
      studentName: ctx.profile.full_name,
      studentEmail: ctx.profile.email,
      tenantName: ctx.profile.tenant?.name ?? 'VPPCOE&VA',
      taxonomy,
      status: evaluated.status,
      proficiencyScore: skillRow.proficiency_score,
      evidenceRecords: evidence,
    });

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'skill.vc_exported',
      entity_type: 'student_skill',
      entity_id: skillRow.id,
      payload_json: { slug: taxonomy.slug, esco_code: taxonomy.esco_code },
    });

    return new NextResponse(JSON.stringify(vc, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/ld+json',
        'Content-Disposition': `attachment; filename="skillledger-vc-${taxonomy.slug}.jsonld"`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to issue verifiable credential.' },
      { status: 400 }
    );
  }
}
