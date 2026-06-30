-- supabase/migrations/008_rls_policies.sql
-- Row-Level Security policies for every table.
-- Run LAST, after all tables are created.

-- ═══════════════════════════════════════════════════════════════════════════════
-- PROFILES
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles: authenticated users can read all"
  ON profiles FOR SELECT TO authenticated USING (true);

CREATE POLICY "profiles: users can update their own profile"
  ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- The SECURITY DEFINER trigger handles inserts; this policy allows it.
CREATE POLICY "profiles: service role can insert"
  ON profiles FOR INSERT WITH CHECK (true);

-- ═══════════════════════════════════════════════════════════════════════════════
-- PRODUCT CATEGORIES
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "product_categories: all authenticated can read"
  ON product_categories FOR SELECT TO authenticated USING (true);

CREATE POLICY "product_categories: only admins/pm can write"
  ON product_categories FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_pm());

CREATE POLICY "product_categories: only admins/pm can update"
  ON product_categories FOR UPDATE TO authenticated
  USING (public.is_admin_or_pm());

CREATE POLICY "product_categories: only admins can delete"
  ON product_categories FOR DELETE TO authenticated
  USING (public.is_super_admin());

-- ═══════════════════════════════════════════════════════════════════════════════
-- PRODUCTS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "products: all authenticated can read"
  ON products FOR SELECT TO authenticated USING (true);

CREATE POLICY "products: admins/pm can create"
  ON products FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_pm());

CREATE POLICY "products: admins/pm can update"
  ON products FOR UPDATE TO authenticated
  USING (public.is_admin_or_pm());

CREATE POLICY "products: only admins can delete"
  ON products FOR DELETE TO authenticated
  USING (public.is_super_admin());

-- ═══════════════════════════════════════════════════════════════════════════════
-- PRODUCT KPIS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.product_kpis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "product_kpis: all authenticated can read"
  ON product_kpis FOR SELECT TO authenticated USING (true);

CREATE POLICY "product_kpis: admins/pm can write"
  ON product_kpis FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_pm());

CREATE POLICY "product_kpis: admins/pm can update"
  ON product_kpis FOR UPDATE TO authenticated
  USING (public.is_admin_or_pm());

CREATE POLICY "product_kpis: admins/pm can delete"
  ON product_kpis FOR DELETE TO authenticated
  USING (public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- PRODUCT MEMBERS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.product_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "product_members: all authenticated can read"
  ON product_members FOR SELECT TO authenticated USING (true);

CREATE POLICY "product_members: admins/pm can manage"
  ON product_members FOR ALL TO authenticated
  USING (public.is_admin_or_pm()) WITH CHECK (public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- PROJECTS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "projects: all authenticated can read"
  ON projects FOR SELECT TO authenticated USING (true);

CREATE POLICY "projects: admins/pm/project_manager can create"
  ON projects FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role() IN ('super_admin','product_manager','project_manager'));

CREATE POLICY "projects: admins/pm/project_manager can update"
  ON projects FOR UPDATE TO authenticated
  USING (
    public.get_user_role() IN ('super_admin','product_manager','project_manager')
    OR owner_id = auth.uid()
  );

CREATE POLICY "projects: only admins can delete"
  ON projects FOR DELETE TO authenticated
  USING (public.is_super_admin());

-- ═══════════════════════════════════════════════════════════════════════════════
-- PROJECT MILESTONES
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "milestones: all authenticated can read"
  ON project_milestones FOR SELECT TO authenticated USING (true);

CREATE POLICY "milestones: pm/project_manager/team_lead can write"
  ON project_milestones FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role() IN ('super_admin','product_manager','project_manager','team_lead'));

CREATE POLICY "milestones: pm/project_manager/team_lead can update"
  ON project_milestones FOR UPDATE TO authenticated
  USING (public.get_user_role() IN ('super_admin','product_manager','project_manager','team_lead'));

