import { createHash } from 'crypto';

export const SKILL_EXPIRY_DAYS = 365;

export type SkillStatus =
  | 'claimed'
  | 'observed'
  | 'evidence_linked'
  | 'verified'
  | 'expired';

export interface EvidenceRecord {
  id: string;
  source_type: string;
  title: string;
  source_url?: string | null;
  evidence_date: string | Date;
  verifier_name?: string | null;
  is_valid: boolean;
}

export interface TaxonomyMapping {
  slug: string;
  name: string;
  category: string;
  esco_uri: string;
  esco_code: string;
  onet_code: string;
  nsqf_level: number;
}

export const ALLOWED_TRANSITIONS: Record<SkillStatus, SkillStatus[]> = {
  claimed: ['observed', 'evidence_linked', 'verified'],
  observed: ['evidence_linked', 'verified', 'expired'],
  evidence_linked: ['verified', 'expired'],
  verified: ['expired', 'verified'],
  expired: ['evidence_linked', 'verified'],
};

export function ageInDays(dateInput: string | Date, referenceDate: Date = new Date()): number {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  return (referenceDate.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
}

export function isEvidenceFresh(evidenceDate: string | Date, referenceDate: Date = new Date()): boolean {
  return ageInDays(evidenceDate, referenceDate) <= SKILL_EXPIRY_DAYS;
}

export interface EvaluatedSkillState {
  status: SkillStatus;
  lastVerifiedAt: string | null;
  expiresAt: string | null;
  freshEvidenceCount: number;
  reason: string;
}

/**
 * Enforces the non-negotiable Domain Invariant 3.1 ("No Proof = Never Verified"):
 * - Never returns 'verified' unless >= 1 valid evidence record exists.
 * - Any skill whose newest valid proof is older than 365 days automatically becomes 'expired'.
 */
export function evaluateSkillStatus(params: {
  currentStatus?: SkillStatus;
  evidenceRecords: EvidenceRecord[];
  referenceDate?: Date;
}): EvaluatedSkillState {
  const referenceDate = params.referenceDate ?? new Date();
  const validRecords = params.evidenceRecords.filter((e) => e.is_valid !== false);

  if (validRecords.length === 0) {
    const fallbackStatus: SkillStatus =
      params.currentStatus === 'observed' ? 'observed' : 'claimed';
    return {
      status: fallbackStatus,
      lastVerifiedAt: null,
      expiresAt: null,
      freshEvidenceCount: 0,
      reason: 'No valid proof record attached. Attach GitHub, LeetCode, lab, or mentor proof to verify.',
    };
  }

  const sortedByNewest = [...validRecords].sort(
    (a, b) => new Date(b.evidence_date).getTime() - new Date(a.evidence_date).getTime()
  );

  const freshRecords = sortedByNewest.filter((r) => isEvidenceFresh(r.evidence_date, referenceDate));
  const newestDate = new Date(sortedByNewest[0].evidence_date);

  if (freshRecords.length === 0) {
    const expiredAt = new Date(newestDate.getTime() + SKILL_EXPIRY_DAYS * 86400_000);
    return {
      status: 'expired',
      lastVerifiedAt: newestDate.toISOString(),
      expiresAt: expiredAt.toISOString(),
      freshEvidenceCount: 0,
      reason: `Latest evidence is ${Math.floor(ageInDays(newestDate, referenceDate))} days old (> ${SKILL_EXPIRY_DAYS} days); automatic re-verification required.`,
    };
  }

  // Fresh evidence exists: verify if at least one fresh record has an authorized verifier or verified ingestion source
  const hasAttestedFreshProof = freshRecords.some(
    (r) =>
      Boolean(r.verifier_name && r.verifier_name.trim().length > 0) ||
      r.source_type === 'github_repo' ||
      r.source_type === 'leetcode_stats' ||
      r.source_type === 'learning_project'
  );

  if (!hasAttestedFreshProof) {
    return {
      status: 'evidence_linked',
      lastVerifiedAt: null,
      expiresAt: null,
      freshEvidenceCount: freshRecords.length,
      reason: 'Evidence linked and within 365 days; awaiting mentor or officer verification sign-off.',
    };
  }

  const latestVerifiedDate = new Date(freshRecords[0].evidence_date);
  const expiresAt = new Date(latestVerifiedDate.getTime() + SKILL_EXPIRY_DAYS * 86400_000);

  return {
    status: 'verified',
    lastVerifiedAt: latestVerifiedDate.toISOString(),
    expiresAt: expiresAt.toISOString(),
    freshEvidenceCount: freshRecords.length,
    reason: `Verified with ${freshRecords.length} valid proof artifact(s); valid until ${expiresAt.toISOString().slice(0, 10)}.`,
  };
}

export function assertSkillTransition(params: {
  from: SkillStatus;
  to: SkillStatus;
  evidenceRecords: EvidenceRecord[];
  referenceDate?: Date;
}): void {
  const { from, to, evidenceRecords, referenceDate = new Date() } = params;
  if (!ALLOWED_TRANSITIONS[from].includes(to)) {
    throw new Error(`Invalid skill state transition from '${from}' to '${to}'.`);
  }
  if (to === 'verified') {
    const evaluated = evaluateSkillStatus({ currentStatus: from, evidenceRecords, referenceDate });
    if (evaluated.status !== 'verified') {
      throw new Error(`Cannot transition skill to 'verified': ${evaluated.reason}`);
    }
  }
}

export function buildW3CVerifiableCredential(params: {
  credentialId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  tenantName: string;
  taxonomy: TaxonomyMapping;
  status: SkillStatus;
  proficiencyScore: number;
  evidenceRecords: EvidenceRecord[];
  issuedAt?: Date;
}) {
  if (params.status !== 'verified') {
    throw new Error(`W3C Verifiable Credential requires 'verified' status (received '${params.status}').`);
  }
  const freshValid = params.evidenceRecords.filter(
    (e) => e.is_valid !== false && isEvidenceFresh(e.evidence_date)
  );
  if (freshValid.length === 0) {
    throw new Error('Cannot issue W3C Verifiable Credential without at least one fresh evidence record.');
  }

  const issuedAt = params.issuedAt ?? new Date();
  const validUntil = new Date(issuedAt.getTime() + SKILL_EXPIRY_DAYS * 86400_000);

  const credentialBody = {
    '@context': [
      'https://www.w3.org/ns/credentials/v2',
      'https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json',
    ],
    id: `urn:uuid:${params.credentialId}`,
    type: ['VerifiableCredential', 'OpenBadgeCredential'],
    issuer: {
      id: `did:web:skillledger.edu:${params.tenantName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      type: ['Profile'],
      name: `${params.tenantName} Placement & Skill Verification Ledger`,
    },
    validFrom: issuedAt.toISOString(),
    validUntil: validUntil.toISOString(),
    credentialSubject: {
      id: `urn:student:${params.studentId}`,
      type: ['AchievementSubject'],
      name: params.studentName,
      email: params.studentEmail,
      achievement: {
        id: params.taxonomy.esco_uri,
        type: ['Achievement'],
        name: params.taxonomy.name,
        description: `Verified competency in ${params.taxonomy.name} (${params.proficiencyScore}/100)`,
        alignment: [
          {
            type: ['Alignment'],
            targetName: params.taxonomy.name,
            targetUrl: params.taxonomy.esco_uri,
            targetFramework: 'ESCO',
            targetCode: params.taxonomy.esco_code,
          },
          {
            type: ['Alignment'],
            targetName: params.taxonomy.name,
            targetFramework: 'O*NET',
            targetCode: params.taxonomy.onet_code,
          },
          {
            type: ['Alignment'],
            targetName: `NSQF Level ${params.taxonomy.nsqf_level}`,
            targetFramework: 'NSQF',
            targetCode: `NSQF-L${params.taxonomy.nsqf_level}`,
          },
        ],
      },
      proficiencyScore: params.proficiencyScore,
    },
    evidence: freshValid.map((ev) => ({
      id: ev.source_url || `urn:evidence:${ev.id}`,
      type: ['Evidence'],
      name: ev.title,
      genre: ev.source_type,
      verifier: ev.verifier_name || 'SkillLedger Automated Verification',
      evidenceDate: new Date(ev.evidence_date).toISOString(),
    })),
  };

  const proofDigest = createHash('sha256')
    .update(JSON.stringify(credentialBody))
    .digest('hex');

  return {
    ...credentialBody,
    proof: {
      type: 'DataIntegrityProof',
      cryptosuite: 'sha256-skillledger-v1',
      created: issuedAt.toISOString(),
      proofPurpose: 'assertionMethod',
      verificationMethod: `did:web:skillledger.edu#key-1`,
      proofValue: `z${proofDigest}`,
    },
  };
}
