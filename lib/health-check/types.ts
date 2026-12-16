export type HealthCheckStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface CheckResult {
  id: string;
  label: { ja: string; en: string };
  status: 'pass' | 'warn' | 'fail' | 'info';
  summary: { ja: string; en: string };
  details?: string;
  score?: number;
}

export interface LighthouseSummary {
  performance?: number | null;
  accessibility?: number | null;
  bestPractices?: number | null;
  seo?: number | null;
  lcp?: string | null;
  fcp?: string | null;
  tbt?: string | null;
  cls?: string | null;
  speedIndex?: string | null;
  finalUrl?: string | null;
  fetchedAt?: string | null;
  mode?: 'mobile' | 'desktop';
  error?: string;
}

export interface HealthCheckReport {
  referenceId: string;
  reportToken: string;
  domain: string;
  normalizedUrl: string;
  email: string;
  locale: 'ja' | 'en';
  status: HealthCheckStatus;
  overallGrade: string | null;
  checks: CheckResult[];
  lighthouse: LighthouseSummary;
  summary: { ja: string; en: string; score: number };
  createdAt: string;
  completedAt?: string | null;
}
