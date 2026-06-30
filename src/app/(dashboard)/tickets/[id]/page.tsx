// src/app/(dashboard)/tickets/[id]/page.tsx
// Full ticket detail page — Server Component with client islands for comments + actions.
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Clock, User, FolderKanban, Package } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { cn, formatDate, formatRelativeTime, getStatusBadgeColor, getPriorityBadge, getInitials } from '@/lib/utils'
import { READ_ONLY_ROLES, SLA_HOURS } from '@/lib/constants'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { SlaBadge } from '@/components/tickets/sla-badge'
import { TicketActions } from '@/components/tickets/ticket-actions'
import { TicketComments } from '@/components/tickets/ticket-comments'

interface Props { params: Promise<{ id: string }> }

const TYPE_ICONS: Record<string, string> = {
  bug: '🐛', incident: '🔥', feature_request: '✨', change_request: '🔄',
  service_request: '🎫', enhancement: '⚡', uat_feedback: '📋',
}
const TYPE_LABELS: Record<string, string> = {
  bug: 'Bug', incident: 'Incident', feature_request: 'Feature Request',
  change_request: 'Change Request', service_request: 'Service Request',
  enhancement: 'Enhancement', uat_feedback: 'UAT Feedback',
}
const STATUS_LABELS: Record<string, string> = {
  open: 'Open', in_progress: 'In Progress', pending: 'Pending',
  resolved: 'Resolved', closed: 'Closed', cancelled: 'Cancelled',
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('tickets').select('title, ticket_number').eq('id', id).single() as any
  return { title: data ? `TKT-${data.ticket_number} ${data.title}` : 'Ticket' }
}

