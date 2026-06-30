// src/lib/dashboard.ts
// Server-side data fetching and transformation for the Executive Dashboard.
// All queries use the authenticated Supabase client so RLS is enforced.
// Row types from joins are typed as `any` because Supabase's generated types
// don't fully model joined relations — run `supabase gen types` to tighten this.

/* eslint-disable @typescript-eslint/no-explicit-any */
import type { SupabaseClient } from '@supabase/supabase-js'

// ─── Serialisable shapes passed to Client Components ─────────────────────────

export interface KpiStats {
  products: { total: number; active: number; atRisk: number; healthy: number }
  projects: { total: number; active: number; atRisk: number; delayed: number; completed: number }
  tasks:    { total: number; todo: number; inProgress: number; done: number; overdue: number }
  tickets:  { total: number; open: number; slaBreached: number; critical: number }
  risks:    { total: number; critical: number; high: number; open: number }
}

export interface ProjectStatusSlice {
  status: string
  count: number
  color: string
}

export interface TicketPrioritySlice {
  priority: string
  open: number
  resolved: number
  color: string
}

export interface UpcomingMilestone {
  id: string
  name: string
  dueDate: string
  status: string
  projectName: string | null
  daysUntil: number
  isOverdue: boolean
}

export interface TopRisk {
  id: string
  title: string
  severity: number
  category: string
  status: string
  ownerName: string | null
  productName: string | null
  projectName: string | null
}

export interface ProductHealthItem {
  id: string
  name: string
  status: string
  health: string
  category: string | null
  ownerName: string | null
  openTasks: number
  openTickets: number
}

export interface ActivityItem {
  id: string
  type: string
  title: string
  message: string | null
  createdAt: string
  link: string | null
}

export interface RecentItem {
  id: string
  kind: 'task' | 'ticket' | 'risk' | 'project' | 'release'
  label: string
  status: string
  priority?: string
  createdAt: string
  href: string
}

// ─── Status colours (shared with charts) ─────────────────────────────────────

export const PROJECT_STATUS_COLORS: Record<string, string> = {
  planning:  '#94a3b8',
  active:    '#3b82f6',
  at_risk:   '#f97316',
  delayed:   '#ef4444',
  completed: '#22c55e',
  cancelled: '#6b7280',
}

export const TICKET_PRIORITY_COLORS: Record<string, string> = {
  critical: '#ef4444',
  high:     '#f97316',
  medium:   '#eab308',
  low:      '#22c55e',
}

export const HEALTH_COLORS: Record<string, string> = {
  healthy:  '#22c55e',
  at_risk:  '#f97316',
  critical: '#ef4444',
  unknown:  '#94a3b8',
}

// ─── Main fetch function ──────────────────────────────────────────────────────

