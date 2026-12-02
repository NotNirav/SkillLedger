import { describe, it, expect } from 'vitest';
import {
  GENESIS_HASH,
  computeAuditHash,
  verifyAuditChainEntries,
} from '@/lib/engines/audit-chain';

describe('Audit Chain — SHA-256 Append-Only Integrity Verification', () => {
  const tenantId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

  function buildValidChain() {
    const h1 = computeAuditHash({
      tenant_id: tenantId,
      actor_id: 'actor-1',
      actor_role: 'tp_officer',
      action: 'rule.published',
      entity_type: 'eligibility_rule',
      entity_id: 'rule-1',
      payload_json: { version: 1, min_cgpa: 7.5 },
      prev_hash: GENESIS_HASH,
    });

    const h2 = computeAuditHash({
      tenant_id: tenantId,
      actor_id: 'actor-1',
      actor_role: 'tp_officer',
      action: 'hitl.approved',
      entity_type: 'agent_action_queue',
      entity_id: 'hitl-1',
      payload_json: { decision: 'approved' },
      prev_hash: h1,
    });

    return [
      {
        seq_no: 1,
        tenant_id: tenantId,
        actor_id: 'actor-1',
        actor_role: 'tp_officer',
        action: 'rule.published',
        entity_type: 'eligibility_rule',
        entity_id: 'rule-1',
        payload_json: { min_cgpa: 7.5, version: 1 }, // intentionally reordered keys to verify canonical hashing
        prev_hash: GENESIS_HASH,
        entry_hash: h1,
      },
      {
        seq_no: 2,
        tenant_id: tenantId,
        actor_id: 'actor-1',
        actor_role: 'tp_officer',
        action: 'hitl.approved',
        entity_type: 'agent_action_queue',
        entity_id: 'hitl-1',
        payload_json: { decision: 'approved' },
        prev_hash: h1,
        entry_hash: h2,
      },
    ];
  }

  it('verifies an intact chain regardless of JSON key ordering', () => {
    const chain = buildValidChain();
    const res = verifyAuditChainEntries(chain);
    expect(res.valid).toBe(true);
    expect(res.totalEntries).toBe(2);
    expect(res.brokenAtSeqNo).toBeNull();
  });

  it('detects tampering when a historical payload is altered', () => {
    const chain = buildValidChain();
    chain[0].payload_json = { min_cgpa: 6.0, version: 1 };

    const res = verifyAuditChainEntries(chain);
    expect(res.valid).toBe(false);
    expect(res.brokenAtSeqNo).toBe(1);
    expect(res.reason).toContain('tampering');
  });

  it('detects chain breaks when prev_hash linkage is severed', () => {
    const chain = buildValidChain();
    chain[1].prev_hash = 'f'.repeat(64);

    const res = verifyAuditChainEntries(chain);
    expect(res.valid).toBe(false);
    expect(res.brokenAtSeqNo).toBe(2);
  });
});
