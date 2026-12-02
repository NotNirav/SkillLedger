import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth-context';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [consentsRes, erasuresRes, evalsRes] = await Promise.all([
    ctx.supabase
      .from('consent_records')
      .select('*')
      .eq('student_id', ctx.profile.id)
      .order('purpose', { ascending: true }),
    ctx.supabase
      .from('data_erasure_requests')
      .select('*')
      .eq('student_id', ctx.profile.id)
      .order('requested_at', { ascending: false }),
    ctx.supabase
      .from('eligibility_evaluations')
      .select('id, drive_id, rule_version, eligible, summary_explanation, reason_codes_json, evaluated_at')
      .eq('student_id', ctx.profile.id)
      .order('evaluated_at', { ascending: false })
      .limit(5),
  ]);

  return NextResponse.json({
    profile: ctx.profile,
    consents: consentsRes.data ?? [],
    erasureRequests: erasuresRes.data ?? [],
    scoreExplainers: {
      skillVerificationRule:
        'Skills become Verified only with at least 1 valid proof artifact (GitHub repo, LeetCode stats, faculty lab, certificate, or mentor attestation) created within the last 365 days. Zero black-box AI scores or AI-code detectors are ever used.',
      minorProtectionActive: ctx.profile.is_minor && !ctx.profile.parental_consent_verified,
      recentDecisions: evalsRes.data ?? [],
    },
  });
}
