// src/app/(dashboard)/projects/[id]/page.tsx
// Project detail — Server Component with tabs.
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, CheckSquare, Ticket, ShieldAlert,
  Users, Calendar, AlertTriangle, CheckCircle2, Clock,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { cn, formatDate, getStatusBadgeColor, getPriorityBadge } from '@/lib/utils'
import { PROJECT_STATUS_COLORS } from '@/lib/dashboard'
import { READ_ONLY_ROLES } from '@/lib/constants'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getInitials } from '@/lib/utils'
import { ProjectDetailActions } from '@/components/projects/project-detail-actions'

interface Props { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('projects').select('name').eq('id', id).single() as any
  return { title: data?.name ?? 'Project' }
}

const STATUS_LABELS: Record<string, string> = {
  planning: 'Planning', active: 'Active', at_risk: 'At Risk',
  delayed: 'Delayed', completed: 'Completed', cancelled: 'Cancelled',
}

const MILESTONE_STATUS_ICONS: Record<string, React.ElementType> = {
  pending: Clock, in_progress: Clock, completed: CheckCircle2, missed: AlertTriangle,
}

const MILESTONE_STATUS_COLORS: Record<string, string> = {
  pending: 'text-muted-foreground', in_progress: 'text-blue-500',
  completed: 'text-green-500', missed: 'text-red-500',
}

