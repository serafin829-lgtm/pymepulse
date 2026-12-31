-- PymePulse — AWS Amplify PostgreSQL 17 Initial Schema
-- Automatically applied by `aws amplifygen3 deploy` on every backend branch.
-- All tables are accessed only by signed server-side requests. The server isolates each visitor.

CREATE TABLE IF NOT EXISTS public.industry_benchmarks (
  vertical TEXT PRIMARY KEY,
  label_en TEXT NOT NULL,
  label_es TEXT NOT NULL,
  avg_monthly_visitors INTEGER NOT NULL,
  avg_ticket_eur NUMERIC(10, 2) NOT NULL,
  baseline_conversion_rate NUMERIC(5, 4) NOT NULL,
  top_quartile_score INTEGER NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.site_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id TEXT NOT NULL,
  url TEXT NOT NULL,
  hostname TEXT NOT NULL,
  vertical TEXT NOT NULL REFERENCES industry_benchmarks(vertical),
  scan_mode TEXT NOT NULL CHECK (scan_mode IN ('live', 'snapshot')),
  overall_score INTEGER NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
  performance_score INTEGER NOT NULL CHECK (performance_score BETWEEN 0 AND 100),
  seo_score INTEGER NOT NULL CHECK (seo_score BETWEEN 0 AND 100),
  conversion_score INTEGER NOT NULL CHECK (conversion_score BETWEEN 0 AND 100),
  compliance_score INTEGER NOT NULL CHECK (compliance_score BETWEEN 0 AND 100),
  ttfb_ms INTEGER NOT NULL,
  estimated_monthly_leak_eur INTEGER NOT NULL,
  estimated_monthly_lost_leads INTEGER NOT NULL,
  report_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_site_audits_hostname_created
  ON site_audits (hostname, created_at DESC);

CREATE TABLE IF NOT EXISTS public.action_progress (
  audit_id UUID NOT NULL REFERENCES site_audits(id) ON DELETE CASCADE,
  action_id TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  PRIMARY KEY (audit_id, action_id)
);

-- Keep audit data private: browsers have no direct access to these tables.
ALTER TABLE industry_benchmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE action_progress ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE industry_benchmarks, site_audits, action_progress FROM anon, authenticated;
GRANT SELECT ON TABLE industry_benchmarks TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE site_audits TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE action_progress TO service_role;

CREATE INDEX idx_site_audits_owner_created ON site_audits (owner_id, created_at DESC);
