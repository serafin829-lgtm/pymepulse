export type Locale = "en" | "es";

export type SmbVertical =
  | "home_services"
  | "clinic"
  | "hospitality"
  | "local_retail"
  | "b2b_services";

export interface VerticalBenchmark {
  vertical: SmbVertical;
  labelEn: string;
  labelEs: string;
  avgMonthlyVisitors: number;
  avgTicketEur: number;
  baselineConversionRate: number;
  topQuartileScore: number;
}

export type Severity = "critical" | "warning" | "pass";

export type AuditPillar = "performance" | "seo" | "conversion" | "compliance";

export interface AuditSignal {
  id: string;
  pillar: AuditPillar;
  severity: Severity;
  titleEn: string;
  titleEs: string;
  evidence: string;
  impactEn: string;
  impactEs: string;
  conversionPenaltyPct: number; // estimated % of leads lost by this single defect
}

export interface ActionPlanItem {
  id: string;
  week: 1 | 2 | 3 | 4;
  pillar: AuditPillar;
  priority: "P0" | "P1" | "P2";
  effortMinutes: number;
  estimatedMonthlyRecoveryEur: number;
  titleEn: string;
  titleEs: string;
  stepsEn: string[];
  stepsEs: string[];
}

export interface CodePatch {
  id: string;
  titleEn: string;
  titleEs: string;
  targetFile: string;
  language: "html" | "json" | "http";
  reasonEn: string;
  reasonEs: string;
  code: string;
}

export interface ExtractedSiteMeta {
  title: string;
  description: string;
  h1Count: number;
  h1Text: string;
  wordCount: number;
  imageCount: number;
  imagesWithoutAlt: number;
  hasViewport: boolean;
  hasHttps: boolean;
  hasCanonical: boolean;
  hasOpenGraph: boolean;
  hasLocalBusinessSchema: boolean;
  schemaTypes: string[];
  hasPhoneLink: boolean;
  hasWhatsAppLink: boolean;
  hasForm: boolean;
  hasLegalNotice: boolean;
  hasPrivacyPolicy: boolean;
  hasCookieNotice: boolean;
  securityHeaders: {
    hsts: boolean;
    xFrameOptions: boolean;
    contentTypeOptions: boolean;
    csp: boolean;
  };
  httpStatus: number;
  ttfbMs: number;
  htmlSizeKb: number;
  detectedPhones: string[];
  detectedEmails: string[];
}

export interface AuditReport {
  id: string;
  url: string;
  hostname: string;
  vertical: SmbVertical;
  createdAt: string;
  scanMode: "live" | "snapshot";
  scanNote?: string;
  aiEngine: "deterministic-heuristic" | "amazon-bedrock-nova";
  scores: {
    overall: number;
    performance: number;
    seo: number;
    conversion: number;
    compliance: number;
  };
  revenue: {
    monthlyVisitors: number;
    avgTicketEur: number;
    baselineConversionRate: number;
    estimatedLeakPct: number;
    estimatedMonthlyLostLeads: number;
    estimatedMonthlyLeakEur: number;
    estimatedAnnualLeakEur: number;
  };
  meta: ExtractedSiteMeta;
  signals: AuditSignal[];
  actionPlan: ActionPlanItem[];
  patches: CodePatch[];
  executiveSummaryEn: string;
  executiveSummaryEs: string;
}

export interface AuditHistoryItem {
  id: string;
  url: string;
  hostname: string;
  vertical: SmbVertical;
  overallScore: number;
  estimatedMonthlyLeakEur: number;
  ttfbMs: number;
  scanMode: "live" | "snapshot";
  createdAt: string;
}

export interface CompetitorComparison {
  primary: AuditReport;
  competitor: AuditReport;
  scoreDelta: number;
  pillarDeltas: {
    performance: number;
    seo: number;
    conversion: number;
    compliance: number;
  };
  winningAdvantagesEn: string[];
  winningAdvantagesEs: string[];
  gapsToCloseEn: string[];
  gapsToCloseEs: string[];
}
