import { createHash } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';

export const GENESIS_HASH = '0'.repeat(64);

export interface AuditLogInput {
  tenant_id: string;
  actor_id: string | null;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string;
  payload_json?: Record<string, unknown>;
}

export interface StoredAuditLogEntry extends AuditLogInput {
  id: string;
  seq_no: number;
  prev_hash: string;
  entry_hash: string;
  created_at: string;
  payload_json: Record<string, unknown>;
}

export function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys
    .filter((k) => obj[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`)
    .join(',')}}`;
}

export function computeAuditHash(input: {
  tenant_id: string;
  actor_id: string | null;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string;
  payload_json: Record<string, unknown>;
  prev_hash: string;
}): string {
  const canonicalPayload = canonicalStringify({
    tenant_id: input.tenant_id,
    actor_id: input.actor_id,
    actor_role: input.actor_role,
    action: input.action,
    entity_type: input.entity_type,
    entity_id: input.entity_id,
    payload_json: input.payload_json ?? {},
    prev_hash: input.prev_hash,
  });

  return createHash('sha256').update(canonicalPayload).digest('hex');
}

export interface AuditChainVerificationResult {
  valid: boolean;
  totalEntries: number;
  brokenAtSeqNo: number | null;
  reason: string;
  latestHash: string;
}

export function verifyAuditChainEntries(
  entries: Array<{
    seq_no: number;
    tenant_id: string;
    actor_id: string | null;
    actor_role: string;
    action: string;
    entity_type: string;
    entity_id: string;
    payload_json: Record<string, unknown>;
    prev_hash: string;
    entry_hash: string;
  }>
): AuditChainVerificationResult {
  if (entries.length === 0) {
    return {
      valid: true,
      totalEntries: 0,
      brokenAtSeqNo: null,
      reason: 'No audit entries recorded yet for this tenant.',
      latestHash: GENESIS_HASH,
    };
  }

  const sorted = [...entries].sort((a, b) => a.seq_no - b.seq_no);
  let expectedPrev = GENESIS_HASH;

  for (const entry of sorted) {
    if (entry.prev_hash !== expectedPrev) {
      return {
        valid: false,
        totalEntries: sorted.length,
        brokenAtSeqNo: entry.seq_no,
        reason: `Chain break at seq #${entry.seq_no}: expected prev_hash ${expectedPrev.slice(0, 12)}..., got ${entry.prev_hash.slice(0, 12)}...`,
        latestHash: sorted[sorted.length - 1].entry_hash,
      };
    }

    const recomputed = computeAuditHash({
      tenant_id: entry.tenant_id,
      actor_id: entry.actor_id,
      actor_role: entry.actor_role,
      action: entry.action,
      entity_type: entry.entity_type,
      entity_id: entry.entity_id,
      payload_json: entry.payload_json ?? {},
      prev_hash: entry.prev_hash,
    });

    if (recomputed !== entry.entry_hash) {
      return {
        valid: false,
        totalEntries: sorted.length,
        brokenAtSeqNo: entry.seq_no,
        reason: `Payload hash mismatch at seq #${entry.seq_no}: possible tampering detected.`,
        latestHash: sorted[sorted.length - 1].entry_hash,
      };
    }

    expectedPrev = entry.entry_hash;
  }

  return {
    valid: true,
    totalEntries: sorted.length,
    brokenAtSeqNo: null,
    reason: `All ${sorted.length} SHA-256 hash-chained audit records verified intact.`,
    latestHash: expectedPrev,
  };
}

export async function appendAuditLog(
  supabase: SupabaseClient,
  input: AuditLogInput
): Promise<{ entry: StoredAuditLogEntry | null; error: string | null }> {
  let prevHash = GENESIS_HASH;

  const { data: rpcHash } = await supabase.rpc('get_latest_audit_hash', {
    p_tenant_id: input.tenant_id,
  });

  if (typeof rpcHash === 'string' && rpcHash.length === 64) {
    prevHash = rpcHash;
  } else {
    const { data: latestRows } = await supabase
      .from('audit_logs')
      .select('entry_hash')
      .eq('tenant_id', input.tenant_id)
      .order('seq_no', { ascending: false })
      .limit(1);
    if (latestRows && latestRows.length > 0 && latestRows[0].entry_hash) {
      prevHash = latestRows[0].entry_hash;
    }
  }

  const payload = input.payload_json ?? {};
  const entryHash = computeAuditHash({
    tenant_id: input.tenant_id,
    actor_id: input.actor_id,
    actor_role: input.actor_role,
    action: input.action,
    entity_type: input.entity_type,
    entity_id: input.entity_id,
    payload_json: payload,
    prev_hash: prevHash,
  });

  const { data, error } = await supabase
    .from('audit_logs')
    .insert({
      tenant_id: input.tenant_id,
      actor_id: input.actor_id,
      actor_role: input.actor_role,
      action: input.action,
      entity_type: input.entity_type,
      entity_id: input.entity_id,
      payload_json: payload,
      prev_hash: prevHash,
      entry_hash: entryHash,
    })
    .select()
    .single();

  if (error) {
    return { entry: null, error: error.message };
  }

  return { entry: data as StoredAuditLogEntry, error: null };
}

export async function verifyAuditChain(
  supabase: SupabaseClient,
  tenantId: string
): Promise<AuditChainVerificationResult> {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('seq_no, tenant_id, actor_id, actor_role, action, entity_type, entity_id, payload_json, prev_hash, entry_hash')
    .eq('tenant_id', tenantId)
    .order('seq_no', { ascending: true });

  if (error) {
    return {
      valid: false,
      totalEntries: 0,
      brokenAtSeqNo: null,
      reason: `Failed to load audit chain: ${error.message}`,
      latestHash: GENESIS_HASH,
    };
  }

  return verifyAuditChainEntries((data ?? []) as StoredAuditLogEntry[]);
}
