'use client';

import * as React from 'react';
import { Briefcase, MessageSquarePlus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PageHeader } from '@/components/shell/page-header';
import { useToast } from '@/components/ui/toast';
import { formatDate } from '@/lib/utils';

interface ApplicationRow {
  id: string;
  stage: string;
  feedback_rubric_json: Record<string, number>;
  feedback_notes: string | null;
  offered_ctc_lpa: number | null;
  student: { id: string; full_name: string; email: string; branch: string; cgpa: number } | null;
  drive: { title: string } | null;
}

export default function RecruiterDrivesPage() {
  const [drives, setDrives] = React.useState<
    Array<{ id: string; title: string; drive_date: string; slot_time: string; status: string }>
  >([]);
  const [apps, setApps] = React.useState<ApplicationRow[]>([]);
  const [activeApp, setActiveApp] = React.useState<ApplicationRow | null>(null);

  const [stage, setStage] = React.useState<'interviewed' | 'offered' | 'rejected'>('offered');
  const [ctc, setCtc] = React.useState('16.5');
  const [problemSolving, setProblemSolving] = React.useState('5');
  const [systemDesign, setSystemDesign] = React.useState('4');
  const [codeAuth, setCodeAuth] = React.useState('5');
  const [notes, setNotes] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const { pushToast } = useToast();

  const loadPipeline = React.useCallback(async () => {
    const res = await fetch('/api/recruiter/drives');
    if (res.ok) {
      const json = await res.json();
      setDrives(json.drives || []);
      setApps(json.applications || []);
    }
  }, []);

  React.useEffect(() => {
    void loadPipeline();
  }, [loadPipeline]);

  async function saveFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!activeApp) return;
    setSaving(true);
    try {
      const res = await fetch('/api/recruiter/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId: activeApp.id,
          stage,
          offeredCtcLpa: stage === 'offered' ? Number(ctc) : null,
          rubric: {
            problem_solving: Number(problemSolving),
            system_design: Number(systemDesign),
            code_authenticity: Number(codeAuth),
            communication: 5,
          },
          notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Update failed', description: json.error, variant: 'error' });
        return;
      }
      pushToast({
        title: `Recorded ${stage} evaluation`,
        description: 'Structured rubric feedback and audit entry saved.',
        variant: 'success',
      });
      setActiveApp(null);
      setNotes('');
      await loadPipeline();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Drive pipeline, rubric feedback, and offers"
        description="Track T&P-approved shortlists, submit structured rubric evaluations (problem solving, system design, walkthrough authenticity), and record final offers."
        guideSummary="Shortlists proposed in Talent Search enter shortlist_proposed until T&P confirmation; all interview rubric scores are audit-logged."
        guidePoints={[
          'Click Evaluate on any candidate row to submit structured 1-5 rubric ratings and advance stage to Interviewed, Offered, or Rejected.',
          'Walkthrough authenticity measures genuine project understanding rather than relying on AI-code detection scores.',
        ]}
      />

      {/* Campus Drive Schedule */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-primary" />
            Scheduled Campus Drives ({drives.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border p-0">
          {drives.map((d) => (
            <div key={d.id} className="px-5 py-3.5 flex items-center justify-between text-sm">
              <div>
                <p className="font-semibold text-foreground">{d.title}</p>
                <p className="text-xs text-muted tabular-nums">
                  {formatDate(d.drive_date)} · {d.slot_time}
                </p>
              </div>
              <Badge status={d.status === 'open' ? 'verified' : 'neutral'}>{d.status}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Candidate Pipeline */}
      <Card>
        <CardHeader>
          <CardTitle>Shortlist &amp; Offer Pipeline ({apps.length})</CardTitle>
          <CardDescription>
            Candidates proposed via Talent Search enter `shortlist_proposed` until T&amp;P Officer confirmation.
          </CardDescription>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Candidate</TableHead>
              <TableHead>Drive</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Offered CTC</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {apps.map((a) => (
              <TableRow key={a.id}>
                <TableCell>
                  <div className="font-medium">{a.student?.full_name}</div>
                  <div className="text-xs text-muted tabular-nums">
                    {a.student?.branch} · CGPA {Number(a.student?.cgpa ?? 0).toFixed(2)}
                  </div>
                </TableCell>
                <TableCell className="text-xs">{a.drive?.title}</TableCell>
                <TableCell>
                  <Badge
                    status={
                      a.stage === 'offered'
                        ? 'verified'
                        : a.stage === 'shortlisted'
                          ? 'evidence_linked'
                          : a.stage === 'rejected'
                            ? 'destructive'
                            : 'pending'
                    }
                  >
                    {a.stage.replace(/_/g, ' ')}
                  </Badge>
                </TableCell>
                <TableCell className="tabular-nums font-medium">
                  {a.offered_ctc_lpa ? `${a.offered_ctc_lpa} LPA` : '—'}
                </TableCell>
                <TableCell className="max-w-xs truncate text-xs text-muted">
                  {a.feedback_notes || 'Pending interview'}
                </TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="outline" onClick={() => setActiveApp(a)}>
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    Evaluate
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog
        open={Boolean(activeApp)}
        onOpenChange={(open) => {
          if (!open) setActiveApp(null);
        }}
        title={activeApp ? `Structured rubric evaluation: ${activeApp.student?.full_name}` : 'Evaluate'}
        description="Rate technical problem solving, architecture, and walkthrough authenticity (1–5)."
      >
        <form onSubmit={saveFeedback} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium block mb-1">Outcome stage</label>
              <Select
                value={stage}
                onChange={(e) => setStage(e.target.value as 'interviewed' | 'offered' | 'rejected')}
              >
                <option value="interviewed">Interviewed (Next round)</option>
                <option value="offered">Issue Offer</option>
                <option value="rejected">Not Selected</option>
              </Select>
            </div>
            {stage === 'offered' ? (
              <div>
                <label className="text-xs font-medium block mb-1">Offered CTC (LPA)</label>
                <Input
                  type="number"
                  step="0.5"
                  value={ctc}
                  onChange={(e) => setCtc(e.target.value)}
                />
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="text-xs font-medium block mb-1">Problem solving</label>
              <Input
                type="number"
                min="1"
                max="5"
                value={problemSolving}
                onChange={(e) => setProblemSolving(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">System design</label>
              <Input
                type="number"
                min="1"
                max="5"
                value={systemDesign}
                onChange={(e) => setSystemDesign(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Walkthrough auth</label>
              <Input
                type="number"
                min="1"
                max="5"
                value={codeAuth}
                onChange={(e) => setCodeAuth(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium block mb-1">Structured interview notes</label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Repo walkthrough clarity, indexing knowledge, communication..."
              required
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setActiveApp(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save evaluation
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
