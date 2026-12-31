-- PymePulse — scope saved 30-day plan progress to each visitor.
-- New migration (never edit an applied one): adds the visitor owner to action_progress,
-- indexes it, and keeps browser roles locked out. Only signed server-side requests read or write it.

ALTER TABLE public.action_progress
  ADD COLUMN IF NOT EXISTS owner_id TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_action_progress_owner_audit
  ON public.action_progress (owner_id, audit_id);

-- Foreign key audit_id -> site_audits(id): keep cascading deletes fast.
CREATE INDEX IF NOT EXISTS idx_action_progress_audit
  ON public.action_progress (audit_id);

ALTER TABLE public.action_progress ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.action_progress FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.action_progress TO service_role;
