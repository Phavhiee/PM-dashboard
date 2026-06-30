-- supabase/migrations/007_notifications_reports_ai.sql
-- Notifications, reporting, weekly executive updates, and AI interaction tracking.

-- ─── Notifications ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.notifications (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type           notification_type NOT NULL DEFAULT 'general',
  title          TEXT NOT NULL,
  message        TEXT,
  is_read        BOOLEAN NOT NULL DEFAULT FALSE,
  link           TEXT,
  related_id     UUID,
  related_type   TEXT,   -- 'task' | 'ticket' | 'risk' | 'release' | 'meeting' | 'weekly_update'
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user    ON notifications(user_id);
CREATE INDEX idx_notifications_unread  ON notifications(user_id, is_read) WHERE is_read = FALSE;
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);

-- ─── Weekly Executive Updates ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.weekly_executive_updates (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_start_date   DATE NOT NULL,
  week_end_date     DATE NOT NULL,
  title             TEXT NOT NULL,
  status            weekly_update_status NOT NULL DEFAULT 'draft',
  -- Raw data snapshot used as AI context (stored before AI call)
  data_snapshot     JSONB NOT NULL DEFAULT '{}',
  -- AI-generated draft content (markdown)
  generated_content TEXT,
  -- User-edited version (markdown)
  edited_content    TEXT,
  author_id         UUID REFERENCES profiles(id) ON DELETE SET NULL,
  reviewed_by       UUID REFERENCES profiles(id) ON DELETE SET NULL,
  reviewed_at       TIMESTAMPTZ,
  sent_at           TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_week_dates CHECK (week_end_date >= week_start_date)
);

CREATE INDEX idx_weekly_updates_week   ON weekly_executive_updates(week_start_date);
CREATE INDEX idx_weekly_updates_status ON weekly_executive_updates(status);
CREATE INDEX idx_weekly_updates_author ON weekly_executive_updates(author_id);

CREATE TRIGGER trg_weekly_updates_updated_at
  BEFORE UPDATE ON weekly_executive_updates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ─── Reports ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.reports (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title             TEXT NOT NULL,
  type              TEXT NOT NULL DEFAULT 'custom'
                      CHECK (type IN ('executive','project','product','ticket','risk','resource','custom')),
  parameters        JSONB NOT NULL DEFAULT '{}',
  generated_content TEXT,
  author_id         UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reports_author ON reports(author_id);
CREATE INDEX idx_reports_type   ON reports(type);

-- ─── AI Interactions ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ai_interactions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  mode         ai_mode NOT NULL DEFAULT 'copilot',
  prompt       TEXT NOT NULL,
  response     TEXT,
  tokens_used  INTEGER,
  product_id   UUID REFERENCES products(id) ON DELETE SET NULL,
  project_id   UUID REFERENCES projects(id) ON DELETE SET NULL,
  metadata     JSONB NOT NULL DEFAULT '{}',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ai_interactions_user    ON ai_interactions(user_id);
CREATE INDEX idx_ai_interactions_mode    ON ai_interactions(mode);
CREATE INDEX idx_ai_interactions_created ON ai_interactions(created_at DESC);

-- ─── AI Rate Limits ───────────────────────────────────────────────────────────
-- Tracks per-user rate limiting: max 1 AI call per minute.
CREATE TABLE IF NOT EXISTS public.ai_rate_limits (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  last_request_at     TIMESTAMPTZ,
  request_count_today INTEGER NOT NULL DEFAULT 0,
  count_reset_at      DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ai_rate_limits_user ON ai_rate_limits(user_id);

CREATE TRIGGER trg_ai_rate_limits_updated_at
  BEFORE UPDATE ON ai_rate_limits
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to check and update rate limit (called from API routes via service role)
CREATE OR REPLACE FUNCTION public.check_ai_rate_limit(p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_record ai_rate_limits;
  v_now TIMESTAMPTZ := NOW();
  v_allowed BOOLEAN := TRUE;
  v_seconds_until_reset INTEGER := 0;
BEGIN
  SELECT * INTO v_record FROM ai_rate_limits WHERE user_id = p_user_id;

  IF NOT FOUND THEN
    INSERT INTO ai_rate_limits (user_id, last_request_at, request_count_today, count_reset_at)
    VALUES (p_user_id, v_now, 1, CURRENT_DATE);
    RETURN jsonb_build_object('allowed', TRUE, 'seconds_until_reset', 0);
  END IF;

  -- Reset daily count if new day
  IF v_record.count_reset_at < CURRENT_DATE THEN
    UPDATE ai_rate_limits
    SET request_count_today = 1, count_reset_at = CURRENT_DATE, last_request_at = v_now
    WHERE user_id = p_user_id;
    RETURN jsonb_build_object('allowed', TRUE, 'seconds_until_reset', 0);
  END IF;

  -- Check 1-per-minute throttle
  IF v_record.last_request_at IS NOT NULL AND
     (v_now - v_record.last_request_at) < INTERVAL '60 seconds' THEN
    v_allowed := FALSE;
    v_seconds_until_reset := 60 - EXTRACT(EPOCH FROM (v_now - v_record.last_request_at))::INTEGER;
  ELSE
    UPDATE ai_rate_limits
    SET last_request_at = v_now, request_count_today = request_count_today + 1
    WHERE user_id = p_user_id;
  END IF;

  RETURN jsonb_build_object('allowed', v_allowed, 'seconds_until_reset', v_seconds_until_reset);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
