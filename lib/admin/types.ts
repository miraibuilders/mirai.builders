export type AdminRole = 'admin' | 'editor' | 'viewer' | 'user';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  title: string;
}

export const LEAD_STAGES = [
  'new',
  'contacted',
  'checking',
  'quoted',
  'won',
  'lost',
] as const;

export type LeadStage = (typeof LEAD_STAGES)[number];

export type LeadTier = 'A' | 'B' | 'C';

export type LeadSegment =
  | 'manufacturing'
  | 'professional_office'
  | 'logistics'
  | 'healthcare'
  | 'retail_ec'
  | 'saas_b2b';

export type LeadPain =
  | 'legacy_system'
  | 'security_risk'
  | 'slow_web'
  | 'manual_ops'
  | 'ai_adoption';

export interface LeadActivity {
  id: string;
  createdAt: string;
  author: string;
  note: string;
  nextStep?: string;
  nextDate?: string;
}

export interface Lead {
  id: string;
  company: string;
  websiteUrl: string;
  segment: LeadSegment;
  score: number;
  tier: LeadTier;
  stage: LeadStage;
  pain: LeadPain;
  reachability: string;
  sizeProxy: string;
  nextStep: string;
  nextDate: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  note: string;
  scanStatus: 'idle' | 'queued' | 'completed' | 'failed';
  lastScannedAt: string | null;
  scanSummary: string;
  detailBrief: string;
  activities: LeadActivity[];
}

export interface ScanRecord {
  id: string;
  leadId: string;
  company: string;
  kind: 'quick_check' | 'detail_brief';
  status: 'completed' | 'queued' | 'running' | 'failed';
  createdAt: string;
  durationMs: number;
}

export interface ContactRequest {
  id: string;
  receivedAt: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  message: string;
  promotedLeadId: string | null;
}

export type DocumentType =
  | 'invoice'
  | 'estimate'
  | 'receipt'
  | 'health_check'
  | 'delivery_slip'
  | 'proposal';

export type TemplateVariant = 'modern_dawn' | 'classic_jp' | 'minimal_en';

export interface DocumentLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: 10 | 8 | 0;
}

export interface HealthCheckFinding {
  category: string;
  item: string;
  status: 'pass' | 'warning' | 'critical';
  detail: string;
  recommendation: string;
}

export interface HealthCheckData {
  targetUrl: string;
  scannedAt: string;
  overallGrade: 'A' | 'B' | 'C' | 'D';
  overallScore: number;
  categoryScores: {
    label: string;
    labelJa: string;
    score: number;
  }[];
  findings: HealthCheckFinding[];
  roadmap: {
    phase: string;
    action: string;
    effort: string;
  }[];
  executiveSummary: string;
  executiveSummaryJa: string;
}

export interface CompanyDocument {
  id: string;
  type: DocumentType;
  leadId: string | null;
  templateVariant: TemplateVariant;
  partnerName: string;
  partnerAddress: string;
  partnerContact: string;
  subject: string;
  issueDate: string;
  dueDate: string;
  transactionDate: string;
  invoiceNumber: string;
  issuerName: string;
  issuerAddress: string;
  issuerEmail: string;
  issuerPhone: string;
  registrationNumber: string;
  bankInfo: string;
  paymentMethod: string;
  receiptMemo: string;
  notes: string;
  status: 'draft' | 'sent' | 'paid' | 'approved';
  locale: 'ja' | 'en';
  items: DocumentLineItem[];
  healthCheck?: HealthCheckData;
}

export interface CmsPost {
  id: string;
  title: string;
  slug: string;
  status: 'draft' | 'published';
  authorId: string;
  authorName: string;
  updatedAt: string;
  bodyMd: string;
  seoTitle: string;
  seoDescription: string;
  faqJsonLd: string;
}

export interface CmsAuthor {
  id: string;
  name: string;
  bio: string;
  photoUrl: string;
  userId: string;
  userEmail: string;
}

export interface CmsMediaItem {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  uploadedAt: string;
}

export interface PricingTierSetting {
  id: string;
  nameJa: string;
  nameEn: string;
  price: string;
  descriptionJa: string;
  descriptionEn: string;
}

export interface CaseStudySetting {
  id: string;
  status: 'published' | 'draft';
  titleJa: string;
  titleEn: string;
  summaryJa: string;
  summaryEn: string;
  imageUrl: string;
}

export interface SiteSettings {
  phone: string;
  email: string;
  addressJa: string;
  addressEn: string;
  heroHeadlineJa: string;
  heroSubheadlineJa: string;
  heroCtaJa: string;
  heroImageUrl: string;
  heroImageAltJa: string;
  offerNameJa: string;
  offerDescriptionJa: string;
  offerPrice: string;
  authorNameJa: string;
  authorBioJa: string;
  footerCopyrightJa: string;
  heroHeadlineEn: string;
  heroSubheadlineEn: string;
  heroCtaEn: string;
  heroImageAltEn: string;
  offerNameEn: string;
  offerDescriptionEn: string;
  authorNameEn: string;
  authorBioEn: string;
  footerCopyrightEn: string;
  pricingTiers: PricingTierSetting[];
  caseStudies: CaseStudySetting[];
}

export const DNC_KINDS = [
  'corporate_number',
  'domain',
  'phone',
  'name_key',
] as const;

export type DncKind = (typeof DNC_KINDS)[number];

export interface DncEntry {
  id: string;
  kind: DncKind;
  rawValue: string;
  normalizedValue: string;
  reason: string;
  addedAt: string;
}

export interface AdminWorkspaceState {
  leads: Lead[];
  scans: ScanRecord[];
  contactRequests: ContactRequest[];
  documents: CompanyDocument[];
  posts: CmsPost[];
  authors: CmsAuthor[];
  media: CmsMediaItem[];
  siteSettings: SiteSettings;
  dncEntries: DncEntry[];
}
