import { describe, it, expect } from 'vitest';
import {
  evaluateSkillStatus,
  assertSkillTransition,
  buildW3CVerifiableCredential,
  SKILL_EXPIRY_DAYS,
} from '@/lib/engines/skill-engine';

describe('Skill Engine — Evidence-Gated Verification & 365-Day Expiry', () => {
  const taxonomy = {
    slug: 'typescript',
    name: 'TypeScript',
    category: 'Frontend',
    esco_uri: 'http://data.europa.eu/esco/skill/typescript',
    esco_code: 'ESCO-ICT-TS-401',
    onet_code: '15-1252.00',
    nsqf_level: 6,
  };

  it('never marks a skill verified without at least one valid evidence record', () => {
    const result = evaluateSkillStatus({
      currentStatus: 'claimed',
      evidenceRecords: [],
    });
    expect(result.status).toBe('claimed');
    expect(result.freshEvidenceCount).toBe(0);

    expect(() =>
      assertSkillTransition({
        from: 'claimed',
        to: 'verified',
        evidenceRecords: [],
      })
    ).toThrow(/Cannot transition skill to 'verified'/);
  });

  it('transitions to evidence_linked when fresh proof lacks verifier attestation, and verified once attested', () => {
    const now = new Date('2026-12-01T00:00:00Z');
    const unattested = evaluateSkillStatus({
      currentStatus: 'claimed',
      referenceDate: now,
      evidenceRecords: [
        {
          id: 'ev-1',
          source_type: 'hackathon',
          title: 'Hackathon Architecture',
          evidence_date: '2026-11-15T00:00:00Z',
          verifier_name: null,
          is_valid: true,
        },
      ],
    });
    expect(unattested.status).toBe('evidence_linked');

    const attested = evaluateSkillStatus({
      currentStatus: 'evidence_linked',
      referenceDate: now,
      evidenceRecords: [
        {
          id: 'ev-1',
          source_type: 'mentor_attestation',
          title: 'Faculty Sign-off',
          evidence_date: '2026-11-20T00:00:00Z',
          verifier_name: 'Prof. Vivek Sawant',
          is_valid: true,
        },
      ],
    });
    expect(attested.status).toBe('verified');
    expect(attested.freshEvidenceCount).toBe(1);
    expect(attested.expiresAt).not.toBeNull();
  });

  it('automatically transitions skills to expired when evidence is older than 365 days', () => {
    const ref = new Date('2026-12-01T00:00:00Z');
    const oldDate = new Date(ref.getTime() - (SKILL_EXPIRY_DAYS + 10) * 86400_000);

    const evaluated = evaluateSkillStatus({
      currentStatus: 'verified',
      referenceDate: ref,
      evidenceRecords: [
        {
          id: 'ev-old',
          source_type: 'certificate',
          title: 'Java Practical',
          evidence_date: oldDate.toISOString(),
          verifier_name: 'Exam Cell',
          is_valid: true,
        },
      ],
    });

    expect(evaluated.status).toBe('expired');
    expect(evaluated.freshEvidenceCount).toBe(0);
  });

  it('builds a valid W3C VC / Open Badges 3.0 JSON-LD payload only for verified skills', () => {
    expect(() =>
      buildW3CVerifiableCredential({
        credentialId: 'cred-1',
        studentId: 'stu-1',
        studentName: 'Rahul Sharma',
        studentEmail: 'rahul@vppcoe.edu.in',
        tenantName: 'VPPCOE&VA',
        taxonomy,
        status: 'expired',
        proficiencyScore: 80,
        evidenceRecords: [],
      })
    ).toThrow(/requires 'verified' status/);

    const vc = buildW3CVerifiableCredential({
      credentialId: 'cred-2',
      studentId: 'stu-1',
      studentName: 'Rahul Sharma',
      studentEmail: 'rahul@vppcoe.edu.in',
      tenantName: 'VPPCOE&VA',
      taxonomy,
      status: 'verified',
      proficiencyScore: 88,
      evidenceRecords: [
        {
          id: 'ev-fresh',
          source_type: 'github_repo',
          title: 'campus-ledger-ts',
          source_url: 'https://github.com/octocat/Hello-World',
          evidence_date: new Date().toISOString(),
          verifier_name: 'GitHub REST Ingestor',
          is_valid: true,
        },
      ],
    });

    expect(vc['@context']).toContain('https://www.w3.org/ns/credentials/v2');
    expect(vc.type).toEqual(['VerifiableCredential', 'OpenBadgeCredential']);
    expect(vc.credentialSubject.achievement.alignment.map((a) => a.targetFramework)).toEqual([
      'ESCO',
      'O*NET',
      'NSQF',
    ]);
    expect(vc.proof.proofValue.startsWith('z')).toBe(true);
  });
});
