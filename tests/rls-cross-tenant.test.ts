import { describe, it, expect } from 'vitest';
import { config } from 'dotenv';
config({ path: '.env.local' });
import { createClient } from '@supabase/supabase-js';
import {
  DEMO_DEFAULT_PASSWORD,
  TENANT_A_ID,
  TENANT_B_ID,
} from '@/lib/demo-personas';
import { verifyAuditChain } from '@/lib/engines/audit-chain';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

function makeAnonClient() {
  return createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

describe('Live PostgreSQL Multi-Tenant RLS & DPDP Isolation Tests', () => {
  it('blocks Tenant A T&P Officer from reading or mutating any Tenant B records across 6 core tables', async () => {
    const client = makeAnonClient();
    const { error: authErr } = await client.auth.signInWithPassword({
      email: 'prof.deshmukh@vppcoe.edu.in',
      password: DEMO_DEFAULT_PASSWORD,
    });
    expect(authErr).toBeNull();

    const tables = [
      'profiles',
      'student_skills',
      'skill_evidence',
      'drives',
      'agent_action_queue',
      'audit_logs',
    ] as const;

    for (const table of tables) {
      const { data, error } = await client
        .from(table)
        .select('id')
        .eq('tenant_id', TENANT_B_ID);

      expect(error).toBeNull();
      expect(data ?? []).toHaveLength(0);
    }

    // Attempt cross-tenant update on Tenant B student Aarav Patel
    const { data: mutated } = await client
      .from('profiles')
      .update({ full_name: 'Cross-Tenant Tamper' })
      .eq('id', '00000000-0000-4000-8000-000000000006')
      .select('id');
    expect(mutated ?? []).toHaveLength(0);

    // Attempt cross-tenant RPC audit hash probe
    const { data: crossHash } = await client.rpc('get_latest_audit_hash', {
      p_tenant_id: TENANT_B_ID,
    });
    expect(crossHash).toBeNull();

    // Verify Tenant A's live SHA-256 audit chain in PostgreSQL is intact
    const chainCheck = await verifyAuditChain(client, TENANT_A_ID);
    expect(chainCheck.valid).toBe(true);
    expect(chainCheck.totalEntries).toBeGreaterThanOrEqual(4);
  });

  it('prevents UPDATE or DELETE on append-only audit_logs', async () => {
    const client = makeAnonClient();
    await client.auth.signInWithPassword({
      email: 'prof.deshmukh@vppcoe.edu.in',
      password: DEMO_DEFAULT_PASSWORD,
    });

    const { data: logs } = await client
      .from('audit_logs')
      .select('id')
      .eq('tenant_id', TENANT_A_ID)
      .limit(1);
    expect(logs?.length).toBe(1);

    const targetId = logs![0].id;

    const { data: updated } = await client
      .from('audit_logs')
      .update({ action: 'tampered' })
      .eq('id', targetId)
      .select('id');
    expect(updated ?? []).toHaveLength(0);

    const { data: deleted } = await client
      .from('audit_logs')
      .delete()
      .eq('id', targetId)
      .select('id');
    expect(deleted ?? []).toHaveLength(0);
  });

  it('isolates student reads to own profile only and hides HITL queue', async () => {
    const client = makeAnonClient();
    const { data: auth } = await client.auth.signInWithPassword({
      email: 'rahul.sharma@vppcoe.edu.in',
      password: DEMO_DEFAULT_PASSWORD,
    });
    expect(auth.user).not.toBeNull();

    const { data: profiles } = await client.from('profiles').select('id, email');
    expect(profiles).toHaveLength(1);
    expect(profiles![0].email).toBe('rahul.sharma@vppcoe.edu.in');

    const { data: hitlRows } = await client.from('agent_action_queue').select('id');
    expect(hitlRows ?? []).toHaveLength(0);
  });

  it('enforces DPDP Act 2023 recruiter visibility consent and under-18 minor lock at DB RLS layer', async () => {
    const client = makeAnonClient();
    const { error: authErr } = await client.auth.signInWithPassword({
      email: 'priya.nair@razorpay.com',
      password: DEMO_DEFAULT_PASSWORD,
    });
    expect(authErr).toBeNull();

    const { data: visibleStudents, error } = await client
      .from('profiles')
      .select('id, email, tenant_id, is_minor');

    expect(error).toBeNull();
    const emails = (visibleStudents ?? []).map((s) => s.email);

    // Consenting adult Rahul IS visible
    expect(emails).toContain('rahul.sharma@vppcoe.edu.in');
    // Under-18 minor Ananya Desai (without parental consent) MUST BE HIDDEN by RLS
    expect(emails).not.toContain('ananya.desai@vppcoe.edu.in');
    // Revoked recruiter_visibility students MUST BE HIDDEN by RLS
    expect(emails).not.toContain('siddharth.more@vppcoe.edu.in');
    expect(emails).not.toContain('harsh.kale@vppcoe.edu.in');
    // Tenant B students MUST BE HIDDEN by RLS
    expect(emails).not.toContain('aarav.patel@partnertech.edu.in');
  });
});
