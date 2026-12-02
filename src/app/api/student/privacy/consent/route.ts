import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';
import { appendAuditLog } from '@/lib/engines/audit-chain';

const MINOR_PROTECTED_PURPOSES = new Set([
  'ai_profiling',
  'recruiter_visibility',
  'placement_analytics',
]);

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      purpose?:
        | 'github_ingestion'
        | 'leetcode_ingestion'
        | 'ai_profiling'
        | 'recruiter_visibility'
        | 'placement_analytics';
      status?: 'granted' | 'revoked';
      verifyParentalConsent?: boolean;
      guardianEmail?: string;
    };

    if (body.verifyParentalConsent) {
      const guardian = body.guardianEmail?.trim() || ctx.profile.parental_guardian_email;
      if (!guardian) {
        return NextResponse.json(
          { error: 'Guardian email is required to verify parental consent under DPDP Act 2023.' },
          { status: 400 }
        );
      }

      await ctx.supabase
        .from('profiles')
        .update({
          parental_consent_verified: true,
          parental_guardian_email: guardian,
          updated_at: new Date().toISOString(),
        })
        .eq('id', ctx.profile.id);

      await appendAuditLog(ctx.supabase, {
        tenant_id: ctx.profile.tenant_id,
        actor_id: ctx.profile.id,
        actor_role: ctx.profile.role,
        action: 'dpdp.parental_consent_verified',
        entity_type: 'profile',
        entity_id: ctx.profile.id,
        payload_json: { guardian_email: guardian },
      });

      return NextResponse.json({ ok: true, parental_consent_verified: true });
    }

    if (!body.purpose || !body.status) {
      return NextResponse.json({ error: 'purpose and status are required.' }, { status: 400 });
    }

    // Invariant 3.6: Under-18 minors without verified parental consent cannot enable profiling/analytics/recruiter visibility
    if (
      ctx.profile.is_minor &&
      !ctx.profile.parental_consent_verified &&
      body.status === 'granted' &&
      MINOR_PROTECTED_PURPOSES.has(body.purpose)
    ) {
      return NextResponse.json(
        {
          error:
            'DPDP Act 2023 Minor Protection: parental consent verification is required before enabling AI profiling, placement analytics, or recruiter visibility.',
        },
        { status: 403 }
      );
    }

    const now = new Date().toISOString();
    const { data: updated, error } = await ctx.supabase
      .from('consent_records')
      .upsert(
        {
          tenant_id: ctx.profile.tenant_id,
          student_id: ctx.profile.id,
          purpose: body.purpose,
          status: body.status,
          purpose_description: `DPDP purpose-limited consent for ${body.purpose.replace(/_/g, ' ')}`,
          granted_at: body.status === 'granted' ? now : null,
          revoked_at: body.status === 'revoked' ? now : null,
          updated_at: now,
        },
        { onConflict: 'student_id,purpose' }
      )
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: body.status === 'revoked' ? 'dpdp.consent_revoked' : 'dpdp.consent_granted',
      entity_type: 'consent_records',
      entity_id: updated.id,
      payload_json: { purpose: body.purpose, status: body.status },
    });

    return NextResponse.json({ ok: true, consent: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Consent update failed.' },
      { status: 500 }
    );
  }
}
