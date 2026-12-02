import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function GET() {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  const [drivesRes, companiesRes, jdsRes] = await Promise.all([
    ctx.supabase
      .from('drives')
      .select('*, company:companies(name, industry, package_lpa)')
      .order('drive_date', { ascending: true }),
    ctx.supabase.from('companies').select('*').order('name'),
    ctx.supabase.from('job_descriptions').select('*').eq('is_active', true),
  ]);

  return NextResponse.json({
    drives: drivesRes.data ?? [],
    companies: companiesRes.data ?? [],
    jds: jdsRes.data ?? [],
  });
}

export async function POST(request: Request) {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  try {
    const body = (await request.json()) as {
      companyId?: string;
      title?: string;
      driveDate?: string;
      slotTime?: string;
      venueOrMode?: string;
    };

    if (!body.companyId || !body.title?.trim() || !body.driveDate) {
      return NextResponse.json(
        { error: 'companyId, title, and driveDate are required.' },
        { status: 400 }
      );
    }

    const { data: clash } = await ctx.supabase
      .from('drives')
      .select('id, title')
      .eq('tenant_id', ctx.profile.tenant_id)
      .eq('drive_date', body.driveDate)
      .neq('status', 'cancelled')
      .maybeSingle();

    if (clash) {
      return NextResponse.json(
        { error: `Calendar clash detected: '${clash.title}' is already scheduled on ${body.driveDate}.` },
        { status: 409 }
      );
    }

    const { data: drive, error } = await ctx.supabase
      .from('drives')
      .insert({
        tenant_id: ctx.profile.tenant_id,
        company_id: body.companyId,
        title: body.title.trim(),
        drive_date: body.driveDate,
        slot_time: body.slotTime?.trim() || '10:00 AM - 04:30 PM',
        venue_or_mode: body.venueOrMode?.trim() || 'VPPCOE Placement Auditorium',
        status: 'open',
        created_by: ctx.profile.id,
      })
      .select()
      .single();

    if (error || !drive) {
      return NextResponse.json({ error: error?.message || 'Failed to schedule drive.' }, { status: 400 });
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'drive.scheduled',
      entity_type: 'drive',
      entity_id: drive.id,
      payload_json: { title: drive.title, drive_date: drive.drive_date },
    });

    return NextResponse.json({ ok: true, drive });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create drive.' },
      { status: 500 }
    );
  }
}
