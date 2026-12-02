import { NextResponse } from 'next/server';
import { requireRecruiterContext } from '@/lib/recruiter-auth';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function GET() {
  const { ctx, response } = await requireRecruiterContext();
  if (!ctx) return response!;

  const [jdsRes, companiesRes, taxRes] = await Promise.all([
    ctx.supabase
      .from('job_descriptions')
      .select('*, company:companies(id, name, industry, tier)')
      .order('created_at', { ascending: false }),
    ctx.supabase.from('companies').select('id, name').order('name'),
    ctx.supabase.from('skills_taxonomy').select('slug, name').order('name'),
  ]);

  return NextResponse.json({
    jds: jdsRes.data ?? [],
    companies: companiesRes.data ?? [],
    taxonomy: taxRes.data ?? [],
  });
}

export async function POST(request: Request) {
  const { ctx, response } = await requireRecruiterContext();
  if (!ctx) return response!;

  try {
    const body = (await request.json()) as {
      companyId?: string;
      title?: string;
      ctcLpa?: number;
      location?: string;
      minCgpa?: number;
      description?: string;
    };

    if (!body.title?.trim() || !body.description?.trim()) {
      return NextResponse.json(
        { error: 'title and description are required.' },
        { status: 400 }
      );
    }

    let companyId = body.companyId;
    if (!companyId) {
      const { data: comp } = await ctx.supabase
        .from('companies')
        .select('id')
        .ilike('name', `%${ctx.profile.recruiter_company || 'Razorpay'}%`)
        .limit(1)
        .maybeSingle();
      companyId = comp?.id;
    }

    if (!companyId) {
      return NextResponse.json({ error: 'Company record not found.' }, { status: 400 });
    }

    // Parse required ESCO/O*NET skill slugs directly from JD description
    const { data: taxRows } = await ctx.supabase.from('skills_taxonomy').select('slug, name');
    const lowerDesc = `${body.title} ${body.description}`.toLowerCase();
    const extractedSkills = (taxRows ?? [])
      .filter(
        (t) =>
          lowerDesc.includes(t.slug.toLowerCase()) ||
          lowerDesc.includes(t.name.toLowerCase())
      )
      .map((t) => t.slug);

    const requiredSkills = extractedSkills.length > 0 ? extractedSkills : ['typescript', 'sql'];

    const { data: jd, error } = await ctx.supabase
      .from('job_descriptions')
      .insert({
        tenant_id: ctx.profile.tenant_id,
        company_id: companyId,
        title: body.title.trim(),
        ctc_lpa: Number(body.ctcLpa || 12),
        location: body.location?.trim() || 'Bengaluru / Mumbai',
        required_skills_json: requiredSkills,
        preferred_skills_json: ['git', 'rest-api'],
        min_cgpa: Number(body.minCgpa || 7.5),
        description: body.description.trim(),
        is_active: true,
      })
      .select('*, company:companies(id, name, industry, tier)')
      .single();

    if (error || !jd) {
      return NextResponse.json({ error: error?.message || 'Failed to publish JD.' }, { status: 400 });
    }

    await appendAuditLog(ctx.supabase, {
      tenant_id: ctx.profile.tenant_id,
      actor_id: ctx.profile.id,
      actor_role: ctx.profile.role,
      action: 'recruiter.jd_ingested',
      entity_type: 'job_description',
      entity_id: jd.id,
      payload_json: { title: jd.title, parsed_skills: requiredSkills },
    });

    return NextResponse.json({ ok: true, jd, parsedSkills: requiredSkills });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'JD ingestion error' },
      { status: 500 }
    );
  }
}
