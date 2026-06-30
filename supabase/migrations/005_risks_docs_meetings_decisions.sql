-- supabase/migrations/005_risks_docs_meetings_decisions.sql
-- Risk register, documentation hub, meeting center, and decision register.

-- ─── Risks ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.risks (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title               TEXT NOT NULL,
  description         TEXT,
  product_id          UUID REFERENCES products(id) ON DELETE SET NULL,
  project_id          UUID REFERENCES projects(id) ON DELETE SET NULL,
  owner_id            UUID REFERENCES profiles(id) ON DELETE SET NULL,
  category            risk_category NOT NULL DEFAULT 'technical',
  status              risk_status NOT NULL DEFAULT 'identified',
  probability         INTEGER NOT NULL DEFAULT 3 CHECK (probability BETWEEN 1 AND 5),
  impact              INTEGER NOT NULL DEFAULT 3 CHECK (impact BETWEEN 1 AND 5),
  -- severity is derived: probability * impact (1-25 scale)
  mitigation_plan     TEXT,
  contingency_plan    TEXT,
  due_date            DATE,
  reviewed_at         TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Computed severity column
  CONSTRAINT chk_risk_fields CHECK (probability >= 1 AND probability <= 5 AND impact >= 1 AND impact <= 5)
);

-- Computed severity as a generated column
ALTER TABLE risks ADD COLUMN IF NOT EXISTS
  severity INTEGER GENERATED ALWAYS AS (probability * impact) STORED;

CREATE INDEX idx_risks_product   ON risks(product_id);
CREATE INDEX idx_risks_project   ON risks(project_id);
CREATE INDEX idx_risks_owner     ON risks(owner_id);
CREATE INDEX idx_risks_status    ON risks(status);
CREATE INDEX idx_risks_severity  ON risks(severity);

CREATE TRIGGER trg_risks_updated_at
  BEFORE UPDATE ON risks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ─── Risk Mitigations ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.risk_mitigations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  risk_id     UUID NOT NULL REFERENCES risks(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  owner_id    UUID REFERENCES profiles(id) ON DELETE SET NULL,
  due_date    DATE,
  status      TEXT NOT NULL DEFAULT 'open'
                CHECK (status IN ('open','in_progress','completed','cancelled')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_risk_mitigations_risk ON risk_mitigations(risk_id);

CREATE TRIGGER trg_risk_mitigations_updated_at
  BEFORE UPDATE ON risk_mitigations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ─── Documents ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.documents (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title            TEXT NOT NULL,
  type             document_type NOT NULL DEFAULT 'other',
  content          TEXT,               -- stored as markdown
  product_id       UUID REFERENCES products(id) ON DELETE SET NULL,
  project_id       UUID REFERENCES projects(id) ON DELETE SET NULL,
  author_id        UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status           document_status NOT NULL DEFAULT 'draft',
  tags             TEXT[] NOT NULL DEFAULT '{}',
  current_version  INTEGER NOT NULL DEFAULT 1,
  search_vector    TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(title,'') || ' ' || coalesce(content,''))
  ) STORED,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_documents_product ON documents(product_id);
CREATE INDEX idx_documents_project ON documents(project_id);
CREATE INDEX idx_documents_author  ON documents(author_id);
CREATE INDEX idx_documents_status  ON documents(status);
CREATE INDEX idx_documents_gin_tags ON documents USING gin(tags);
CREATE INDEX idx_documents_fts     ON documents USING gin(search_vector);

CREATE TRIGGER trg_documents_updated_at
  BEFORE UPDATE ON documents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ─── Document Versions ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.document_versions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id    UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  content        TEXT NOT NULL,
  change_summary TEXT,
  author_id      UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(document_id, version_number)
);

CREATE INDEX idx_doc_versions_document ON document_versions(document_id);

-- ─── Meetings ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.meetings (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title            TEXT NOT NULL,
  description      TEXT,
  product_id       UUID REFERENCES products(id) ON DELETE SET NULL,
  project_id       UUID REFERENCES projects(id) ON DELETE SET NULL,
  facilitator_id   UUID REFERENCES profiles(id) ON DELETE SET NULL,
  scheduled_at     TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  location         TEXT,
  meeting_url      TEXT,
  status           meeting_status NOT NULL DEFAULT 'scheduled',
  agenda           TEXT,
  notes            TEXT,    -- markdown, filled in post-meeting
  ai_summary       TEXT,    -- AI-generated summary
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_meetings_product      ON meetings(product_id);
CREATE INDEX idx_meetings_project      ON meetings(project_id);
CREATE INDEX idx_meetings_facilitator  ON meetings(facilitator_id);
CREATE INDEX idx_meetings_scheduled    ON meetings(scheduled_at);

CREATE TRIGGER trg_meetings_updated_at
  BEFORE UPDATE ON meetings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ─── Meeting Attendees ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.meeting_attendees (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status     attendee_status NOT NULL DEFAULT 'invited',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(meeting_id, user_id)
);

CREATE INDEX idx_meeting_attendees_meeting ON meeting_attendees(meeting_id);
CREATE INDEX idx_meeting_attendees_user    ON meeting_attendees(user_id);

-- ─── Meeting Action Items ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.meeting_action_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id  UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  assignee_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  due_date    DATE,
  status      TEXT NOT NULL DEFAULT 'open'
                CHECK (status IN ('open','in_progress','completed','cancelled')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_action_items_meeting  ON meeting_action_items(meeting_id);
CREATE INDEX idx_action_items_assignee ON meeting_action_items(assignee_id);

CREATE TRIGGER trg_action_items_updated_at
  BEFORE UPDATE ON meeting_action_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ─── Decision Register ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.decisions (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title                   TEXT NOT NULL,
  description             TEXT,
  product_id              UUID REFERENCES products(id) ON DELETE SET NULL,
  project_id              UUID REFERENCES projects(id) ON DELETE SET NULL,
  owner_id                UUID REFERENCES profiles(id) ON DELETE SET NULL,
  linked_meeting_id       UUID REFERENCES meetings(id) ON DELETE SET NULL,
  decision_date           DATE NOT NULL DEFAULT CURRENT_DATE,
  impact                  impact_level NOT NULL DEFAULT 'medium',
  status                  decision_status NOT NULL DEFAULT 'decided',
  reason                  TEXT,
  alternatives_considered TEXT,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_decisions_product ON decisions(product_id);
CREATE INDEX idx_decisions_project ON decisions(project_id);
CREATE INDEX idx_decisions_owner   ON decisions(owner_id);
CREATE INDEX idx_decisions_date    ON decisions(decision_date);

CREATE TRIGGER trg_decisions_updated_at
  BEFORE UPDATE ON decisions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