export default async function ProjectDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, projectRes, membersRes, milestonesRes, tasksRes, ticketsRes, risksRes, productsRes] =
    await Promise.all([
      supabase.from('profiles').select('role').eq('id', user.id).single() as any,
      supabase
        .from('projects')
        .select('*, profiles:owner_id(id, full_name, avatar_url, job_title), products:product_id(id, name)')
        .eq('id', id)
        .single() as any,
      supabase
        .from('project_members')
        .select('id, role, profiles:user_id(id, full_name, avatar_url, job_title, role)')
        .eq('project_id', id) as any,
      supabase
        .from('project_milestones')
        .select('*')
        .eq('project_id', id)
        .order('due_date') as any,
      supabase
        .from('tasks')
        .select('id, title, status, priority, assignee_id, due_date, profiles:assignee_id(full_name)')
        .eq('project_id', id)
        .order('position')
        .limit(20) as any,
      supabase
        .from('tickets')
        .select('id, title, ticket_number, status, priority, type')
        .eq('project_id', id)
        .in('status', ['open','in_progress','pending'])
        .order('created_at', { ascending: false })
        .limit(10) as any,
      supabase
        .from('risks')
        .select('id, title, severity, status, category')
        .eq('project_id', id)
        .not('status', 'in', '("closed","accepted")')
        .order('severity', { ascending: false })
        .limit(6) as any,
      supabase.from('products').select('id, name').order('name') as any,
    ])

  if (projectRes.error || !projectRes.data) notFound()

  const project = projectRes.data as any
  const profile = profileRes.data as { role: string } | null
  const members = (membersRes.data ?? []) as any[]
  const milestones = (milestonesRes.data ?? []) as any[]
  const tasks = (tasksRes.data ?? []) as any[]
  const tickets = (ticketsRes.data ?? []) as any[]
  const risks = (risksRes.data ?? []) as any[]
  const products = (productsRes.data ?? []) as { id: string; name: string }[]

  const canEdit = !READ_ONLY_ROLES.includes(profile?.role as never)
  const owner = Array.isArray(project.profiles) ? project.profiles[0] : project.profiles
  const linkedProduct = Array.isArray(project.products) ? project.products[0] : project.products

  // Task counts by status
  const taskStats = {
    total: tasks.length,
    todo: tasks.filter((t: any) => t.status === 'todo').length,
    inProgress: tasks.filter((t: any) => t.status === 'in_progress').length,
    inReview: tasks.filter((t: any) => t.status === 'in_review').length,
    done: tasks.filter((t: any) => t.status === 'done').length,
  }

  const completedMilestones = milestones.filter((m: any) => m.status === 'completed').length
  const statusColor = PROJECT_STATUS_COLORS[project.status] ?? '#94a3b8'

  return (
    <div className="p-6 animate-fade-in space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/projects" className="hover:text-foreground transition-colors flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Projects
        </Link>
        {linkedProduct && (
          <>
            <span>/</span>
            <Link href={`/products/${linkedProduct.id}`} className="hover:text-foreground transition-colors">
              {linkedProduct.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-foreground font-medium">{project.name}</span>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <div className="h-3 w-3 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: statusColor }} />
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight">{project.name}</h1>
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              <Badge variant="outline" className={cn('text-xs border-transparent', getStatusBadgeColor(project.status))}>
                {STATUS_LABELS[project.status] ?? project.status}
              </Badge>
              <Badge variant="outline" className={cn('text-xs border-transparent', getPriorityBadge(project.priority))}>
                {project.priority} priority
              </Badge>
            </div>
          </div>
        </div>
        <ProjectDetailActions
          project={{
            id: project.id, name: project.name, description: project.description,
            product_id: project.product_id, status: project.status, priority: project.priority,
            start_date: project.start_date, end_date: project.end_date,
            budget: project.budget, goals: project.goals,
          }}
          products={products}
          canEdit={canEdit}
        />
      </div>

      {/* Progress bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Overall Progress</span>
            <span className="text-sm font-bold">{project.completion_percentage}%</span>
          </div>
          <Progress
            value={project.completion_percentage}
            className={cn(
              'h-3',
              project.status === 'at_risk' || project.status === 'delayed' ? '[&>div]:bg-orange-500' :
              project.status === 'completed' ? '[&>div]:bg-green-500' : ''
            )}
          />
          <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
            <span>{project.start_date ? formatDate(project.start_date) : 'No start date'}</span>
            <span className={cn(
              project.end_date && new Date(project.end_date) < new Date() && project.status !== 'completed'
                ? 'text-red-500 font-medium' : ''
            )}>
              {project.end_date ? `Due ${formatDate(project.end_date)}` : 'No due date'}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Tasks', value: tasks.length, sub: `${taskStats.done} done`, icon: CheckSquare, href: `/tasks?project=${id}` },
          { label: 'Open Tickets', value: tickets.length, sub: null, icon: Ticket, href: `/tickets?project=${id}` },
          { label: 'Milestones', value: milestones.length, sub: `${completedMilestones} done`, icon: Calendar, href: '#milestones' },
          { label: 'Risks', value: risks.length, sub: null, icon: ShieldAlert, href: `/risks?project=${id}` },
        ].map(({ label, value, sub, icon: Icon, href }) => (
          <Link key={label} href={href}>
            <Card className="hover:border-primary/50 transition-colors cursor-pointer">
              <CardContent className="p-4 flex items-center gap-3">
                <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-lg font-bold">{value}</p>
                  <p className="text-xs text-muted-foreground">{sub ?? label}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList className="h-9">
          <TabsTrigger value="overview" className="text-xs">Overview</TabsTrigger>
          <TabsTrigger value="milestones" className="text-xs" id="milestones">
            Milestones {milestones.length > 0 && `(${milestones.length})`}
          </TabsTrigger>
          <TabsTrigger value="tasks" className="text-xs">
            Tasks {tasks.length > 0 && `(${tasks.length})`}
          </TabsTrigger>
          <TabsTrigger value="team" className="text-xs">
            Team {members.length > 0 && `(${members.length})`}
          </TabsTrigger>
        </TabsList>

        {/* ── Overview ──────────────────────────────────────────────────────── */}
        <TabsContent value="overview" className="mt-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-4">
              {project.description && (
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Description</CardTitle></CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{project.description}</p>
                  </CardContent>
                </Card>
              )}
              {project.goals && (
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Goals & Success Criteria</CardTitle></CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{project.goals}</p>
                  </CardContent>
                </Card>
              )}
              {/* Task summary */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Task Summary</CardTitle></CardHeader>
                <CardContent>
                  <div className="grid grid-cols-4 gap-3 text-center">
                    {[
                      { label: 'To Do', value: taskStats.todo, color: 'text-muted-foreground' },
                      { label: 'In Progress', value: taskStats.inProgress, color: 'text-blue-500' },
                      { label: 'In Review', value: taskStats.inReview, color: 'text-purple-500' },
                      { label: 'Done', value: taskStats.done, color: 'text-green-500' },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="rounded-lg bg-muted/40 p-3">
                        <p className={cn('text-xl font-bold', color)}>{value}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{label}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
              {/* Top risks */}
              {risks.length > 0 && (
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Open Risks</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    {risks.slice(0, 4).map((r: any) => (
                      <div key={r.id} className="flex items-center gap-3">
                        <div className="h-6 w-1 rounded-full shrink-0"
                          style={{ backgroundColor: r.severity >= 20 ? '#ef4444' : r.severity >= 15 ? '#f97316' : r.severity >= 9 ? '#eab308' : '#22c55e' }} />
                        <p className="text-xs flex-1 truncate">{r.title}</p>
                        <span className="text-[10px] text-muted-foreground shrink-0">Sev {r.severity}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Details</CardTitle></CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {owner && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Owner</span>
                      <div className="flex items-center gap-1.5">
                        <Avatar className="h-5 w-5">
                          <AvatarImage src={owner.avatar_url ?? undefined} />
                          <AvatarFallback className="text-[9px] bg-blue-600 text-white">
                            {getInitials(owner.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-xs font-medium">{owner.full_name}</span>
                      </div>
                    </div>
                  )}
                  {linkedProduct && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Product</span>
                      <Link href={`/products/${linkedProduct.id}`} className="text-xs text-primary hover:underline">
                        {linkedProduct.name}
                      </Link>
                    </div>
                  )}
                  {project.budget && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Budget</span>
                      <div className="text-right">
                        <p className="text-xs font-medium">${(project.budget as number).toLocaleString()}</p>
                        {project.budget_used > 0 && (
                          <p className="text-[10px] text-muted-foreground">
                            ${project.budget_used.toLocaleString()} used
                            ({Math.round((project.budget_used / project.budget) * 100)}%)
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* ── Milestones ────────────────────────────────────────────────────── */}
        <TabsContent value="milestones" className="mt-4">
          {milestones.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 rounded-lg border border-dashed">
              <Calendar className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">No milestones yet</p>
              {canEdit && (
                <p className="text-xs text-muted-foreground">Use the "Milestone" button above to add one.</p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {milestones.map((m: any) => {
                const StatusIcon = MILESTONE_STATUS_ICONS[m.status] ?? Clock
                const due = new Date(m.due_date)
                const isOverdue = due < new Date() && m.status !== 'completed'
                return (
                  <Card key={m.id}>
                    <CardContent className="flex items-start gap-3 p-4">
                      <StatusIcon className={cn('h-4 w-4 mt-0.5 shrink-0', MILESTONE_STATUS_COLORS[m.status])} />
                      <div className="flex-1 min-w-0">
                        <p className={cn('text-sm font-medium', m.status === 'completed' && 'line-through text-muted-foreground')}>
                          {m.name}
                        </p>
                        {m.description && (
                          <p className="text-xs text-muted-foreground mt-0.5">{m.description}</p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 h-4 mb-1', getStatusBadgeColor(m.status))}>
                          {m.status.replace('_', ' ')}
                        </Badge>
                        <p className={cn('text-[10px]', isOverdue ? 'text-red-500 font-medium' : 'text-muted-foreground')}>
                          {formatDate(m.due_date, { month: 'short', day: 'numeric' })}
                          {isOverdue && ' (overdue)'}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* ── Tasks ─────────────────────────────────────────────────────────── */}
        <TabsContent value="tasks" className="mt-4">
          {tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 rounded-lg border border-dashed">
              <CheckSquare className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">No tasks yet</p>
              <Link href={`/tasks?project=${id}&new=1`} className="text-xs text-primary hover:underline">
                Add the first task →
              </Link>
            </div>
          ) : (
            <div className="rounded-lg border overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">Task</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">Status</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">Priority</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">Assignee</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">Due</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((t: any) => {
                    const assignee = Array.isArray(t.profiles) ? t.profiles[0] : t.profiles
                    return (
                      <tr key={t.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-2.5">
                          <Link href="/tasks" className="hover:text-primary transition-colors text-sm">
                            {t.title}
                          </Link>
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 h-4 border-transparent', getStatusBadgeColor(t.status))}>
                            {t.status.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 h-4 border-transparent', getPriorityBadge(t.priority))}>
                            {t.priority}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="text-xs text-muted-foreground">
                            {assignee?.full_name ?? '—'}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={cn('text-xs',
                            t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done'
                              ? 'text-red-500 font-medium' : 'text-muted-foreground'
                          )}>
                            {t.due_date ? formatDate(t.due_date, { month: 'short', day: 'numeric' }) : '—'}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {tasks.length >= 20 && (
                <div className="px-4 py-3 border-t text-center">
                  <Link href={`/tasks?project=${id}`} className="text-xs text-primary hover:underline">
                    View all tasks →
                  </Link>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* ── Team ──────────────────────────────────────────────────────────── */}
        <TabsContent value="team" className="mt-4">
          {members.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 rounded-lg border border-dashed">
              <Users className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">No team members assigned yet</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {members.map((m: any) => {
                const p = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles
                return (
                  <Card key={m.id}>
                    <CardContent className="flex items-center gap-3 p-4">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={p?.avatar_url ?? undefined} />
                        <AvatarFallback className="text-xs bg-blue-600 text-white">
                          {getInitials(p?.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{p?.full_name ?? 'Unknown'}</p>
                        <p className="text-[11px] text-muted-foreground">{m.role}</p>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
