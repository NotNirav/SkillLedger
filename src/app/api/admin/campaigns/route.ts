import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function GET() {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  const { data, error } = await ctx.supabase
    .from('mail_campaigns')
    .select('*')
    .order('sent_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ campaigns: data ?? [] });
}

export async function POST(request: Request) {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  try {
    const body = (await request.json()) as {
      subject?: string;
      templateName?: string;
      bodyPreview?: string;
      recipientCount?: number;
    };

    if (!body.subject?.trim() || !body.bodyPreview?.trim()) {
      return NextResponse.json({ error: 'subject and bodyPreview are required.' }, { status: 400 });
    }

    const deliveryMode = process.env.RESEND_API_KEY ? 'resend' : 'simulated';

    const { data: campaign, error } = await ctx.supabase
      .from('mail_campaigns')
      .insert({
        tenant_id: ctx.profile.tenant_id,
        subject: body.subject.trim(),
        template_name: body.templateName?.trim() || 'Campus Placement Invitation',
        body_preview: body.bodyPreview.trim(),
        recipient_count: body.recipientCount ?? 25,
        delivery_mode: deliveryMode,
        status: 'sent',
        sent_by: ctx.profile.id,
      })
      .select()
      .single();

    if (error || !campaign) {
      return NextResponse.json({ error: error?.message || 'Failed to send campaign.' }, { status: 400 });
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'campaign.dispatched',
      entity_type: 'mail_campaign',
      entity_id: campaign.id,
      payload_json: {
        subject: campaign.subject,
        delivery_mode: deliveryMode,
        recipient_count: campaign.recipient_count,
      },
    });

    return NextResponse.json({ ok: true, campaign });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Campaign dispatch failed.' },
      { status: 500 }
    );
  }
}
