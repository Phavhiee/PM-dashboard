// src/types/database.ts
// TypeScript types mirroring the Supabase PostgreSQL schema.
// Generate fresh with: npx supabase gen types typescript --linked > src/types/database.ts

export type UserRole =
  | 'super_admin'
  | 'product_manager'
  | 'project_manager'
  | 'team_lead'
  | 'developer'
  | 'qa'
  | 'support_agent'
  | 'stakeholder'
  | 'executive'

export type ProductStatus = 'planning' | 'active' | 'archived' | 'sunset'
export type HealthStatus = 'healthy' | 'at_risk' | 'critical' | 'unknown'
export type ProjectStatus = 'planning' | 'active' | 'at_risk' | 'delayed' | 'completed' | 'cancelled'
export type PriorityLevel = 'low' | 'medium' | 'high' | 'critical'
export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done' | 'cancelled'
export type TaskType = 'task' | 'story' | 'bug' | 'epic'
export type TicketType = 'bug' | 'incident' | 'feature_request' | 'change_request' | 'service_request' | 'enhancement' | 'uat_feedback'
export type TicketStatus = 'open' | 'in_progress' | 'pending' | 'resolved' | 'closed' | 'cancelled'
export type RiskCategory = 'technical' | 'business' | 'operational' | 'financial' | 'compliance' | 'external'
export type RiskStatus = 'identified' | 'assessed' | 'mitigated' | 'accepted' | 'closed'
export type DocumentType = 'prd' | 'brd' | 'sop' | 'meeting_notes' | 'technical' | 'other'
export type DocumentStatus = 'draft' | 'review' | 'approved' | 'archived'
export type MeetingStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled'
export type AttendeeStatus = 'invited' | 'confirmed' | 'declined' | 'attended'
export type DecisionStatus = 'proposed' | 'decided' | 'implemented' | 'reversed'
export type ImpactLevel = 'low' | 'medium' | 'high' | 'critical'
export type ReleaseStatus = 'planning' | 'ready' | 'in_progress' | 'deployed' | 'rolled_back'
export type EnvironmentType = 'development' | 'staging' | 'production'
export type ApprovalStatus = 'pending' | 'approved' | 'rejected'
export type NotificationType = 'task_assigned' | 'risk_added' | 'deadline_approaching' | 'milestone_reached' | 'ticket_assigned' | 'release_deployed' | 'mention' | 'weekly_update' | 'sla_breach' | 'general'
export type AiMode = 'copilot' | 'prd_generator' | 'sprint_planner' | 'meeting_summary' | 'executive_report' | 'risk_detector' | 'ticket_prioritizer' | 'weekly_update'
export type WeeklyUpdateStatus = 'draft' | 'reviewed' | 'sent'

// ─── Table Row Types ──────────────────────────────────────────────────────────

export interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  role: UserRole
  phone: string | null
  department: string | null
  job_title: string | null
  is_active: boolean
  preferences: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface ProductCategory {
  id: string
  name: string
  description: string | null
  color: string
  icon: string | null
  created_at: string
  updated_at: string
}

export interface Product {
  id: string
  name: string
  description: string | null
  category_id: string | null
  owner_id: string | null
  status: ProductStatus
  health_status: HealthStatus
  start_date: string | null
  target_date: string | null
  tech_stack: string[]
  vision: string | null
  strategy: string | null
  website_url: string | null
  repository_url: string | null
  created_at: string
  updated_at: string
}