CREATE POLICY "milestones: admins/pm can delete"
  ON project_milestones FOR DELETE TO authenticated
  USING (public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- PROJECT MEMBERS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "project_members: all authenticated can read"
  ON project_members FOR SELECT TO authenticated USING (true);

CREATE POLICY "project_members: admins/pm/project_manager can manage"
  ON project_members FOR ALL TO authenticated
  USING (public.get_user_role() IN ('super_admin','product_manager','project_manager'))
  WITH CHECK (public.get_user_role() IN ('super_admin','product_manager','project_manager'));

-- ═══════════════════════════════════════════════════════════════════════════════
-- TASKS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tasks: all authenticated can read"
  ON tasks FOR SELECT TO authenticated USING (true);

CREATE POLICY "tasks: non-readonly users can create"
  ON tasks FOR INSERT TO authenticated
  WITH CHECK (NOT public.is_read_only());

CREATE POLICY "tasks: assignee/reporter/leads can update"
  ON tasks FOR UPDATE TO authenticated
  USING (
    assignee_id = auth.uid()
    OR reporter_id = auth.uid()
    OR public.get_user_role() IN ('super_admin','product_manager','project_manager','team_lead')
  );

CREATE POLICY "tasks: admins/pm can delete"
  ON tasks FOR DELETE TO authenticated
  USING (public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- TASK COMMENTS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "task_comments: all authenticated can read"
  ON task_comments FOR SELECT TO authenticated USING (true);

CREATE POLICY "task_comments: non-readonly can create"
  ON task_comments FOR INSERT TO authenticated
  WITH CHECK (NOT public.is_read_only() AND user_id = auth.uid());

CREATE POLICY "task_comments: authors can update their own"
  ON task_comments FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "task_comments: authors/admins can delete"
  ON task_comments FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_super_admin());

-- ═══════════════════════════════════════════════════════════════════════════════
-- TASK ATTACHMENTS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.task_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "task_attachments: all authenticated can read"
  ON task_attachments FOR SELECT TO authenticated USING (true);

CREATE POLICY "task_attachments: non-readonly can upload"
  ON task_attachments FOR INSERT TO authenticated
  WITH CHECK (NOT public.is_read_only() AND user_id = auth.uid());

CREATE POLICY "task_attachments: uploader/admins can delete"
  ON task_attachments FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- TASK TIME LOGS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.task_time_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "time_logs: all authenticated can read"
  ON task_time_logs FOR SELECT TO authenticated USING (true);

CREATE POLICY "time_logs: non-readonly can create own"
  ON task_time_logs FOR INSERT TO authenticated
  WITH CHECK (NOT public.is_read_only() AND user_id = auth.uid());

CREATE POLICY "time_logs: owners/admins can delete"
  ON task_time_logs FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- TICKETS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tickets: all authenticated can read"
  ON tickets FOR SELECT TO authenticated USING (true);

CREATE POLICY "tickets: non-readonly can create"
  ON tickets FOR INSERT TO authenticated
  WITH CHECK (NOT public.is_read_only());

CREATE POLICY "tickets: assignee/reporter/support/leads can update"
  ON tickets FOR UPDATE TO authenticated
  USING (
    assignee_id = auth.uid()
    OR reporter_id = auth.uid()
    OR public.get_user_role() IN ('super_admin','product_manager','project_manager','team_lead','support_agent')
  );

CREATE POLICY "tickets: admins can delete"
  ON tickets FOR DELETE TO authenticated
  USING (public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- TICKET COMMENTS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.ticket_comments ENABLE ROW LEVEL SECURITY;

-- External stakeholders cannot see internal notes
CREATE POLICY "ticket_comments: users see non-internal or own"
  ON ticket_comments FOR SELECT TO authenticated
  USING (
    NOT is_internal
    OR user_id = auth.uid()
    OR public.get_user_role() IN ('super_admin','product_manager','project_manager','team_lead','support_agent','qa')
  );

CREATE POLICY "ticket_comments: non-readonly can create"
  ON ticket_comments FOR INSERT TO authenticated
  WITH CHECK (NOT public.is_read_only() AND user_id = auth.uid());

CREATE POLICY "ticket_comments: authors can update"
  ON ticket_comments FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "ticket_comments: authors/admins can delete"
  ON ticket_comments FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_super_admin());

-- ═══════════════════════════════════════════════════════════════════════════════
-- TICKET ATTACHMENTS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.ticket_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ticket_attachments: all authenticated can read"
  ON ticket_attachments FOR SELECT TO authenticated USING (true);

CREATE POLICY "ticket_attachments: non-readonly can upload"
  ON ticket_attachments FOR INSERT TO authenticated
  WITH CHECK (NOT public.is_read_only() AND user_id = auth.uid());

CREATE POLICY "ticket_attachments: uploader/admins can delete"
  ON ticket_attachments FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- RISKS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.risks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "risks: all authenticated can read"
  ON risks FOR SELECT TO authenticated USING (true);

CREATE POLICY "risks: non-readonly can create"
  ON risks FOR INSERT TO authenticated
  WITH CHECK (NOT public.is_read_only());

CREATE POLICY "risks: owner/leads/pm can update"
  ON risks FOR UPDATE TO authenticated
  USING (
    owner_id = auth.uid()
    OR public.get_user_role() IN ('super_admin','product_manager','project_manager','team_lead')
  );

CREATE POLICY "risks: admins/pm can delete"
  ON risks FOR DELETE TO authenticated
  USING (public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- RISK MITIGATIONS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.risk_mitigations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "risk_mitigations: all authenticated can read"
  ON risk_mitigations FOR SELECT TO authenticated USING (true);

CREATE POLICY "risk_mitigations: non-readonly can write"
  ON risk_mitigations FOR INSERT TO authenticated
  WITH CHECK (NOT public.is_read_only());

CREATE POLICY "risk_mitigations: owner/leads/pm can update"
  ON risk_mitigations FOR UPDATE TO authenticated
  USING (
    owner_id = auth.uid()
    OR public.get_user_role() IN ('super_admin','product_manager','project_manager','team_lead')
  );

CREATE POLICY "risk_mitigations: admins/pm can delete"
  ON risk_mitigations FOR DELETE TO authenticated
  USING (public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- DOCUMENTS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "documents: all authenticated can read"
  ON documents FOR SELECT TO authenticated USING (true);

CREATE POLICY "documents: non-readonly can create"
  ON documents FOR INSERT TO authenticated
  WITH CHECK (NOT public.is_read_only());

CREATE POLICY "documents: author/leads/pm can update"
  ON documents FOR UPDATE TO authenticated
  USING (
    author_id = auth.uid()
    OR public.get_user_role() IN ('super_admin','product_manager','project_manager','team_lead')
  );

CREATE POLICY "documents: admins/pm can delete"
  ON documents FOR DELETE TO authenticated
  USING (public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- DOCUMENT VERSIONS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.document_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "doc_versions: all authenticated can read"
  ON document_versions FOR SELECT TO authenticated USING (true);

CREATE POLICY "doc_versions: non-readonly can insert"
  ON document_versions FOR INSERT TO authenticated
  WITH CHECK (NOT public.is_read_only());

-- ═══════════════════════════════════════════════════════════════════════════════
-- MEETINGS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "meetings: all authenticated can read"
  ON meetings FOR SELECT TO authenticated USING (true);

CREATE POLICY "meetings: non-readonly can create"
  ON meetings FOR INSERT TO authenticated
  WITH CHECK (NOT public.is_read_only());

CREATE POLICY "meetings: facilitator/leads/pm can update"
  ON meetings FOR UPDATE TO authenticated
  USING (
    facilitator_id = auth.uid()
    OR public.get_user_role() IN ('super_admin','product_manager','project_manager','team_lead')
  );

CREATE POLICY "meetings: admins/pm can delete"
  ON meetings FOR DELETE TO authenticated
  USING (public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- MEETING ATTENDEES
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.meeting_attendees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "meeting_attendees: all authenticated can read"
  ON meeting_attendees FOR SELECT TO authenticated USING (true);

CREATE POLICY "meeting_attendees: leads/pm can manage"
  ON meeting_attendees FOR ALL TO authenticated
  USING (public.get_user_role() IN ('super_admin','product_manager','project_manager','team_lead'))
  WITH CHECK (public.get_user_role() IN ('super_admin','product_manager','project_manager','team_lead'));

-- Allow user to update own attendance status
CREATE POLICY "meeting_attendees: users can update own status"
  ON meeting_attendees FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

-- ═══════════════════════════════════════════════════════════════════════════════
-- MEETING ACTION ITEMS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.meeting_action_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "action_items: all authenticated can read"
  ON meeting_action_items FOR SELECT TO authenticated USING (true);

CREATE POLICY "action_items: non-readonly can create"
  ON meeting_action_items FOR INSERT TO authenticated
  WITH CHECK (NOT public.is_read_only());

CREATE POLICY "action_items: assignee/leads can update"
  ON meeting_action_items FOR UPDATE TO authenticated
  USING (
    assignee_id = auth.uid()
    OR public.get_user_role() IN ('super_admin','product_manager','project_manager','team_lead')
  );

CREATE POLICY "action_items: leads/pm can delete"
  ON meeting_action_items FOR DELETE TO authenticated
  USING (public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- DECISIONS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.decisions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "decisions: all authenticated can read"
  ON decisions FOR SELECT TO authenticated USING (true);

CREATE POLICY "decisions: leads/pm can create"
  ON decisions FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role() IN ('super_admin','product_manager','project_manager','team_lead'));

CREATE POLICY "decisions: owner/pm can update"
  ON decisions FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() OR public.is_admin_or_pm());

CREATE POLICY "decisions: admins/pm can delete"
  ON decisions FOR DELETE TO authenticated
  USING (public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- RELEASES
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.releases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "releases: all authenticated can read"
  ON releases FOR SELECT TO authenticated USING (true);

CREATE POLICY "releases: pm/project_manager can create"
  ON releases FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role() IN ('super_admin','product_manager','project_manager'));

CREATE POLICY "releases: owner/pm can update"
  ON releases FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() OR public.is_admin_or_pm());

CREATE POLICY "releases: admins can delete"
  ON releases FOR DELETE TO authenticated
  USING (public.is_super_admin());

-- ═══════════════════════════════════════════════════════════════════════════════
-- RELEASE ITEMS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.release_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "release_items: all authenticated can read"
  ON release_items FOR SELECT TO authenticated USING (true);

CREATE POLICY "release_items: pm/project_manager can write"
  ON release_items FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role() IN ('super_admin','product_manager','project_manager'));

CREATE POLICY "release_items: pm can update/delete"
  ON release_items FOR DELETE TO authenticated
  USING (public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- RELEASE APPROVALS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.release_approvals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "release_approvals: all authenticated can read"
  ON release_approvals FOR SELECT TO authenticated USING (true);

CREATE POLICY "release_approvals: pm can create"
  ON release_approvals FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_pm());

-- Approver can update their own approval
CREATE POLICY "release_approvals: approver can update own"
  ON release_approvals FOR UPDATE TO authenticated
  USING (approver_id = auth.uid() OR public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- STAKEHOLDER PORTAL LINKS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.stakeholder_portal_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "portal_links: authenticated users can read active links"
  ON stakeholder_portal_links FOR SELECT TO authenticated
  USING (is_active = TRUE OR public.is_admin_or_pm());

CREATE POLICY "portal_links: only pm/admin can create"
  ON stakeholder_portal_links FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_pm());

CREATE POLICY "portal_links: only pm/admin can update"
  ON stakeholder_portal_links FOR UPDATE TO authenticated
  USING (public.is_admin_or_pm());

CREATE POLICY "portal_links: only admin can delete"
  ON stakeholder_portal_links FOR DELETE TO authenticated
  USING (public.is_super_admin());

-- ═══════════════════════════════════════════════════════════════════════════════
-- RESOURCE ALLOCATIONS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.resource_allocations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allocations: all authenticated can read"
  ON resource_allocations FOR SELECT TO authenticated USING (true);

CREATE POLICY "allocations: pm/project_manager can manage"
  ON resource_allocations FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role() IN ('super_admin','product_manager','project_manager'));

CREATE POLICY "allocations: pm/project_manager can update"
  ON resource_allocations FOR UPDATE TO authenticated
  USING (public.get_user_role() IN ('super_admin','product_manager','project_manager'));

CREATE POLICY "allocations: pm can delete"
  ON resource_allocations FOR DELETE TO authenticated
  USING (public.is_admin_or_pm());

-- ═══════════════════════════════════════════════════════════════════════════════
-- NOTIFICATIONS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications: users can only read own"
  ON notifications FOR SELECT TO authenticated USING (user_id = auth.uid());

-- Service role inserts notifications; allow anon users to do nothing
CREATE POLICY "notifications: users can mark own as read"
  ON notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "notifications: users can delete own"
  ON notifications FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- ═══════════════════════════════════════════════════════════════════════════════
-- WEEKLY EXECUTIVE UPDATES
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.weekly_executive_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "weekly_updates: all authenticated can read"
  ON weekly_executive_updates FOR SELECT TO authenticated USING (true);

CREATE POLICY "weekly_updates: pm/admin can create"
  ON weekly_executive_updates FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_pm());

