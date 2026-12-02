import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      kind?: 'hitl_action' | 'appeal';
      decision?: 'approved' | 'overridden' | 'rejected';
      reviewerNotes?: string;
    };

    if (!body.kind || !body.decision) {
      return NextResponse.json({ error: 'kind and decision are required.' }, { status: 400 });
    }

    const now = new Date().toISOString();

    if (body.kind === 'appeal') {
      const appealStatus = body.decision === 'rejected' ? 'rejected' : 'approved';
      const { data: appeal, error } = await ctx.supabase
        .from('eligibility_appeals')
        .update({
          status: appealStatus,
          reviewer_id: ctx.profile.id,
          reviewer_notes: body.reviewerNotes?.trim() || `Officer ${appealStatus} appeal.`,
          reviewed_at: now,
        })
        .eq('id', id)
        .select()
        .single();

      if (error || !appeal) {
        return NextResponse.json({ error: error?.message || 'Appeal not found.' }, { status: 404 });
      }

      if (appealStatus === 'approved') {
        await ctx.supabase
          .from('eligibility_evaluations')
          .update({
            eligible: true,
            summary_explanation: `Officer Appeal Override Approved: ${body.reviewerNotes?.trim() || appeal.reason}`,
          })
          .eq('id', appeal.evaluation_id);
      }

      await appendAuditLog(ctx.supabase, {
        tenant_id: ctx.profile.tenant_id,
        actor_id: ctx.profile.id,
        actor_role: ctx.profile.role,
        action: `hitl.appeal_${appealStatus}`,
        entity_type: 'eligibility_appeal',
        entity_id: id,
        payload_json: {
          student_id: appeal.student_id,
          drive_id: appeal.drive_id,
          notes: body.reviewerNotes ?? '',
        },
      });

      return NextResponse.json({ ok: true, appeal });
    }

    // HITL Agent Action Queue Decision
    const { data: item, error: fetchErr } = await ctx.supabase
      .from('agent_action_queue')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr || !item) {
      return NextResponse.json({ error: 'HITL queue item not found.' }, { status: 404 });
    }

    const { data: updatedItem, error: updErr } = await ctx.supabase
      .from('agent_action_queue')
      .update({
        status: body.decision,
        reviewer_id: ctx.profile.id,
        reviewer_notes: body.reviewerNotes?.trim() || `Human officer ${body.decision} proposal.`,
        reviewed_at: now,
      })
      .eq('id', id)
      .select()
      .single();

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 400 });
    }

    // Execute deterministic mutation ONLY when officer Approved or Overridden
    if (body.decision === 'approved' || body.decision === 'overridden') {
      const payload = (item.payload_json ?? {}) as Record<string, unknown>;

      if (item.action_type === 'flag_at_risk' && typeof payload.student_id === 'string') {
        await ctx.supabase
          .from('profiles')
          .update({
            at_risk_flag: true,
            at_risk_reason: item.rationale,
            at_risk_approved_by: ctx.profile.id,
            at_risk_approved_at: now,
          })
          .eq('id', payload.student_id);
      } else if (
        item.action_type === 'propose_shortlist' &&
        typeof payload.drive_id === 'string' &&
        typeof payload.student_id === 'string'
      ) {
        await ctx.supabase.from('drive_applications').upsert(
          {
            tenant_id: ctx.profile.tenant_id,
            drive_id: payload.drive_id,
            student_id: payload.student_id,
            stage: 'shortlisted',
            shortlist_approved_by: ctx.profile.id,
            feedback_notes: 'Shortlist confirmed via T&P Officer HITL approval.',
            updated_at: now,
          },
          { onConflict: 'drive_id,student_id' }
        );
      } else if (item.action_type === 'allocate_drive_slot') {
        const companyName = String(payload.company_name || 'Partner Company');
        const { data: comp } = await ctx.supabase
          .from('companies')
          .insert({
            tenant_id: ctx.profile.tenant_id,
            name: companyName,
            industry: 'Technology',
            tier: 'Product',
            hr_email: `campus@${companyName.toLowerCase().replace(/[^a-z0-9]+/g, '')}.com`,
            hr_contact_name: 'Campus Hiring Lead',
            package_lpa: Number(payload.ctc_lpa || 12),
          })
          .select('id')
          .single();

        if (comp) {
          const { data: newDrive } = await ctx.supabase
            .from('drives')
            .insert({
              tenant_id: ctx.profile.tenant_id,
              company_id: comp.id,
              title: `${companyName} Campus Drive`,
              drive_date: String(payload.proposed_date || new Date(Date.now() + 21 * 86400_000).toISOString().slice(0, 10)),
              slot_time: String(payload.slot_time || '10:00 AM - 04:30 PM'),
              venue_or_mode: String(payload.venue || 'VPPCOE Placement Auditorium'),
              status: 'open',
              created_by: ctx.profile.id,
            })
            .select('id')
            .single();

          if (newDrive) {
            await ctx.supabase.from('eligibility_rules').insert({
              tenant_id: ctx.profile.tenant_id,
              drive_id: newDrive.id,
              version: 1,
              rule_json: {
                min_cgpa: Number(payload.min_cgpa || 7.5),
                max_backlogs: 0,
                allowed_branches: Array.isArray(payload.allowed_branches)
                  ? payload.allowed_branches
                  : ['COMPS', 'IT', 'AIDS'],
                required_verified_skills: Array.isArray(payload.required_skills)
                  ? payload.required_skills
                  : ['typescript'],
                min_mock_score: 0,
                max_existing_offers: 1,
              },
              created_by: ctx.profile.id,
            });
          }
        }
      } else if (item.action_type === 'propose_workshop') {
        const slug = String(payload.skill_slug || 'docker');
        await ctx.supabase.from('workshop_cohorts').insert({
          tenant_id: ctx.profile.tenant_id,
          title: item.title.replace(/^Approve\s+/i, ''),
          skill_slug: slug,
          conducted_date: new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10),
          participants_count: Number(payload.expected_uplift_students || 15),
          pre_avg_score: 22.0,
          post_avg_score: 22.0,
          verified_gain_count: 0,
        });
      }
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: `hitl.${item.action_type}_${body.decision}`,
      entity_type: 'agent_action_queue',
      entity_id: id,
      payload_json: {
        agent_name: item.agent_name,
        decision: body.decision,
        notes: body.reviewerNotes ?? '',
      },
    });

    return NextResponse.json({ ok: true, item: updatedItem });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to process HITL decision.' },
      { status: 500 }
    );
  }
}
