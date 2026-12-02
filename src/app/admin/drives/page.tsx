'use client';

import * as React from 'react';
import Link from 'next/link';
import { CalendarClock, Mail, Bot, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shell/page-header';
import { useToast } from '@/components/ui/toast';
import { formatDate, formatDateTime } from '@/lib/utils';

interface DriveItem {
  id: string;
  title: string;
  drive_date: string;
  slot_time: string;
  venue_or_mode: string;
  status: string;
  company: { name: string; package_lpa: number } | null;
}

interface CompanyItem {
  id: string;
  name: string;
}

interface CampaignItem {
  id: string;
  subject: string;
  template_name: string;
  recipient_count: number;
  delivery_mode: string;
  sent_at: string;
}

export default function AdminDrivesPage() {
  const [drives, setDrives] = React.useState<DriveItem[]>([]);
  const [companies, setCompanies] = React.useState<CompanyItem[]>([]);
  const [campaigns, setCampaigns] = React.useState<CampaignItem[]>([]);

  // Bulk Mail Form
  const [mailSubject, setMailSubject] = React.useState(
    'VPPCOE&VA 2027 Verified-Skill Hiring Invitation'
  );
  const [mailTemplate, setMailTemplate] = React.useState('Product Engineering Outreach');
  const [mailBody, setMailBody] = React.useState(
    'Dear Hiring Team, invite your team to recruit from our ESCO/O*NET proof-verified 2027 cohort across COMPS, IT, and AIDS.'
  );
  const [sendingMail, setSendingMail] = React.useState(false);

  // Recruiter Reply Simulator (Drive Auto-Allocator)
  const [simCompany, setSimCompany] = React.useState('BrowserStack');
  const [simEmail, setSimEmail] = React.useState('talent@browserstack.com');
  const [simBody, setSimBody] = React.useState('');
  const [simResult, setSimResult] = React.useState<{
    mode: string;
    hitlId: string | null;
    proposal: {
      company_name: string;
      ctc_lpa: number;
      requested_date: string;
      clash_detected: boolean;
      clash_reason: string | null;
      proposed_date: string;
      slot_time: string;
      explanation: string;
      draft_eligibility_rule: {
        min_cgpa: number;
        allowed_branches: string[];
        required_verified_skills: string[];
      };
    };
  } | null>(null);
  const [simulating, setSimulating] = React.useState(false);

  // Quick Drive Create
  const [newDriveCompanyId, setNewDriveCompanyId] = React.useState('');
  const [newDriveTitle, setNewDriveTitle] = React.useState('');
  const [newDriveDate, setNewDriveDate] = React.useState('');
  const [creatingDrive, setCreatingDrive] = React.useState(false);

  const { pushToast } = useToast();

  const loadAll = React.useCallback(async () => {
    const [dRes, cRes] = await Promise.all([
      fetch('/api/admin/drives'),
      fetch('/api/admin/campaigns'),
    ]);
    if (dRes.ok) {
      const dj = await dRes.json();
      setDrives(dj.drives || []);
      setCompanies(dj.companies || []);
      if (dj.companies?.length && !newDriveCompanyId) {
        setNewDriveCompanyId(dj.companies[0].id);
      }
      if (dj.drives?.length && !simBody) {
        const clashDate = dj.drives[0].drive_date;
        setSimBody(
          `Hi Prof. Deshmukh, we would like to schedule our SDE-1 campus drive (15 LPA) on ${clashDate} for COMPS and IT students with CGPA >= 7.5 and verified TypeScript + Docker skills.`
        );
      }
    }
    if (cRes.ok) {
      const cj = await cRes.json();
      setCampaigns(cj.campaigns || []);
    }
  }, [newDriveCompanyId, simBody]);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function sendCampaign(e: React.FormEvent) {
    e.preventDefault();
    setSendingMail(true);
    try {
      const res = await fetch('/api/admin/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: mailSubject,
          templateName: mailTemplate,
          bodyPreview: mailBody,
          recipientCount: 42,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Dispatch failed', description: json.error, variant: 'error' });
        return;
      }
      pushToast({
        title: `Dispatched to ${json.campaign?.recipient_count} recruiters`,
        description: `Delivery mode: ${json.campaign?.delivery_mode}`,
        variant: 'success',
      });
      await loadAll();
    } finally {
      setSendingMail(false);
    }
  }

  async function runReplySimulator(e: React.FormEvent) {
    e.preventDefault();
    setSimulating(true);
    try {
      const res = await fetch('/api/admin/inbound-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: simCompany,
          senderEmail: simEmail,
          bodyText: simBody,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Parser failed', description: json.error, variant: 'error' });
        return;
      }
      setSimResult(json);
      pushToast({
        title: json.proposal?.clash_detected
          ? `Clash detected on ${json.proposal.requested_date}`
          : 'Slot parsed & staged',
        description: `Proposed clash-free slot ${json.proposal?.proposed_date} in HITL Inbox.`,
        variant: 'success',
      });
    } finally {
      setSimulating(false);
    }
  }

  async function createDrive(e: React.FormEvent) {
    e.preventDefault();
    setCreatingDrive(true);
    try {
      const res = await fetch('/api/admin/drives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyId: newDriveCompanyId,
          title: newDriveTitle,
          driveDate: newDriveDate,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'Schedule blocked', description: json.error, variant: 'warning' });
        return;
      }
      pushToast({ title: 'Drive scheduled', description: json.drive?.title, variant: 'success' });
      setNewDriveTitle('');
      await loadAll();
    } finally {
      setCreatingDrive(false);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Campus drives calendar, mailing, and slot allocator"
        description="Clash-free unified drive calendar, reusable recruiter mail outreach, and live AI recruiter-reply parsing routed to HITL confirmation."
        guideSummary="Test the Drive Auto-Allocator by parsing a pre-filled recruiter reply that intentionally clashes with an existing campus drive date."
        guidePoints={[
          'Click Parse reply & stage clash-free slot on the left card to watch the AI detect the date clash, draft an eligibility rule, and stage a conflict-free slot in the HITL Inbox.',
          'Use Bulk Mail Campaign Studio to dispatch outreach templates to partner companies with logged delivery records.',
          'Add drives directly in the Unified Calendar below, which enforces clash protection against already-booked campus slots.',
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Interactive Recruiter Reply Simulator */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-primary" />
              Interactive Recruiter Reply Simulator (Drive Auto-Allocator)
            </CardTitle>
            <CardDescription>
              Simulates an incoming recruiter email, detects date clashes against scheduled campus
              drives, and stages a clash-free slot proposal in HITL Review.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={runReplySimulator} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Input
                  value={simCompany}
                  onChange={(e) => setSimCompany(e.target.value)}
                  placeholder="Company name"
                  required
                />
                <Input
                  type="email"
                  value={simEmail}
                  onChange={(e) => setSimEmail(e.target.value)}
                  placeholder="Sender HR email"
                  required
                />
              </div>
              <Textarea
                value={simBody}
                onChange={(e) => setSimBody(e.target.value)}
                placeholder="Paste recruiter reply with requested date, CTC, CGPA, and required skills..."
                required
              />
              <Button type="submit" loading={simulating}>
                Parse reply &amp; stage clash-free slot
              </Button>
            </form>

            {simResult ? (
              <div className="rounded-[var(--radius-md)] border border-border bg-surface-subtle/50 p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <Badge status={simResult.proposal.clash_detected ? 'warning' : 'verified'}>
                    {simResult.proposal.clash_detected ? 'Clash auto-resolved' : 'Clash-free'}
                  </Badge>
                  <Link href="/admin/approvals" className="text-primary font-medium inline-flex items-center gap-1 hover:underline">
                    Confirm in HITL Inbox <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <p className="text-foreground font-medium">{simResult.proposal.explanation}</p>
                <p className="text-muted tabular-nums">
                  Proposed Date: <strong>{simResult.proposal.proposed_date}</strong> · Draft Rule: CGPA &gt;={' '}
                  {simResult.proposal.draft_eligibility_rule.min_cgpa} · Skills:{' '}
                  {simResult.proposal.draft_eligibility_rule.required_verified_skills.join(', ')}
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Bulk Mail Campaign Studio */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-primary" />
              Bulk Mail Campaign Studio
            </CardTitle>
            <CardDescription>
              Dispatch reusable placement invitations to campus partner companies.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={sendCampaign} className="space-y-3">
              <Input
                value={mailTemplate}
                onChange={(e) => setMailTemplate(e.target.value)}
                placeholder="Template name"
                required
              />
              <Input
                value={mailSubject}
                onChange={(e) => setMailSubject(e.target.value)}
                placeholder="Email subject"
                required
              />
              <Textarea
                value={mailBody}
                onChange={(e) => setMailBody(e.target.value)}
                required
              />
              <Button type="submit" loading={sendingMail}>
                Send placement outreach
              </Button>
            </form>

            {campaigns.length > 0 ? (
              <div className="divide-y divide-border border border-border rounded-[var(--radius-md)]">
                {campaigns.slice(0, 3).map((c) => (
                  <div key={c.id} className="p-2.5 text-xs flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">{c.subject}</p>
                      <p className="text-muted tabular-nums">
                        {c.recipient_count} recipients · {formatDateTime(c.sent_at)}
                      </p>
                    </div>
                    <Badge status="neutral">{c.delivery_mode}</Badge>
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {/* Unified Campus Drive Calendar */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-primary" />
              Unified Clash-Free Placement Calendar ({drives.length})
            </CardTitle>
          </div>
          <form onSubmit={createDrive} className="flex flex-wrap items-center gap-2">
            <Select
              value={newDriveCompanyId}
              onChange={(e) => setNewDriveCompanyId(e.target.value)}
              className="w-36"
            >
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Input
              value={newDriveTitle}
              onChange={(e) => setNewDriveTitle(e.target.value)}
              placeholder="Drive title"
              className="w-44"
              required
            />
            <Input
              type="date"
              value={newDriveDate}
              onChange={(e) => setNewDriveDate(e.target.value)}
              className="w-40"
              required
            />
            <Button type="submit" size="sm" loading={creatingDrive}>
              Add drive
            </Button>
          </form>
        </CardHeader>
        <CardContent className="divide-y divide-border p-0">
          {drives.map((d) => (
            <div key={d.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-foreground">{d.title}</p>
                <p className="text-xs text-muted tabular-nums">
                  {formatDate(d.drive_date)} · {d.slot_time} · {d.venue_or_mode}
                </p>
              </div>
              <Badge status={d.status === 'open' ? 'verified' : 'neutral'}>{d.status}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
