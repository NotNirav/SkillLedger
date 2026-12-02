import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DEMO_DEFAULT_PASSWORD, DEMO_PERSONAS } from '@/lib/demo-personas';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { personaKey?: string };
    const persona = DEMO_PERSONAS.find((p) => p.key === body.personaKey);
    if (!persona) {
      return NextResponse.json({ error: 'Unknown demo persona key.' }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: persona.email,
      password: DEMO_DEFAULT_PASSWORD,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message || 'Failed to authenticate demo persona.' },
        { status: 401 }
      );
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('id, tenant_id, role, full_name, email')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profile) {
      await appendAuditLog(supabase, {
        tenant_id: profile.tenant_id,
        actor_id: profile.id,
        actor_role: profile.role,
        action: 'auth.persona_switch',
        entity_type: 'profile',
        entity_id: profile.id,
        payload_json: { persona_key: persona.key, email: persona.email },
      });
    }

    return NextResponse.json({
      ok: true,
      persona,
      profile,
      redirectPath: persona.redirectPath,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected authentication error.' },
      { status: 500 }
    );
  }
}
