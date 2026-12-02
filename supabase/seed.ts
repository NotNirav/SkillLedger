import { config } from 'dotenv';
config({ path: '.env.local' });

import { createClient } from '@supabase/supabase-js';
import {
  DEMO_DEFAULT_PASSWORD,
  DEMO_PERSONAS,
  TENANT_A_ID,
  TENANT_B_ID,
} from '../src/lib/demo-personas';
import { appendAuditLog, verifyAuditChain } from '../src/lib/engines/audit-chain';

async function seedTenantAuditGenesis(
  tenantId: string,
  officerEmail: string,
  events: Array<{ action: string; entity_type: string; entity_id: string; payload_json: Record<string, unknown> }>
) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  const client = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: authData, error: authErr } = await client.auth.signInWithPassword({
    email: officerEmail,
    password: DEMO_DEFAULT_PASSWORD,
  });
  if (authErr || !authData.user) {
    throw new Error(`Failed signing in ${officerEmail}: ${authErr?.message}`);
  }

  const { count } = await client
    .from('audit_logs')
    .select('id', { count: 'exact', head: true })
    .eq('tenant_id', tenantId);

  if ((count ?? 0) === 0) {
    for (const ev of events) {
      const { error } = await appendAuditLog(client, {
        tenant_id: tenantId,
        actor_id: authData.user.id,
        actor_role: 'tp_officer',
        action: ev.action,
        entity_type: ev.entity_type,
        entity_id: ev.entity_id,
        payload_json: ev.payload_json,
      });
      if (error) {
        throw new Error(`Failed appending audit log for ${tenantId}: ${error}`);
      }
    }
  }

  const verified = await verifyAuditChain(client, tenantId);
  if (!verified.valid) {
    throw new Error(`Audit chain verification failed for ${tenantId}: ${verified.reason}`);
  }

  console.log(
    `[audit-chain] ${tenantId}: verified ${verified.totalEntries} entries (latest=${verified.latestHash.slice(0, 12)}...)`
  );
}

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local');
  }

  console.log('Verifying all 7 seeded Supabase Auth personas...');
  for (const persona of DEMO_PERSONAS) {
    const client = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.signInWithPassword({
      email: persona.email,
      password: DEMO_DEFAULT_PASSWORD,
    });
    if (error || !data.user) {
      throw new Error(`Auth failed for ${persona.email}: ${error?.message}`);
    }
    const { data: profile, error: profErr } = await client
      .from('profiles')
      .select('id, full_name, role, tenant_id')
      .eq('id', data.user.id)
      .single();

    if (profErr || !profile) {
      throw new Error(`Profile RLS read failed for ${persona.email}: ${profErr?.message}`);
    }
    console.log(`  [auth OK] ${persona.key} -> ${profile.full_name} (${profile.role})`);
  }

  await seedTenantAuditGenesis(TENANT_A_ID, 'prof.deshmukh@vppcoe.edu.in', [
    {
      action: 'tenant.initialized',
      entity_type: 'tenant',
      entity_id: TENANT_A_ID,
      payload_json: { college: 'VPPCOE&VA', batch_year: 2027, dpdp_mode: 'enforced' },
    },
    {
      action: 'eligibility_rule.published',
      entity_type: 'eligibility_rule',
      entity_id: 'a1000000-0000-4000-8000-000000000002',
      payload_json: { drive: 'Razorpay SDE-1 Campus Drive 2027', version: 2, required_verified_skills: ['typescript', 'postgresql', 'docker'] },
    },
    {
      action: 'workshop.completed',
      entity_type: 'workshop_cohort',
      entity_id: '53000000-0000-4000-8000-000000000001',
      payload_json: { title: 'SQL Query & PostgreSQL RLS Intensive', pre_avg: 54.0, post_avg: 82.5, verified_gain: 14 },
    },
    {
      action: 'agent.proposal_staged',
      entity_type: 'agent_action_queue',
      entity_id: 'a2000000-0000-4000-8000-000000000001',
      payload_json: { agent: 'Industry Skill-Gap Profiler', proposal: 'Docker & Containerization Workshop', hitl_status: 'pending' },
    },
  ]);

  await seedTenantAuditGenesis(TENANT_B_ID, 'prof.mehta@partnertech.edu.in', [
    {
      action: 'tenant.initialized',
      entity_type: 'tenant',
      entity_id: TENANT_B_ID,
      payload_json: { college: 'Partner Tech Institute', batch_year: 2027, dpdp_mode: 'enforced' },
    },
  ]);

  console.log('Seed & verification complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
