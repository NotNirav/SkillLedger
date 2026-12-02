import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [consentsRes, skillsRes, evidenceRes, attemptsRes, evalsRes] = await Promise.all([
    ctx.supabase.from('consent_records').select('*').eq('student_id', ctx.profile.id),
    ctx.supabase
      .from('student_skills')
      .select('*, taxonomy:skills_taxonomy(*)')
      .eq('student_id', ctx.profile.id),
    ctx.supabase.from('skill_evidence').select('*').eq('student_id', ctx.profile.id),
    ctx.supabase.from('mock_drive_attempts').select('*').eq('student_id', ctx.profile.id),
    ctx.supabase.from('eligibility_evaluations').select('*').eq('student_id', ctx.profile.id),
  ]);

  await appendAuditLog(ctx.supabase, {
    tenant_id: ctx.profile.tenant_id,
    actor_id: ctx.profile.id,
    actor_role: ctx.profile.role,
    action: 'dpdp.personal_data_exported',
    entity_type: 'profile',
    entity_id: ctx.profile.id,
    payload_json: { format: 'json' },
  });

  const exportBundle = {
    exported_at: new Date().toISOString(),
    dpdp_act_compliance: 'India Digital Personal Data Protection Act 2023 & Rules 2025',
    profile: ctx.profile,
    consent_records: consentsRes.data ?? [],
    skills: skillsRes.data ?? [],
    evidence: evidenceRes.data ?? [],
    mock_drive_attempts: attemptsRes.data ?? [],
    eligibility_evaluations: evalsRes.data ?? [],
  };

  return new NextResponse(JSON.stringify(exportBundle, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="skillledger-dpdp-export-${ctx.profile.full_name.replace(/\s+/g, '-')}.json"`,
    },
  });
}