export async function fetchDashboardData(supabase: SupabaseClient<any>) {
  const today = new Date()
  const twoWeeksOut = new Date(today)
  twoWeeksOut.setDate(twoWeeksOut.getDate() + 14)

  const [
    productsRes,
    projectsRes,
    tasksRes,
    ticketsRes,
    risksRes,
    milestonesRes,
    recentTasksRes,
    recentTicketsRes,
    recentRisksRes,
    notificationsRes,
    releasesRes,
  ] = await Promise.all([
    supabase
      .from('products')
      .select('id, name, status, health_status, owner_id, profiles:owner_id(full_name), product_categories:category_id(name)'),
    supabase
      .from('projects')
      .select('id, name, status, completion_percentage, end_date, priority, product_id'),
    supabase
      .from('tasks')
      .select('id, status, due_date, priority, product_id'),
    supabase
      .from('tickets')
      .select('id, status, priority, sla_breached, type, product_id'),
    supabase
      .from('risks')
      .select('id, title, severity, category, status, owner_id, product_id, project_id, profiles:owner_id(full_name), products:product_id(name), projects:project_id(name)'),
    supabase
      .from('project_milestones')
      .select('id, name, due_date, status, project_id, projects:project_id(name)')
      .lte('due_date', twoWeeksOut.toISOString().split('T')[0])
      .neq('status', 'completed')
      .order('due_date', { ascending: true })
      .limit(10),
    supabase
      .from('tasks')
      .select('id, title, status, priority, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('tickets')
      .select('id, title, ticket_number, status, priority, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('risks')
      .select('id, title, severity, status, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('releases')
      .select('id, name, version, status, planned_date, products:product_id(name)')
      .order('planned_date', { ascending: true })
      .limit(5),
  ])

  const products       = (productsRes.data       ?? []) as any[]
  const projects       = (projectsRes.data       ?? []) as any[]
  const tasks          = (tasksRes.data          ?? []) as any[]
  const tickets        = (ticketsRes.data        ?? []) as any[]
  const risks          = (risksRes.data          ?? []) as any[]
  const milestones     = (milestonesRes.data     ?? []) as any[]
  const notifications  = (notificationsRes.data  ?? []) as any[]
  const releases       = (releasesRes.data       ?? []) as any[]

  // ── KPI stats ──────────────────────────────────────────────────────────────
  const kpis: KpiStats = {
    products: {
      total:   products.length,
      active:  products.filter((p: any) => p.status === 'active').length,
      atRisk:  products.filter((p: any) => p.health_status === 'at_risk').length,
      healthy: products.filter((p: any) => p.health_status === 'healthy').length,
    },
    projects: {
      total:     projects.length,
      active:    projects.filter((p: any) => p.status === 'active').length,
      atRisk:    projects.filter((p: any) => p.status === 'at_risk').length,
      delayed:   projects.filter((p: any) => p.status === 'delayed').length,
      completed: projects.filter((p: any) => p.status === 'completed').length,
    },
    tasks: {
      total:      tasks.length,
      todo:       tasks.filter((t: any) => t.status === 'todo').length,
      inProgress: tasks.filter((t: any) => t.status === 'in_progress').length,
      done:       tasks.filter((t: any) => t.status === 'done').length,
      overdue:    tasks.filter((t: any) =>
        t.due_date && new Date(t.due_date) < today && t.status !== 'done' && t.status !== 'cancelled'
      ).length,
    },
    tickets: {
      total:       tickets.length,
      open:        tickets.filter((t: any) => ['open','in_progress','pending'].includes(t.status)).length,
      slaBreached: tickets.filter((t: any) => t.sla_breached === true).length,
      critical:    tickets.filter((t: any) => t.priority === 'critical' && ['open','in_progress'].includes(t.status)).length,
    },
    risks: {
      total:    risks.length,
      critical: risks.filter((r: any) => (r.severity ?? 0) >= 20).length,
      high:     risks.filter((r: any) => (r.severity ?? 0) >= 12 && (r.severity ?? 0) < 20).length,
      open:     risks.filter((r: any) => ['identified','assessed'].includes(r.status)).length,
    },
  }

  // ── Project status chart data ──────────────────────────────────────────────
  const statusCounts: Record<string, number> = {}
  for (const p of projects) {
    statusCounts[p.status] = (statusCounts[p.status] ?? 0) + 1
  }
  const projectStatusData: ProjectStatusSlice[] = Object.entries(statusCounts)
    .filter(([, count]) => count > 0)
    .map(([status, count]) => ({
      status,
      count,
      color: PROJECT_STATUS_COLORS[status] ?? '#94a3b8',
    }))

  // ── Ticket priority chart data ─────────────────────────────────────────────
  const priorities = ['critical', 'high', 'medium', 'low']
  const ticketPriorityData: TicketPrioritySlice[] = priorities.map((priority) => ({
    priority,
    open:     tickets.filter((t: any) => t.priority === priority && ['open','in_progress','pending'].includes(t.status)).length,
    resolved: tickets.filter((t: any) => t.priority === priority && ['resolved','closed'].includes(t.status)).length,
    color: TICKET_PRIORITY_COLORS[priority],
  }))

  // ── Upcoming milestones ────────────────────────────────────────────────────
  const upcomingMilestones: UpcomingMilestone[] = milestones.map((m: any) => {
    const due = new Date(m.due_date)
    const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    return {
      id: m.id,
      name: m.name,
      dueDate: m.due_date,
      status: m.status,
      projectName: Array.isArray(m.projects) ? (m.projects[0]?.name ?? null) : (m.projects?.name ?? null),
      daysUntil: diffDays,
      isOverdue: diffDays < 0,
    }
  })

  // ── Top risks ─────────────────────────────────────────────────────────────
  const topRisks: TopRisk[] = risks
    .filter((r: any) => !['closed', 'accepted'].includes(r.status))
    .sort((a: any, b: any) => (b.severity ?? 0) - (a.severity ?? 0))
    .slice(0, 6)
    .map((r: any) => ({
      id: r.id,
      title: r.title,
      severity: r.severity ?? 0,
      category: r.category,
      status: r.status,
      ownerName: Array.isArray(r.profiles) ? (r.profiles[0]?.full_name ?? null) : (r.profiles?.full_name ?? null),
      productName: Array.isArray(r.products) ? (r.products[0]?.name ?? null) : (r.products?.name ?? null),
      projectName: Array.isArray(r.projects) ? (r.projects[0]?.name ?? null) : (r.projects?.name ?? null),
    }))

  // ── Product health grid ────────────────────────────────────────────────────
  const productHealth: ProductHealthItem[] = products.slice(0, 8).map((p: any) => ({
    id: p.id,
    name: p.name,
    status: p.status,
    health: p.health_status,
    category: Array.isArray(p.product_categories)
      ? (p.product_categories[0]?.name ?? null)
      : (p.product_categories?.name ?? null),
    ownerName: Array.isArray(p.profiles)
      ? (p.profiles[0]?.full_name ?? null)
      : (p.profiles?.full_name ?? null),
    openTasks:   tasks.filter((t: any) => t.product_id === p.id && ['todo','in_progress','in_review'].includes(t.status)).length,
    openTickets: tickets.filter((t: any) => t.product_id === p.id && ['open','in_progress','pending'].includes(t.status)).length,
  }))

  // ── Activity feed (from notifications) ────────────────────────────────────
  const activityItems: ActivityItem[] = notifications.map((n: any) => ({
    id: n.id,
    type: n.type,
    title: n.title,
    message: n.message ?? null,
    createdAt: n.created_at,
    link: n.link ?? null,
  }))

  // ── Recent items (fallback when no notifications exist) ────────────────────
  const recentItems: RecentItem[] = [
    ...((recentTasksRes.data ?? []) as any[]).map((t: any) => ({
      id: t.id,
      kind: 'task' as const,
      label: t.title,
      status: t.status,
      priority: t.priority,
      createdAt: t.created_at,
      href: '/tasks',
    })),
    ...((recentTicketsRes.data ?? []) as any[]).map((t: any) => ({
      id: t.id,
      kind: 'ticket' as const,
      label: `TKT-${t.ticket_number} ${t.title}`,
      status: t.status,
      priority: t.priority,
      createdAt: t.created_at,
      href: '/tickets',
    })),
    ...((recentRisksRes.data ?? []) as any[]).map((r: any) => ({
      id: r.id,
      kind: 'risk' as const,
      label: r.title,
      status: r.status,
      createdAt: r.created_at,
      href: '/risks',
    })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 12)

  // ── Upcoming releases ─────────────────────────────────────────────────────
  const upcomingReleases = releases
    .filter((r: any) => ['planning','ready','in_progress'].includes(r.status))
    .slice(0, 5)
    .map((r: any) => ({
      id: r.id,
      name: r.name,
      version: r.version,
      status: r.status,
      plannedDate: r.planned_date ?? null,
      productName: Array.isArray(r.products) ? (r.products[0]?.name ?? null) : (r.products?.name ?? null),
    }))

  return {
    kpis,
    projectStatusData,
    ticketPriorityData,
    upcomingMilestones,
    topRisks,
    productHealth,
    activityItems,
    recentItems,
    upcomingReleases,
  }
}

export type DashboardData = Awaited<ReturnType<typeof fetchDashboardData>>
