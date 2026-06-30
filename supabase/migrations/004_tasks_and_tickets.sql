-- supabase/migrations/004_tasks_and_tickets.sql
-- Task management and ticket/support management tables.

-- ─── Tasks ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.tasks (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL,
  description  TEXT,
  project_id   UUID REFERENCES projects(id) ON DELETE CASCADE,
  product_id   UUID REFERENCES products(id) ON DELETE SET NULL,
  assignee_id  UUID REFERENCES profiles(id) ON DELETE SET NULL,
  reporter_id  UUID REFERENCES profiles(id) ON DELETE SET NULL,
  parent_id    UUID REFERENCES tasks(id) ON DELETE CASCADE,  -- for subtasks
  status       task_status NOT NULL DEFAULT 'todo',
  priority     priority_level NOT NULL DEFAULT 'medium',
  type         task_type NOT NULL DEFAULT 'task',
  story_points INTEGER,
  due_date     DATE,
  labels       TEXT[] NOT NULL DEFAULT '{}',
  position     INTEGER NOT NULL DEFAULT 0,
  sprint       TEXT,
  estimated_hours DECIMAL(8,2),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tasks_project    ON tasks(project_id);
CREATE INDEX idx_tasks_product    ON tasks(product_id);
CREATE INDEX idx_tasks_assignee   ON tasks(assignee_id);
CREATE INDEX idx_tasks_reporter   ON tasks(reporter_id);
CREATE INDEX idx_tasks_parent     ON tasks(parent_id);
CREATE INDEX idx_tasks_status     ON tasks(status);
CREATE INDEX idx_tasks_due        ON tasks(due_date);
CREATE INDEX idx_tasks_gin_labels ON tasks USING gin(labels);

CREATE TRIGGER trg_tasks_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ─── Task Comments ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.task_comments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id    UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_task_comments_task ON task_comments(task_id);
CREATE INDEX idx_task_comments_user ON task_comments(user_id);

CREATE TRIGGER trg_task_comments_updated_at
  BEFORE UPDATE ON task_comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ─── Task Attachments ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.task_attachments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id     UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  file_name   TEXT NOT NULL,
  file_url    TEXT NOT NULL,
  file_type   TEXT,
  file_size   BIGINT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_task_attachments_task ON task_attachments(task_id);

-- ─── Task Time Logs ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.task_time_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id      UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  hours_logged DECIMAL(8,2) NOT NULL CHECK (hours_logged > 0),
  description  TEXT,
  logged_date  DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_time_logs_task ON task_time_logs(task_id);
CREATE INDEX idx_time_logs_user ON task_time_logs(user_id);
CREATE INDEX idx_time_logs_date ON task_time_logs(logged_date);

-- ─── Tickets ──────────────────────────────────────────────────────────────────
-- SLA deadlines (from ticket creation):
--   Critical = 4 hours, High = 8 hours, Medium = 24 hours, Low = 72 hours
CREATE TABLE IF NOT EXISTS public.tickets (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number        SERIAL UNIQUE,  -- human-readable TKT-XXXX
  title                TEXT NOT NULL,
  description          TEXT,
  type                 ticket_type NOT NULL DEFAULT 'bug',
  status               ticket_status NOT NULL DEFAULT 'open',
  priority             priority_level NOT NULL DEFAULT 'medium',
  severity             priority_level NOT NULL DEFAULT 'medium',
  product_id           UUID REFERENCES products(id) ON DELETE SET NULL,
  project_id           UUID REFERENCES projects(id) ON DELETE SET NULL,
  reporter_id          UUID REFERENCES profiles(id) ON DELETE SET NULL,
  assignee_id          UUID REFERENCES profiles(id) ON DELETE SET NULL,
  sla_deadline         TIMESTAMPTZ,
  sla_breached         BOOLEAN NOT NULL DEFAULT FALSE,
  resolved_at          TIMESTAMPTZ,
  resolution_notes     TEXT,
  environment          TEXT,
  steps_to_reproduce   TEXT,
  expected_behaviour   TEXT,
  actual_behaviour     TEXT,
  labels               TEXT[] NOT NULL DEFAULT '{}',
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tickets_product   ON tickets(product_id);
CREATE INDEX idx_tickets_project   ON tickets(project_id);
CREATE INDEX idx_tickets_reporter  ON tickets(reporter_id);
CREATE INDEX idx_tickets_assignee  ON tickets(assignee_id);
CREATE INDEX idx_tickets_status    ON tickets(status);
CREATE INDEX idx_tickets_priority  ON tickets(priority);
CREATE INDEX idx_tickets_sla       ON tickets(sla_deadline) WHERE sla_breached = FALSE;

CREATE TRIGGER trg_tickets_updated_at
  BEFORE UPDATE ON tickets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Auto-set SLA deadline based on priority
CREATE OR REPLACE FUNCTION set_ticket_sla()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.sla_deadline IS NULL THEN
    NEW.sla_deadline = NEW.created_at + (
      CASE NEW.priority
        WHEN 'critical' THEN INTERVAL '4 hours'
        WHEN 'high'     THEN INTERVAL '8 hours'
        WHEN 'medium'   THEN INTERVAL '24 hours'
        WHEN 'low'      THEN INTERVAL '72 hours'
      END
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tickets_set_sla
  BEFORE INSERT ON tickets
  FOR EACH ROW EXECUTE FUNCTION set_ticket_sla();

-- ─── Ticket Comments ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ticket_comments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id   UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  is_internal BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ticket_comments_ticket ON ticket_comments(ticket_id);
CREATE INDEX idx_ticket_comments_user   ON ticket_comments(user_id);

CREATE TRIGGER trg_ticket_comments_updated_at
  BEFORE UPDATE ON ticket_comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ─── Ticket Attachments ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ticket_attachments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id  UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  file_name  TEXT NOT NULL,
  file_url   TEXT NOT NULL,
  file_type  TEXT,
  file_size  BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ticket_attachments_ticket ON ticket_attachments(ticket_id);
