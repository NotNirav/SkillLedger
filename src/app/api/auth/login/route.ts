import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getDefaultRedirectForRole } from '@/lib/auth-context';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = body.email?.trim();
    const password = body.password;
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error || !data.user) {
      return NextResponse.json({ error: error?.message || 'Invalid credentials.' }, { status: 401 });
    }

    const { data: profile, error: profErr } = await supabase
      .from('profiles')
      .select('id, tenant_id, role, full_name, email')
      .or(`id.eq.${data.user.id},auth_user_id.eq.${data.user.id}`)
      .maybeSingle();

    if (profErr || !profile) {
      return NextResponse.json({ error: 'User profile not found for this tenant.' }, { status: 404 });
    }

    await appendAuditLog(supabase, {
      tenant_id: profile.tenant_id,
      actor_id: profile.id,
      actor_role: profile.role,
      action: 'auth.login',
      entity_type: 'profile',
      entity_id: profile.id,
      payload_json: { email: profile.email },
    });

    return NextResponse.json({
      ok: true,
      profile,
      redirectPath: getDefaultRedirectForRole(profile.role),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Login error' },
      { status: 500 }
    );
  }
}
