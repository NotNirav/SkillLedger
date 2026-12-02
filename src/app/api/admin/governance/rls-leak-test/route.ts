import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/admin-auth';
import { TENANT_A_ID, TENANT_B_ID } from '@/lib/demo-personas';
import { appendAuditLog } from '@/lib/engines/audit-chain';

export async function POST() {
  const { ctx, response } = await requireAdminContext();
  if (!ctx) return response!;

  const isUniversityAdmin = ctx.profile.role === 'university_admin';
  const targetOtherTenant =
    ctx.profile.tenant_id === TENANT_A_ID ? TENANT_B_ID : TENANT_A_ID;

  const tables = [
    'profiles',
    'student_skills',
    'skill_evidence',
    'drives',
    'agent_action_queue',
    'audit_logs',
  ] as const;

  const checks: Array<{
    table: string;
    leakedRows: number;
    status: 'PASS_ISOLATED' | 'ROLLUP_AUTHORIZED' | 'LEAK_DETECTED';
  }> = [];

  for (const table of tables) {
    const { data } = await ctx.supabase
      .from(table)
      .select('id')
      .eq('tenant_id', targetOtherTenant);

    const count = (data ?? []).length;
    checks.push({
      table,
      leakedRows: count,
      status: isUniversityAdmin
        ? 'ROLLUP_AUTHORIZED'
        : count === 0
          ? 'PASS_ISOLATED'
          : 'LEAK_DETECTED',
    });
  }

  // Also test cross-tenant RPC hash probe (strictly isolated even for single-tenant JWT)
  const { data: crossHash } = await ctx.supabase.rpc('get_latest_audit_hash', {
    p_tenant_id: targetOtherTenant,
  });

  // Also verify append-only immutability on own audit_logs
  const { data: ownAudit } = await ctx.supabase
    .from('audit_logs')
    .select('id')
    .eq('tenant_id', ctx.profile.tenant_id)
    .limit(1);

  let auditDeleteBlocked = true;
  if (ownAudit && ownAudit.length > 0) {
    const { data: delAttempt } = await ctx.supabase
      .from('audit_logs')
      .delete()
      .eq('id', ownAudit[0].id)
      .select('id');
    auditDeleteBlocked = (delAttempt ?? []).length === 0;
  }

  const totalLeaks = isUniversityAdmin
    ? 0
    : checks.reduce((sum, c) => sum + c.leakedRows, 0);

  await appendAuditLog(ctx.supabase, {
    tenant_id: ctx.profile.tenant_id,
    actor_id: ctx.profile.id,
    actor_role: ctx.profile.role,
    action: 'governance.rls_leak_test_executed',
    entity_type: 'tenant',
    entity_id: targetOtherTenant,
    payload_json: {
      total_leaks: totalLeaks,
      cross_tenant_rpc_blocked: crossHash === null,
      audit_delete_blocked: auditDeleteBlocked,
    },
  });

  return NextResponse.json({
    testedByRole: ctx.profile.role,
    callerTenantId: ctx.profile.tenant_id,
    probedTenantId: targetOtherTenant,
    universityRollupMode: isUniversityAdmin,
    totalLeaks,
    crossTenantRpcBlocked: crossHash === null,
    auditImmutabilityEnforced: auditDeleteBlocked,
    overallPassed: totalLeaks === 0 && crossHash === null && auditDeleteBlocked,
    checks,
  });
}