export interface ProductKpi {
  id: string
  product_id: string
  name: string
  description: string | null
  target_value: number | null
  current_value: number | null
  unit: string | null
  period: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ProductMember {
  id: string
  product_id: string
  user_id: string
  role: string
  created_at: string
}

export interface Project {
  id: string
  name: string
  description: string | null
  product_id: string | null
  owner_id: string | null
  status: ProjectStatus
  priority: PriorityLevel
  start_date: string | null
  end_date: string | null
  budget: number | null
  budget_used: number
  completion_percentage: number
  goals: string | null
  created_at: string
  updated_at: string
}

export interface ProjectMilestone {
  id: string
  project_id: string
  name: string
  description: string | null
  due_date: string
  status: 'pending' | 'in_progress' | 'completed' | 'missed'
  created_at: string
  updated_at: string
}

export interface ProjectMember {
  id: string
  project_id: string
  user_id: string
  role: string
  created_at: string
}

export interface Task {
  id: string
  title: string
  description: string | null
  project_id: string | null
  product_id: string | null
  assignee_id: string | null
  reporter_id: string | null
  parent_id: string | null
  status: TaskStatus
  priority: PriorityLevel
  type: TaskType
  story_points: number | null
  due_date: string | null
  labels: string[]
  position: number
  sprint: string | null
  estimated_hours: number | null
  created_at: string
  updated_at: string
}

export interface TaskComment {
  id: string
  task_id: string
  user_id: string
  content: string
  created_at: string
  updated_at: string
}

export interface TaskAttachment {
  id: string
  task_id: string
  user_id: string
  file_name: string
  file_url: string
  file_type: string | null
  file_size: number | null
  created_at: string
}

export interface TaskTimeLog {
  id: string
  task_id: string
  user_id: string
  hours_logged: number
  description: string | null
  logged_date: string
  created_at: string
}

export interface Ticket {
  id: string
  ticket_number: number
  title: string
  description: string | null
  type: TicketType
  status: TicketStatus
  priority: PriorityLevel
  severity: PriorityLevel
  product_id: string | null
  project_id: string | null
  reporter_id: string | null
  assignee_id: string | null
  sla_deadline: string | null
  sla_breached: boolean
  resolved_at: string | null
  resolution_notes: string | null
  environment: string | null
  steps_to_reproduce: string | null
  expected_behaviour: string | null
  actual_behaviour: string | null
  labels: string[]
  created_at: string
  updated_at: string
}

export interface TicketComment {
  id: string
  ticket_id: string
  user_id: string
  content: string
  is_internal: boolean
  created_at: string
  updated_at: string
}

export interface TicketAttachment {
  id: string
  ticket_id: string
  user_id: string
  file_name: string
  file_url: string
  file_type: string | null
  file_size: number | null
  created_at: string
}

export interface Risk {
  id: string
  title: string
  description: string | null
  product_id: string | null
  project_id: string | null
  owner_id: string | null
  category: RiskCategory
  status: RiskStatus
  probability: number
  impact: number
  severity: number  // generated: probability * impact
  mitigation_plan: string | null
  contingency_plan: string | null
  due_date: string | null
  reviewed_at: string | null
  created_at: string
  updated_at: string
}

export interface RiskMitigation {
  id: string
  risk_id: string
  description: string
  owner_id: string | null
  due_date: string | null
  status: 'open' | 'in_progress' | 'completed' | 'cancelled'
  created_at: string
  updated_at: string
}

export interface Document {
  id: string
  title: string
  type: DocumentType
  content: string | null
  product_id: string | null
  project_id: string | null
  author_id: string | null
  status: DocumentStatus
  tags: string[]
  current_version: number
  created_at: string
  updated_at: string
}

export interface DocumentVersion {
  id: string
  document_id: string
  version_number: number
  content: string
  change_summary: string | null
  author_id: string | null
  created_at: string
}

export interface Meeting {
  id: string
  title: string
  description: string | null
  product_id: string | null
  project_id: string | null
  facilitator_id: string | null
  scheduled_at: string
  duration_minutes: number
  location: string | null
  meeting_url: string | null
  status: MeetingStatus
  agenda: string | null
  notes: string | null
  ai_summary: string | null
  created_at: string
  updated_at: string
}

export interface MeetingAttendee {
  id: string
  meeting_id: string
  user_id: string
  status: AttendeeStatus
  created_at: string
}

export interface MeetingActionItem {
  id: string
  meeting_id: string
  description: string
  assignee_id: string | null
  due_date: string | null
  status: 'open' | 'in_progress' | 'completed' | 'cancelled'
  created_at: string
  updated_at: string
}

export interface Decision {
  id: string
  title: string
  description: string | null
  product_id: string | null
  project_id: string | null
  owner_id: string | null
  linked_meeting_id: string | null
  decision_date: string
  impact: ImpactLevel
  status: DecisionStatus
  reason: string | null
  alternatives_considered: string | null
  created_at: string
  updated_at: string
}

export interface Release {
  id: string
  name: string
  version: string
  product_id: string | null
  project_id: string | null
  owner_id: string | null
  status: ReleaseStatus
  environment: EnvironmentType
  planned_date: string | null
  actual_date: string | null
  release_notes: string | null
  changelog: string | null
  created_at: string
  updated_at: string
}

export interface ReleaseItem {
  id: string
  release_id: string
  type: 'feature' | 'bug_fix' | 'improvement' | 'breaking_change' | 'security' | 'chore'
  title: string
  description: string | null
  task_id: string | null
  ticket_id: string | null
  created_at: string
}

export interface ReleaseApproval {
  id: string
  release_id: string
  approver_id: string
  status: ApprovalStatus
  notes: string | null
  approved_at: string | null
  created_at: string
}

export interface StakeholderPortalLink {
  id: string
  title: string
  description: string | null
  token: string
  created_by: string | null
  product_ids: string[]
  project_ids: string[]
  is_active: boolean
  expires_at: string | null
  view_count: number
  created_at: string
  updated_at: string
}

export interface ResourceAllocation {
  id: string
  user_id: string
  project_id: string | null
  product_id: string | null
  allocated_hours_per_week: number
  start_date: string
  end_date: string | null
  role: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  message: string | null
  is_read: boolean
  link: string | null
  related_id: string | null
  related_type: string | null
  created_at: string
}

export interface WeeklyExecutiveUpdate {
  id: string
  week_start_date: string
  week_end_date: string
  title: string
  status: WeeklyUpdateStatus
  data_snapshot: Record<string, unknown>
  generated_content: string | null
  edited_content: string | null
  author_id: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  sent_at: string | null
  created_at: string
  updated_at: string
}

export interface Report {
  id: string
  title: string
  type: 'executive' | 'project' | 'product' | 'ticket' | 'risk' | 'resource' | 'custom'
  parameters: Record<string, unknown>
  generated_content: string | null
  author_id: string | null
  created_at: string
}

export interface AiInteraction {
  id: string
  user_id: string
  mode: AiMode
  prompt: string
  response: string | null
  tokens_used: number | null
  product_id: string | null
  project_id: string | null
  metadata: Record<string, unknown>
  created_at: string
}

export interface AiRateLimit {
  id: string
  user_id: string
  last_request_at: string | null
  request_count_today: number
  count_reset_at: string
  created_at: string
  updated_at: string
}

// ─── Supabase Database type (for createClient generic) ────────────────────────
export interface Database {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: Partial<Profile>; Update: Partial<Profile> }
      product_categories: { Row: ProductCategory; Insert: Partial<ProductCategory>; Update: Partial<ProductCategory> }
      products: { Row: Product; Insert: Partial<Product>; Update: Partial<Product> }
      product_kpis: { Row: ProductKpi; Insert: Partial<ProductKpi>; Update: Partial<ProductKpi> }
      product_members: { Row: ProductMember; Insert: Partial<ProductMember>; Update: Partial<ProductMember> }
      projects: { Row: Project; Insert: Partial<Project>; Update: Partial<Project> }
      project_milestones: { Row: ProjectMilestone; Insert: Partial<ProjectMilestone>; Update: Partial<ProjectMilestone> }
      project_members: { Row: ProjectMember; Insert: Partial<ProjectMember>; Update: Partial<ProjectMember> }
      tasks: { Row: Task; Insert: Partial<Task>; Update: Partial<Task> }
      task_comments: { Row: TaskComment; Insert: Partial<TaskComment>; Update: Partial<TaskComment> }
      task_attachments: { Row: TaskAttachment; Insert: Partial<TaskAttachment>; Update: Partial<TaskAttachment> }
      task_time_logs: { Row: TaskTimeLog; Insert: Partial<TaskTimeLog>; Update: Partial<TaskTimeLog> }
      tickets: { Row: Ticket; Insert: Partial<Ticket>; Update: Partial<Ticket> }
      ticket_comments: { Row: TicketComment; Insert: Partial<TicketComment>; Update: Partial<TicketComment> }
      ticket_attachments: { Row: TicketAttachment; Insert: Partial<TicketAttachment>; Update: Partial<TicketAttachment> }
      risks: { Row: Risk; Insert: Partial<Risk>; Update: Partial<Risk> }
      risk_mitigations: { Row: RiskMitigation; Insert: Partial<RiskMitigation>; Update: Partial<RiskMitigation> }
      documents: { Row: Document; Insert: Partial<Document>; Update: Partial<Document> }
      document_versions: { Row: DocumentVersion; Insert: Partial<DocumentVersion>; Update: Partial<DocumentVersion> }
      meetings: { Row: Meeting; Insert: Partial<Meeting>; Update: Partial<Meeting> }
      meeting_attendees: { Row: MeetingAttendee; Insert: Partial<MeetingAttendee>; Update: Partial<MeetingAttendee> }
      meeting_action_items: { Row: MeetingActionItem; Insert: Partial<MeetingActionItem>; Update: Partial<MeetingActionItem> }
      decisions: { Row: Decision; Insert: Partial<Decision>; Update: Partial<Decision> }
      releases: { Row: Release; Insert: Partial<Release>; Update: Partial<Release> }
      release_items: { Row: ReleaseItem; Insert: Partial<ReleaseItem>; Update: Partial<ReleaseItem> }
      release_approvals: { Row: ReleaseApproval; Insert: Partial<ReleaseApproval>; Update: Partial<ReleaseApproval> }
      stakeholder_portal_links: { Row: StakeholderPortalLink; Insert: Partial<StakeholderPortalLink>; Update: Partial<StakeholderPortalLink> }
      resource_allocations: { Row: ResourceAllocation; Insert: Partial<ResourceAllocation>; Update: Partial<ResourceAllocation> }
      notifications: { Row: Notification; Insert: Partial<Notification>; Update: Partial<Notification> }
      weekly_executive_updates: { Row: WeeklyExecutiveUpdate; Insert: Partial<WeeklyExecutiveUpdate>; Update: Partial<WeeklyExecutiveUpdate> }
      reports: { Row: Report; Insert: Partial<Report>; Update: Partial<Report> }
      ai_interactions: { Row: AiInteraction; Insert: Partial<AiInteraction>; Update: Partial<AiInteraction> }
      ai_rate_limits: { Row: AiRateLimit; Insert: Partial<AiRateLimit>; Update: Partial<AiRateLimit> }
    }
    Functions: {
      get_user_role: { Args: Record<never, never>; Returns: string }
      is_admin_or_pm: { Args: Record<never, never>; Returns: boolean }
      is_super_admin: { Args: Record<never, never>; Returns: boolean }
      is_read_only: { Args: Record<never, never>; Returns: boolean }
      check_ai_rate_limit: { Args: { p_user_id: string }; Returns: { allowed: boolean; seconds_until_reset: number } }
    }
    Enums: {
      user_role: UserRole
      product_status: ProductStatus
      health_status: HealthStatus
      project_status: ProjectStatus
      priority_level: PriorityLevel
      task_status: TaskStatus
      task_type: TaskType
      ticket_type: TicketType
      ticket_status: TicketStatus
      risk_category: RiskCategory
      risk_status: RiskStatus
      document_type: DocumentType
      document_status: DocumentStatus
      meeting_status: MeetingStatus
      attendee_status: AttendeeStatus
      decision_status: DecisionStatus
      impact_level: ImpactLevel
      release_status: ReleaseStatus
      environment_type: EnvironmentType
      approval_status: ApprovalStatus
      notification_type: NotificationType
      ai_mode: AiMode
      weekly_update_status: WeeklyUpdateStatus
    }
  }
}
