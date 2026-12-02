import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';
import { runDriveAllocatorAgent } from '@/lib/agents/drive-allocator-agent';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function GET() {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  const { data, error } = await ctx.supabase
    .from('inbound_recruiter_emails')
    .select('*')
    .order('received_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ emails: data ?? [] });
}

export async function POST(request: Request) {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  try {
    const body = (await request.json()) as {
      companyName?: string;
      senderEmail?: string;
      subject?: string;
      bodyText?: string;
    };

    if (!body.companyName?.trim() || !body.bodyText?.trim()) {
      return NextResponse.json(
        { error: 'companyName and bodyText are required.' },
        { status: 400 }
      );
    }

    const { data: existingDrives } = await ctx.supabase
      .from('drives')
      .select('title, drive_date, slot_time')
      .eq('tenant_id', ctx.profile.tenant_id)
      .neq('status', 'cancelled');

    const agentRes = await runDriveAllocatorAgent({
      companyName: body.companyName.trim(),
      senderEmail: body.senderEmail?.trim() || 'hr@company.com',
      subject: body.subject?.trim() || `Campus Drive Confirmation - ${body.companyName.trim()}`,
      emailText: body.bodyText.trim(),
      existingDrives: existingDrives ?? [],
    });

    const { data: inboundRow, error: inErr } = await ctx.supabase
      .from('inbound_recruiter_emails')
      .insert({
        tenant_id: ctx.profile.tenant_id,
        company_name: body.companyName.trim(),
        sender_email: body.senderEmail?.trim() || 'hr@company.com',
        subject: body.subject?.trim() || `Campus Drive Confirmation - ${body.companyName.trim()}`,
        body_text: body.bodyText.trim(),
        parsed_proposal_json: agentRes.data,
        clash_detected: agentRes.data.clash_detected,
        status: 'parsed_to_hitl',
      })
      .select()
      .single();

    if (inErr) {
      return NextResponse.json({ error: inErr.message }, { status: 400 });
    }

    // Stage clash-free slot + draft eligibility rule into HITL Queue ONLY
    const { data: hitlItem } = await ctx.supabase
      .from('agent_action_queue')
      .insert({
        tenant_id: ctx.profile.tenant_id,
        agent_name: 'Drive Auto-Allocator',
        action_type: 'allocate_drive_slot',
        target_entity_type: 'inbound_recruiter_email',
        target_entity_id: inboundRow.id,
        title: `Confirm ${agentRes.data.clash_detected ? 'Clash-Resolved ' : ''}Slot for ${agentRes.data.company_name} (${agentRes.data.proposed_date})`,
        rationale: agentRes.data.explanation,
        contributing_factors: agentRes.data.contributing_factors,
        confidence_score: 0.92,
        payload_json: {
          company_name: agentRes.data.company_name,
          ctc_lpa: agentRes.data.ctc_lpa,
          proposed_date: agentRes.data.proposed_date,
          slot_time: agentRes.data.slot_time,
          venue: agentRes.data.venue,
          min_cgpa: agentRes.data.draft_eligibility_rule.min_cgpa,
          allowed_branches: agentRes.data.draft_eligibility_rule.allowed_branches,
          required_skills: agentRes.data.draft_eligibility_rule.required_verified_skills,
        },
        status: 'pending',
      })
      .select('id')
      .single();

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'drive_allocator.inbound_parsed_to_hitl',
      entity_type: 'agent_action_queue',
      entity_id: hitlItem?.id ?? inboundRow.id,
      payload_json: {
        company: agentRes.data.company_name,
        clash_detected: agentRes.data.clash_detected,
        proposed_date: agentRes.data.proposed_date,
        mode: agentRes.mode,
      },
    });

    return NextResponse.json({
      ok: true,
      email: inboundRow,
      proposal: agentRes.data,
      mode: agentRes.mode,
      hitlId: hitlItem?.id ?? null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Inbound parser failed.' },
      { status: 500 }
    );
  }
}