CREATE POLICY "weekly_updates: author/pm can update"
  ON weekly_executive_updates FOR UPDATE TO authenticated
  USING (author_id = auth.uid() OR public.is_admin_or_pm());

CREATE POLICY "weekly_updates: admin can delete"
  ON weekly_executive_updates FOR DELETE TO authenticated
  USING (public.is_super_admin());

-- ═══════════════════════════════════════════════════════════════════════════════
-- REPORTS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "reports: all authenticated can read"
  ON reports FOR SELECT TO authenticated USING (true);

CREATE POLICY "reports: all authenticated can create"
  ON reports FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid());

CREATE POLICY "reports: authors can delete"
  ON reports FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR public.is_super_admin());

-- ═══════════════════════════════════════════════════════════════════════════════
-- AI INTERACTIONS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.ai_interactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ai_interactions: users see own"
  ON ai_interactions FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin_or_pm());

CREATE POLICY "ai_interactions: users can create own"
  ON ai_interactions FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- ═══════════════════════════════════════════════════════════════════════════════
-- AI RATE LIMITS
-- ═══════════════════════════════════════════════════════════════════════════════
ALTER TABLE public.ai_rate_limits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ai_rate_limits: users see own"
  ON ai_rate_limits FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Rate limit records are managed by the check_ai_rate_limit() SECURITY DEFINER function.