export default async function TicketDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, ticketRes, commentsRes, productsRes, projectsRes, profilesRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single() as any,
    supabase
      .from('tickets')
      .select('*, reporter:reporter_id(full_name, avatar_url), assignee:assignee_id(full_name, avatar_url), products:product_id(id, name), projects:project_id(id, name)')
      .eq('id', id)
      .single() as any,
    supabase
      .from('ticket_comments')
      .select('id, content, is_internal, created_at, user:user_id(id, full_name, avatar_url)')
      .eq('ticket_id', id)
      .order('created_at') as any,
    supabase.from('products').select('id, name').order('name') as any,
    supabase.from('projects').select('id, name').order('name') as any,
    supabase.from('profiles').select('id, full_name').eq('is_active', true).order('full_name') as any,
  ])

  if (ticketRes.error || !ticketRes.data) notFound()

  const ticket   = ticketRes.data as any
  const profile  = profileRes.data as { role: string } | null
  const rawComments = (commentsRes.data ?? []) as any[]
  const products = (productsRes.data ?? []) as { id: string; name: string }[]
  const projects = (projectsRes.data ?? []) as { id: string; name: string }[]
  const profiles = (profilesRes.data ?? []) as { id: string; full_name: string | null }[]

  const canEdit     = !READ_ONLY_ROLES.includes(profile?.role as never)
  const isReadOnly  = READ_ONLY_ROLES.includes(profile?.role as never)
  const isResolved  = ['resolved','closed'].includes(ticket.status)

  const reporter = Array.isArray(ticket.reporter) ? ticket.reporter[0] : ticket.reporter
  const assignee = Array.isArray(ticket.assignee) ? ticket.assignee[0] : ticket.assignee
  const product  = Array.isArray(ticket.products) ? ticket.products[0] : ticket.products
  const project  = Array.isArray(ticket.projects) ? ticket.projects[0] : ticket.projects

  // Transform comments (filter internal if read-only)
  const comments = rawComments
    .filter((c: any) => !c.is_internal || !isReadOnly)
    .map((c: any) => ({
      id: c.id, content: c.content, is_internal: c.is_internal, created_at: c.created_at,
      user: Array.isArray(c.user) ? (c.user[0] ?? null) : (c.user ?? null),
    }))

  const slaHours = SLA_HOURS[ticket.priority] ?? 24

  return (
    <div className="p-6 animate-fade-in space-y-6 max-w-5xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/tickets" className="hover:text-foreground flex items-center gap-1 transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" /> Tickets
        </Link>
        <span>/</span>
        <span className="font-mono text-xs">TKT-{ticket.ticket_number}</span>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-lg">{TYPE_ICONS[ticket.type]}</span>
            <span className="text-sm font-medium text-muted-foreground">{TYPE_LABELS[ticket.type]}</span>
            <Badge variant="outline" className={cn('text-xs border-transparent', getStatusBadgeColor(ticket.status))}>
              {STATUS_LABELS[ticket.status]}
            </Badge>
            <Badge variant="outline" className={cn('text-xs border-transparent', getPriorityBadge(ticket.priority))}>
              {ticket.priority} priority
            </Badge>
            {ticket.sla_breached && !isResolved && (
              <Badge variant="outline" className="text-xs border-red-300 bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400">
                SLA Breached
              </Badge>
            )}
          </div>
          <h1 className="text-xl font-bold tracking-tight leading-snug">{ticket.title}</h1>
          <p className="text-xs text-muted-foreground mt-1">
            TKT-{ticket.ticket_number} · Opened {formatRelativeTime(ticket.created_at)} by {reporter?.full_name ?? 'Unknown'}
          </p>
        </div>

        {canEdit && (
          <TicketActions
            ticket={{
              id: ticket.id, title: ticket.title, description: ticket.description,
              type: ticket.type, priority: ticket.priority, severity: ticket.severity,
              status: ticket.status, product_id: ticket.product_id, project_id: ticket.project_id,
              assignee_id: ticket.assignee_id, environment: ticket.environment,
              steps_to_reproduce: ticket.steps_to_reproduce,
              expected_behaviour: ticket.expected_behaviour, actual_behaviour: ticket.actual_behaviour,
            }}
            products={products} projects={projects} profiles={profiles}
            currentUserId={user.id}
          />
        )}
      </div>

      {/* SLA bar */}
      <Card className={cn(
        'border',
        ticket.sla_breached && !isResolved ? 'border-red-200 dark:border-red-800/50' : ''
      )}>
        <CardContent className="flex items-center justify-between p-4 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">SLA — {ticket.priority} priority ({slaHours}h target)</p>
              <p className="text-xs mt-0.5">
                Deadline: {ticket.sla_deadline
                  ? formatDate(ticket.sla_deadline, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' } as any)
                  : 'Not set'}
              </p>
            </div>
          </div>
          <SlaBadge
            deadline={ticket.sla_deadline}
            breached={ticket.sla_breached}
            resolved={isResolved}
            className="text-sm font-semibold"
          />
        </CardContent>
      </Card>

      {/* Main content + sidebar */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Main */}
        <div className="lg:col-span-2 space-y-5">
          {/* Description */}
          {ticket.description && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Description</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{ticket.description}</p>
              </CardContent>
            </Card>
          )}

          {/* Bug/Incident specific fields */}
          {(ticket.steps_to_reproduce || ticket.expected_behaviour || ticket.actual_behaviour) && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Reproduction Details</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {ticket.environment && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1">Environment</p>
                    <p className="text-sm text-muted-foreground">{ticket.environment}</p>
                  </div>
                )}
                {ticket.steps_to_reproduce && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1">Steps to Reproduce</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{ticket.steps_to_reproduce}</p>
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  {ticket.expected_behaviour && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-1">Expected</p>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{ticket.expected_behaviour}</p>
                    </div>
                  )}
                  {ticket.actual_behaviour && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-1">Actual</p>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{ticket.actual_behaviour}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Comments */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Comments ({comments.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <TicketComments
                ticketId={ticket.id}
                comments={comments}
                currentUserId={user.id}
                canComment={canEdit}
                isSupport={['super_admin','product_manager','project_manager','team_lead','support_agent','qa'].includes(profile?.role ?? '')}
              />
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Details</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              {/* Reporter */}
              <DetailRow label="Reporter">
                <PersonBadge name={reporter?.full_name} avatar={reporter?.avatar_url} />
              </DetailRow>

              {/* Assignee */}
              <DetailRow label="Assignee">
                {assignee
                  ? <PersonBadge name={assignee.full_name} avatar={assignee.avatar_url} />
                  : <span className="text-xs text-muted-foreground">Unassigned</span>}
              </DetailRow>

              <Separator />

              {/* Type */}
              <DetailRow label="Type">
                <span className="text-xs">{TYPE_ICONS[ticket.type]} {TYPE_LABELS[ticket.type]}</span>
              </DetailRow>

              {/* Severity */}
              <DetailRow label="Severity">
                <Badge variant="outline" className={cn('text-[10px] border-transparent', getPriorityBadge(ticket.severity))}>
                  {ticket.severity}
                </Badge>
              </DetailRow>

              {/* Product */}
              {product && (
                <DetailRow label="Product">
                  <Link href={`/products/${product.id}`} className="text-xs text-primary hover:underline flex items-center gap-1">
                    <Package className="h-3 w-3" />{product.name}
                  </Link>
                </DetailRow>
              )}

              {/* Project */}
              {project && (
                <DetailRow label="Project">
                  <Link href={`/projects/${project.id}`} className="text-xs text-primary hover:underline flex items-center gap-1">
                    <FolderKanban className="h-3 w-3" />{project.name}
                  </Link>
                </DetailRow>
              )}

              <Separator />

              <DetailRow label="Created">
                <span className="text-xs">{formatDate(ticket.created_at)}</span>
              </DetailRow>

              {ticket.resolved_at && (
                <DetailRow label="Resolved">
                  <span className="text-xs">{formatDate(ticket.resolved_at)}</span>
                </DetailRow>
              )}
            </CardContent>
          </Card>

          {/* Resolution notes */}
          {ticket.resolution_notes && (
            <Card className="border-green-200 dark:border-green-800/40">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-green-700 dark:text-green-400">Resolution</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{ticket.resolution_notes}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="text-muted-foreground text-xs shrink-0">{label}</span>
      <div className="text-right">{children}</div>
    </div>
  )
}

function PersonBadge({ name, avatar }: { name: string | null | undefined; avatar?: string | null }) {
  return (
    <div className="flex items-center gap-1.5 justify-end">
      <Avatar className="h-5 w-5">
        <AvatarImage src={avatar ?? undefined} />
        <AvatarFallback className="text-[8px] bg-blue-600 text-white">{getInitials(name)}</AvatarFallback>
      </Avatar>
      <span className="text-xs font-medium">{name ?? 'Unknown'}</span>
    </div>
  )
}
