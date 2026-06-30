-- supabase/migrations/001_extensions_and_enums.sql
-- Run this first. Sets up PostgreSQL extensions and all enum types.

-- ─── Extensions ──────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- trigram indexes for full-text search
CREATE EXTENSION IF NOT EXISTS "unaccent";  -- accent-insensitive search

-- ─── Enums ───────────────────────────────────────────────────────────────────

CREATE TYPE user_role AS ENUM (
  'super_admin',
  'product_manager',
  'project_manager',
  'team_lead',
  'developer',
  'qa',
  'support_agent',
  'stakeholder',
  'executive'
);

CREATE TYPE product_status AS ENUM (
  'planning',
  'active',
  'archived',
  'sunset'
);

CREATE TYPE health_status AS ENUM (
  'healthy',
  'at_risk',
  'critical',
  'unknown'
);

CREATE TYPE project_status AS ENUM (
  'planning',
  'active',
  'at_risk',
  'delayed',
  'completed',
  'cancelled'
);

CREATE TYPE priority_level AS ENUM (
  'low',
  'medium',
  'high',
  'critical'
);

CREATE TYPE task_status AS ENUM (
  'todo',
  'in_progress',
  'in_review',
  'done',
  'cancelled'
);

CREATE TYPE task_type AS ENUM (
  'task',
  'story',
  'bug',
  'epic'
);

CREATE TYPE ticket_type AS ENUM (
  'bug',
  'incident',
  'feature_request',
  'change_request',
  'service_request',
  'enhancement',
  'uat_feedback'
);

CREATE TYPE ticket_status AS ENUM (
  'open',
  'in_progress',
  'pending',
  'resolved',
  'closed',
  'cancelled'
);

CREATE TYPE risk_category AS ENUM (
  'technical',
  'business',
  'operational',
  'financial',
  'compliance',
  'external'
);

CREATE TYPE risk_status AS ENUM (
  'identified',
  'assessed',
  'mitigated',
  'accepted',
  'closed'
);

CREATE TYPE document_type AS ENUM (
  'prd',
  'brd',
  'sop',
  'meeting_notes',
  'technical',
  'other'
);

CREATE TYPE document_status AS ENUM (
  'draft',
  'review',
  'approved',
  'archived'
);

CREATE TYPE meeting_status AS ENUM (
  'scheduled',
  'in_progress',
  'completed',
  'cancelled'
);

CREATE TYPE attendee_status AS ENUM (
  'invited',
  'confirmed',
  'declined',
  'attended'
);

CREATE TYPE decision_status AS ENUM (
  'proposed',
  'decided',
  'implemented',
  'reversed'
);

CREATE TYPE impact_level AS ENUM (
  'low',
  'medium',
  'high',
  'critical'
);

CREATE TYPE release_status AS ENUM (
  'planning',
  'ready',
  'in_progress',
  'deployed',
  'rolled_back'
);

CREATE TYPE environment_type AS ENUM (
  'development',
  'staging',
  'production'
);

CREATE TYPE approval_status AS ENUM (
  'pending',
  'approved',
  'rejected'
);

CREATE TYPE notification_type AS ENUM (
  'task_assigned',
  'risk_added',
  'deadline_approaching',
  'milestone_reached',
  'ticket_assigned',
  'release_deployed',
  'mention',
  'weekly_update',
  'sla_breach',
  'general'
);

CREATE TYPE ai_mode AS ENUM (
  'copilot',
  'prd_generator',
  'sprint_planner',
  'meeting_summary',
  'executive_report',
  'risk_detector',
  'ticket_prioritizer',
  'weekly_update'
);

CREATE TYPE weekly_update_status AS ENUM (
  'draft',
  'reviewed',
  'sent'
);

-- ─── Shared trigger function for updated_at ───────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
