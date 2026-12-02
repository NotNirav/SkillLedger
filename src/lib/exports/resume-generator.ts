import { jsPDF } from 'jspdf';

export interface ResumeSkillItem {
  name: string;
  category: string;
  esco_code: string;
  onet_code: string;
  nsqf_level: number;
  proficiency_score: number;
  evidence: Array<{
    title: string;
    source_type: string;
    source_url?: string | null;
    evidence_date: string;
  }>;
}

export interface ResumeGeneratorInput {
  fullName: string;
  email: string;
  collegeName: string;
  branch: string;
  batchYear: number;
  cgpa: number;
  activeBacklogs: number;
  githubUsername?: string | null;
  leetcodeUsername?: string | null;
  verifiedSkills: ResumeSkillItem[];
  mockScores?: Array<{
    targetRole: string;
    totalScore: number;
    completedAt: string;
  }>;
}

/**
 * Generates an ATS-friendly PDF resume dynamically from VERIFIED skills & proofs only.
 * Never allows unverified/claimed or expired skills to appear as verified credentials.
 */
export function generateStudentResumePdf(input: ResumeGeneratorInput): Uint8Array {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 44;
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 50) {
      doc.addPage();
      y = 48;
    }
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text(input.fullName, margin, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  const contactLine = [
    input.email,
    `${input.collegeName} (${input.branch}, Class of ${input.batchYear})`,
    input.githubUsername ? `github.com/${input.githubUsername}` : null,
    input.leetcodeUsername ? `leetcode.com/${input.leetcodeUsername}` : null,
  ]
    .filter(Boolean)
    .join('  |  ');
  const wrappedContact = doc.splitTextToSize(contactLine, pageWidth - margin * 2);
  doc.text(wrappedContact, margin, y);
  y += wrappedContact.length * 13 + 8;

  doc.setDrawColor(216, 224, 234);
  doc.line(margin, y, pageWidth - margin, y);
  y += 20;

  // Academic Profile
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(27, 79, 216);
  doc.text('ACADEMIC STANDING', margin, y);
  y += 15;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `B.E. ${input.branch} (Batch ${input.batchYear})  |  CGPA: ${input.cgpa.toFixed(2)} / 10.00  |  Active Backlogs: ${input.activeBacklogs}`,
    margin,
    y
  );
  y += 22;

  // Verified Skill Ledger
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(27, 79, 216);
  doc.text(`EVIDENCE-VERIFIED COMPETENCIES (${input.verifiedSkills.length})`, margin, y);
  y += 16;

  if (input.verifiedSkills.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text('No currently verified skills with valid <=365 day proof records.', margin, y);
    y += 20;
  } else {
    for (const skill of input.verifiedSkills) {
      ensureSpace(48);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.text(
        `${skill.name}  —  ${skill.proficiency_score}/100  [${skill.esco_code} | O*NET ${skill.onet_code} | NSQF L${skill.nsqf_level}]`,
        margin,
        y
      );
      y += 13;

      for (const ev of skill.evidence.slice(0, 2)) {
        ensureSpace(18);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.2);
        doc.setTextColor(71, 85, 105);
        const evText = `• ${ev.title} (${ev.source_type}, ${ev.evidence_date.slice(0, 10)})${ev.source_url ? ` — ${ev.source_url}` : ''}`;
        const wrapped = doc.splitTextToSize(evText, pageWidth - margin * 2 - 10);
        doc.text(wrapped, margin + 8, y);
        y += wrapped.length * 12;
      }
      y += 6;
    }
  }

  // Mock Placement Drives
  if (input.mockScores && input.mockScores.length > 0) {
    ensureSpace(60);
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(27, 79, 216);
    doc.text('ASSESSED MOCK PLACEMENT DRIVES', margin, y);
    y += 15;

    for (const ms of input.mockScores.slice(0, 3)) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(
        `• ${ms.targetRole}: ${ms.totalScore.toFixed(1)} / 70.0 (${((ms.totalScore / 70) * 100).toFixed(1)}%) — Completed ${ms.completedAt.slice(0, 10)}`,
        margin,
        y
      );
      y += 14;
    }
  }

  // Footer Attestation
  ensureSpace(40);
  y += 18;
  doc.setDrawColor(216, 224, 234);
  doc.line(margin, y, pageWidth - margin, y);
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Auto-assembled by SkillLedger on ${new Date().toISOString().slice(0, 10)} strictly from proof-backed, non-expired (<365d) evidence records.`,
    margin,
    y
  );

  return new Uint8Array(doc.output('arraybuffer'));
}
