import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { FairnessAuditReport } from '../engines/fairness-engine';

export interface AccreditationStudentRow {
  full_name: string;
  email: string;
  branch: string;
  batch_year: number;
  gender: string;
  category: string;
  cgpa: number;
  placement_status: string;
  placed_company: string | null;
  offered_ctc_lpa: number | null;
  verified_skill_count: number;
}

export interface BranchAccreditationSummary {
  branch: string;
  total_students: number;
  eligible_or_participating: number;
  placed_count: number;
  higher_studies_count: number;
  placement_percent: number;
  median_ctc_lpa: number;
  highest_ctc_lpa: number;
  avg_ctc_lpa: number;
}

export interface WorkshopGainRow {
  title: string;
  skill_slug: string;
  conducted_date: string;
  participants_count: number;
  pre_avg_score: number;
  post_avg_score: number;
  verified_gain_count: number;
}

export interface AccreditationPayload {
  tenantName: string;
  universityName: string;
  naacGrade: string;
  batchYear: number;
  students: AccreditationStudentRow[];
  workshops: WorkshopGainRow[];
  fairness: FairnessAuditReport;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function computeBranchSummaries(students: AccreditationStudentRow[]): BranchAccreditationSummary[] {
  const byBranch = new Map<string, AccreditationStudentRow[]>();
  for (const s of students) {
    const arr = byBranch.get(s.branch) ?? [];
    arr.push(s);
    byBranch.set(s.branch, arr);
  }

  return [...byBranch.entries()]
    .map(([branch, list]) => {
      const placed = list.filter((s) => s.placement_status === 'placed');
      const higherStudies = list.filter((s) => s.placement_status === 'higher_studies');
      const ctcs = placed
        .map((s) => s.offered_ctc_lpa ?? 0)
        .filter((v) => v > 0);
      const denominator = Math.max(list.length - higherStudies.length, 1);
      return {
        branch,
        total_students: list.length,
        eligible_or_participating: list.filter((s) => s.placement_status !== 'opted_out').length,
        placed_count: placed.length,
        higher_studies_count: higherStudies.length,
        placement_percent: Number(((placed.length / denominator) * 100).toFixed(1)),
        median_ctc_lpa: Number(median(ctcs).toFixed(2)),
        highest_ctc_lpa: Number((ctcs.length > 0 ? Math.max(...ctcs) : 0).toFixed(2)),
        avg_ctc_lpa: Number(
          (ctcs.length > 0 ? ctcs.reduce((a, b) => a + b, 0) / ctcs.length : 0).toFixed(2)
        ),
      };
    })
    .sort((a, b) => a.branch.localeCompare(b.branch));
}

export function generateAccreditationPdf(payload: AccreditationPayload): Uint8Array {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const branchRows = computeBranchSummaries(payload.students);

  const placedStudents = payload.students.filter((s) => s.placement_status === 'placed');
  const higherStudies = payload.students.filter((s) => s.placement_status === 'higher_studies');
  const allCtcs = placedStudents.map((s) => s.offered_ctc_lpa ?? 0).filter((n) => n > 0);
  const netGraduating = Math.max(payload.students.length - higherStudies.length, 1);
  const overallPlacementPct = ((placedStudents.length / netGraduating) * 100).toFixed(1);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('NAAC Criterion 5 (5.2.1) & NIRF Placement Outcomes Report', 40, 44);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${payload.tenantName} | ${payload.universityName} | NAAC Grade: ${payload.naacGrade} | Batch ${payload.batchYear}`,
    40,
    62
  );
  doc.text(
    `Generated: ${new Date().toISOString().slice(0, 10)} | Total Cohort: ${payload.students.length} | Placed: ${placedStudents.length} (${overallPlacementPct}%) | Median CTC: ${median(allCtcs).toFixed(2)} LPA`,
    40,
    77
  );

  // Table 1: Branch-wise NAAC 5.2.1 & NIRF Breakdown
  autoTable(doc, {
    startY: 96,
    head: [
      [
        'Branch',
        'Total',
        'Placed',
        'Higher Studies',
        'Placement %',
        'Median CTC (LPA)',
        'Avg CTC (LPA)',
        'Highest (LPA)',
      ],
    ],
    body: branchRows.map((b) => [
      b.branch,
      String(b.total_students),
      String(b.placed_count),
      String(b.higher_studies_count),
      `${b.placement_percent}%`,
      b.median_ctc_lpa.toFixed(2),
      b.avg_ctc_lpa.toFixed(2),
      b.highest_ctc_lpa.toFixed(2),
    ]),
    styles: { fontSize: 9, cellPadding: 5 },
    headStyles: { fillColor: [27, 79, 216], textColor: 255 },
  });

  const yAfterBranches = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 220;

  // Table 2: Workshop Pre/Post Skill Uplift
  autoTable(doc, {
    startY: yAfterBranches + 22,
    head: [['Workshop', 'Skill', 'Date', 'Participants', 'Pre Avg %', 'Post Avg %', 'Newly Verified']],
    body: payload.workshops.map((w) => [
      w.title,
      w.skill_slug,
      w.conducted_date,
      String(w.participants_count),
      `${w.pre_avg_score.toFixed(1)}%`,
      `${w.post_avg_score.toFixed(1)}%`,
      `+${w.verified_gain_count}`,
    ]),
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [13, 122, 95], textColor: 255 },
  });

  const yAfterWorkshops = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 360;

  // Table 3: Four-Fifths Fairness Summary
  autoTable(doc, {
    startY: yAfterWorkshops + 22,
    head: [['Dimension', 'Subgroup', 'Evaluated', 'Selected', 'Rate %', 'Impact Ratio', 'Status']],
    body: payload.fairness.dimensions.flatMap((d) =>
      d.subgroups.map((s) => [
        d.dimension,
        s.group,
        String(s.total),
        String(s.selected),
        `${(s.selectionRate * 100).toFixed(1)}%`,
        s.impactRatio.toFixed(2),
        s.adverseImpactFlag ? 'FLAGGED (<0.80)' : 'PASS',
      ])
    ),
    styles: { fontSize: 8.5, cellPadding: 4 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
  });

  return new Uint8Array(doc.output('arraybuffer'));
}

export function generateAccreditationXlsx(payload: AccreditationPayload): Uint8Array {
  const wb = XLSX.utils.book_new();
  const branchRows = computeBranchSummaries(payload.students);

  const placed = payload.students.filter((s) => s.placement_status === 'placed');
  const higherStudies = payload.students.filter((s) => s.placement_status === 'higher_studies');
  const ctcs = placed.map((s) => s.offered_ctc_lpa ?? 0).filter((v) => v > 0);
  const netGrad = Math.max(payload.students.length - higherStudies.length, 1);

  const summarySheet = XLSX.utils.json_to_sheet([
    {
      Institution: payload.tenantName,
      University: payload.universityName,
      NAAC_Grade: payload.naacGrade,
      Batch_Year: payload.batchYear,
      Total_Students: payload.students.length,
      Placed_Students: placed.length,
      Higher_Studies: higherStudies.length,
      Placement_Rate_Percent: Number(((placed.length / netGrad) * 100).toFixed(1)),
      Median_CTC_LPA: Number(median(ctcs).toFixed(2)),
      Highest_CTC_LPA: Number((ctcs.length > 0 ? Math.max(...ctcs) : 0).toFixed(2)),
      Fairness_4_5ths_Pass: payload.fairness.overallPass ? 'PASS' : 'REVIEW_REQUIRED',
      Generated_On: new Date().toISOString().slice(0, 10),
    },
  ]);

  const branchSheet = XLSX.utils.json_to_sheet(
    branchRows.map((b) => ({
      Branch: b.branch,
      Total_Students: b.total_students,
      Participating: b.eligible_or_participating,
      Placed: b.placed_count,
      Higher_Studies: b.higher_studies_count,
      Placement_Percent: b.placement_percent,
      Median_CTC_LPA: b.median_ctc_lpa,
      Avg_CTC_LPA: b.avg_ctc_lpa,
      Highest_CTC_LPA: b.highest_ctc_lpa,
    }))
  );

  const studentSheet = XLSX.utils.json_to_sheet(
    payload.students.map((s) => ({
      Student_Name: s.full_name,
      Email: s.email,
      Branch: s.branch,
      Batch_Year: s.batch_year,
      Gender: s.gender,
      Category: s.category,
      CGPA: s.cgpa,
      Verified_Skills: s.verified_skill_count,
      Status: s.placement_status,
      Placed_Company: s.placed_company ?? '',
      Offered_CTC_LPA: s.offered_ctc_lpa ?? '',
    }))
  );

  const workshopSheet = XLSX.utils.json_to_sheet(
    payload.workshops.map((w) => ({
      Workshop_Title: w.title,
      Skill_Slug: w.skill_slug,
      Conducted_Date: w.conducted_date,
      Participants: w.participants_count,
      Pre_Score_Percent: w.pre_avg_score,
      Post_Score_Percent: w.post_avg_score,
      Score_Delta: Number((w.post_avg_score - w.pre_avg_score).toFixed(1)),
      Newly_Verified_Students: w.verified_gain_count,
    }))
  );

  const fairnessSheet = XLSX.utils.json_to_sheet(
    payload.fairness.dimensions.flatMap((d) =>
      d.subgroups.map((s) => ({
        Dimension: d.dimension,
        Subgroup: s.group,
        Total: s.total,
        Selected: s.selected,
        Selection_Rate_Percent: Number((s.selectionRate * 100).toFixed(1)),
        Reference_Group: d.referenceGroup,
        Impact_Ratio: s.impactRatio,
        Four_Fifths_Flag: s.adverseImpactFlag ? 'ADVERSE_IMPACT (<0.80)' : 'PASS',
      }))
    )
  );

  XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');
  XLSX.utils.book_append_sheet(wb, branchSheet, 'Branch_Wise_NAAC_5_2_1');
  XLSX.utils.book_append_sheet(wb, studentSheet, 'Student_Outcomes_NIRF');
  XLSX.utils.book_append_sheet(wb, workshopSheet, 'Workshop_Gains');
  XLSX.utils.book_append_sheet(wb, fairnessSheet, 'Fairness_Audit');

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  return new Uint8Array(buf);
}
