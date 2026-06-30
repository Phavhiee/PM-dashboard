-- supabase/migrations/006_releases_stakeholders_resources.sql
-- Release management, stakeholder portal links, and resource management.

-- ─── Releases ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.releases (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  version       TEXT NOT NULL,
  product_id    UUID REFERENCES products(id) ON DELETE SET NULL,
  project_id    UUID REFERENCES projects(id) ON DELETE SET NULL,
  owner_id      UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status        release_status NOT NULL DEFAULT 'planning',
  environment   environment_type NOT NULL DEFAULT 'production',
  planned_date  DATE,
  actual_date   DATE,
  release_notes TEXT,
  changelog     TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_releases_product  ON releases(product_id);
CREATE INDEX idx_releases_project  ON releases(project_id);
CREATE INDEX idx_releases_status   ON releases(status);
CREATE INDEX idx_releases_planned  ON releases(planned_date);

CREATE TRIGGER trg_releases_updated_at
  BEFORE UPDATE ON releases
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ─── Release Items ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.release_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  release_id  UUID NOT NULL REFERENCES releases(id) ON DELETE CASCADE,
  type        TEXT NOT NULL DEFAULT 'feature'
                CHECK (type IN ('feature','bug_fix','improvement','breaking_change','security','chore')),
  title       TEXT NOT NULL,
  description TEXT,
  task_id     UUID REFERENCES tasks(id) ON DELETE SET NULL,
  ticket_id   UUID REFERENCES tickets(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_release_items_release ON release_items(release_id);

-- ─── Release Approvals ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.release_approvals (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  release_id  UUID NOT NULL REFERENCES releases(id) ON DELETE CASCADE,
  approver_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status      approval_status NOT NULL DEFAULT 'pending',
  notes       TEXT,
  approved_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(release_id, approver_id)
);

CREATE INDEX idx_release_approvals_release  ON release_approvals(release_id);
CREATE INDEX idx_release_approvals_approver ON release_approvals(approver_id);

-- ─── Stakeholder Portal Links ─────────────────────────────────────────────────
-- Generates a shareable, token-gated read-only view for external stakeholders.
CREATE TABLE IF NOT EXISTS public.stakeholder_portal_links (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL,
  description  TEXT,
  token        TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  created_by   UUID REFERENCES profiles(id) ON DELETE SET NULL,
  product_ids  UUID[] NOT NULL DEFAULT '{}',
  project_ids  UUID[] NOT NULL DEFAULT '{}',
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at   TIMESTAMPTZ,
  view_count   INTEGER NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_portal_links_token     ON stakeholder_portal_links(token);
CREATE INDEX idx_portal_links_created   ON stakeholder_portal_links(created_by);
CREATE INDEX idx_portal_links_active    ON stakeholder_portal_links(is_active);

CREATE TRIGGER trg_portal_links_updated_at
  BEFORE UPDATE ON stakeholder_portal_links
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ─── Resource Allocations ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.resource_allocations (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                  UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  project_id               UUID REFERENCES projects(id) ON DELETE CASCADE,
  product_id               UUID REFERENCES products(id) ON DELETE SET NULL,
  allocated_hours_per_week DECIMAL(8,2) NOT NULL CHECK (allocated_hours_per_week > 0),
  start_date               DATE NOT NULL,
  end_date                 DATE,
  role                     TEXT,
  notes                    TEXT,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_allocation_dates CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE INDEX idx_allocations_user    ON resource_allocations(user_id);
CREATE INDEX idx_allocations_project ON resource_allocations(project_id);
CREATE INDEX idx_allocations_dates   ON resource_allocations(start_date, end_date);

CREATE TRIGGER trg_allocations_updated_at
  BEFORE UPDATE ON resource_allocations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
