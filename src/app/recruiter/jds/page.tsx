'use client';

import * as React from 'react';
import { FileText, Plus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shell/page-header';
import { useToast } from '@/components/ui/toast';

interface JdRow {
  id: string;
  title: string;
  ctc_lpa: number;
  location: string;
  min_cgpa: number;
  required_skills_json: string[];
  description: string;
  company: { name: string; industry: string } | null;
}

export default function RecruiterJdsPage() {
  const [jds, setJds] = React.useState<JdRow[]>([]);
  const [companies, setCompanies] = React.useState<Array<{ id: string; name: string }>>([]);

  const [companyId, setCompanyId] = React.useState('');
  const [title, setTitle] = React.useState('');
  const [ctcLpa, setCtcLpa] = React.useState('16.5');
  const [location, setLocation] = React.useState('Bengaluru / Mumbai');
  const [minCgpa, setMinCgpa] = React.useState('7.5');
  const [description, setDescription] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  const { pushToast } = useToast();

  const loadJds = React.useCallback(async () => {
    const res = await fetch('/api/recruiter/jds');
    if (res.ok) {
      const json = await res.json();
      setJds(json.jds || []);
      setCompanies(json.companies || []);
      if (json.companies?.length && !companyId) {
        setCompanyId(json.companies[0].id);
      }
    }
  }, [companyId]);

  React.useEffect(() => {
    void loadJds();
  }, [loadJds]);

  async function ingestJd(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/recruiter/jds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyId,
          title,
          ctcLpa: Number(ctcLpa),
          location,
          minCgpa: Number(minCgpa),
          description,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ title: 'JD publish failed', description: json.error, variant: 'error' });
        return;
      }
      pushToast({
        title: 'JD published & skills extracted',
        description: `Mapped ESCO skills: ${(json.parsedSkills || []).join(', ')}`,
        variant: 'success',
      });
      setTitle('');
      setDescription('');
      await loadJds();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Job description ingestion and skill parser"
        description="Publish role specifications and map required engineering competencies automatically to ESCO and O*NET skill slugs."
        guideSummary="Publishing a JD updates live campus demand signals used by the T&P Industry Skill-Gap Profiler and student target company fit."
        guidePoints={[
          'Paste role requirements mentioning skills like TypeScript, PostgreSQL, Docker, or Kubernetes to extract taxonomy slugs automatically.',
          'Published JDs immediately appear in Student Companies & drives fit calculations and Admin skill-gap scans.',
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              Ingest New JD
            </CardTitle>
            <CardDescription>
              Automatically extracts required taxonomy skills from role text.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={ingestJd} className="space-y-3">
              <Select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Role title (e.g. Platform Backend Engineer)"
                required
              />
              <div className="grid grid-cols-2 gap-2.5">
                <Input
                  type="number"
                  step="0.5"
                  value={ctcLpa}
                  onChange={(e) => setCtcLpa(e.target.value)}
                  placeholder="CTC LPA"
                />
                <Input
                  type="number"
                  step="0.1"
                  value={minCgpa}
                  onChange={(e) => setMinCgpa(e.target.value)}
                  placeholder="Min CGPA"
                />
              </div>
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location"
              />
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe required skills e.g. TypeScript, PostgreSQL, Docker, Kubernetes, and REST APIs..."
                required
              />
              <Button type="submit" loading={submitting}>
                <Plus className="h-4 w-4" />
                Parse &amp; publish JD
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          {jds.map((jd) => (
            <Card key={jd.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
                <div>
                  <CardTitle className="text-base">
                    {jd.company?.name} · {jd.title}
                  </CardTitle>
                  <CardDescription className="tabular-nums">
                    {jd.ctc_lpa} LPA · {jd.location} · Min CGPA {jd.min_cgpa}
                  </CardDescription>
                </div>
                <Badge status="evidence_linked">Active JD</Badge>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <p className="text-sm text-muted">{jd.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {(jd.required_skills_json ?? []).map((sk) => (
                    <Badge key={sk} status="neutral" className="font-mono">
                      {sk}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
