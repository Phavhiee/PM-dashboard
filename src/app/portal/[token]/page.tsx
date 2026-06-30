// src/app/portal/[token]/page.tsx
// Public stakeholder portal — no authentication required.
// Access is gated by a secure random token. Validates expiry and active status.
// Uses the Supabase anon key; RLS allows reading active portal links by token.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { cn, formatDate, getStatusBadgeColor } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { HEALTH_COLORS } from '@/lib/dashboard'

interface Props { params: Promise<{ token: string }> }

export const metadata: Metadata = { title: 'Portfolio Update' }

export default async function PublicPortalPage({ params }: Props) {
  const { token } = await params

  // Use a fresh server client — this page is public, no user session
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } }
  )

  // Validate token
  const { data: portalLink } = await supabase
    .from('stakeholder_portal_links')
    .select('*')
    .eq('token', token)
    .eq('is_active', true)
    .single() as any

  if (!portalLink) notFound()

  // Check expiry
  if (portalLink.expires_at && new Date(portalLink.expires_at) < new Date()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Link Expired</h1>
          <p className="text-muted-foreground">This portal link has expired. Contact the sender for a new one.</p>
        </div>
      </div>
    )
  }

  // Increment view count (fire-and-forget, ignore errors)
  supabase
    .from('stakeholder_portal_links')
    .update({ view_count: (portalLink.view_count ?? 0) + 1 })
    .eq('id', portalLink.id)
    .then(() => {}) // eslint-disable-line

  // Fetch public data.
  // If product_ids / project_ids are empty, show ALL — empty array means "no scope restriction".
  const productIds: string[] = portalLink.product_ids ?? []
  const projectIds: string[] = portalLink.project_ids ?? []

  // Build base queries then conditionally filter by scope
  const productsQuery = supabase
    .from('products')
    .select('id, name, status, health_status, description, target_date')
    .order('name')
  if (productIds.length > 0) productsQuery.in('id', productIds)

  const projectsQuery = supabase
    .from('projects')
    .select('id, name, status, completion_percentage, end_date, description')
    .order('name')
  if (projectIds.length > 0) projectsQuery.in('id', projectIds)

  const releasesQuery = supabase
    .from('releases')
    .select('id, name, version, status, planned_date, environment, products:product_id(name)')
    .in('status', ['planning','ready','in_progress','deployed'])
    .order('planned_date')
  if (productIds.length > 0) releasesQuery.in('product_id', productIds)

  const decisionsQuery = supabase
    .from('decisions')
    .select('id, title, decision_date, impact, status, reason')
    .eq('status', 'decided')
    .order('decision_date', { ascending: false })
    .limit(5)
  if (productIds.length > 0) decisionsQuery.in('product_id', productIds)

  const milestonesQuery = supabase
    .from('project_milestones')
    .select('id, name, due_date, status, projects:project_id(name)')
    .neq('status', 'missed')
    .order('due_date')
    .limit(10)
  if (projectIds.length > 0) milestonesQuery.in('project_id', projectIds)

  const [productsRes, projectsRes, releasesRes, decisionsRes, milestonesRes] = await Promise.all([
    productsQuery as any,
    projectsQuery as any,
    releasesQuery as any,
    decisionsQuery as any,
    milestonesQuery as any,
  ])

  const products  = (productsRes.data  ?? []) as any[]
  const projects  = (projectsRes.data  ?? []) as any[]
  const releases  = (releasesRes.data  ?? []) as any[]
  const decisions = (decisionsRes.data ?? []) as any[]
  const milestones = (milestonesRes.data ?? []) as any[]

  const STATUS_LABELS: Record<string,string> = { planning:'Planning', active:'Active', at_risk:'At Risk', delayed:'Delayed', completed:'Completed', cancelled:'Cancelled', ready:'Ready', in_progress:'In Progress', deployed:'Deployed' }
  const HEALTH_LABELS: Record<string,string> = { healthy:'Healthy', at_risk:'At Risk', critical:'Critical', unknown:'Unknown' }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border-b">
        <div className="max-w-5xl mx-auto px-6 py-6">
          <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Portfolio Update</p>
          <h1 className="text-2xl font-bold">{portalLink.title}</h1>
          {portalLink.description && <p className="text-muted-foreground mt-1">{portalLink.description}</p>}
          <p className="text-xs text-muted-foreground mt-2">Generated {formatDate(new Date().toISOString())}</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
        {/* Products */}
        {products.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold mb-3">Product Portfolio</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p: any) => (
                <Card key={p.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: HEALTH_COLORS[p.health_status] ?? '#94a3b8' }} />
                      <p className="font-semibold text-sm">{p.name}</p>
                    </div>
                    <div className="flex gap-2 flex-wrap mb-2">
                      <Badge variant="outline" className={cn('text-[10px] border-transparent', getStatusBadgeColor(p.status))}>{p.status}</Badge>
                      <span className="text-[10px] text-muted-foreground">{HEALTH_LABELS[p.health_status] ?? p.health_status}</span>
                    </div>
                    {p.description && <p className="text-xs text-muted-foreground line-clamp-2">{p.description}</p>}
                    {p.target_date && <p className="text-[10px] text-muted-foreground mt-2">Target: {formatDate(p.target_date)}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Projects */}
        {projects.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold mb-3">Projects</h2>
            <div className="space-y-2">
              {projects.map((p: any) => (
                <div key={p.id} className="flex items-center gap-4 rounded-lg border bg-white dark:bg-slate-900 px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{p.name}</p>
                    {p.description && <p className="text-xs text-muted-foreground truncate">{p.description}</p>}
                  </div>
                  <Badge variant="outline" className={cn('text-[10px] border-transparent shrink-0', getStatusBadgeColor(p.status))}>{STATUS_LABELS[p.status] ?? p.status}</Badge>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold">{p.completion_percentage}%</p>
                    {p.end_date && <p className="text-[10px] text-muted-foreground">Due {formatDate(p.end_date, { month:'short', day:'numeric' })}</p>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Milestones */}
        {milestones.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold mb-3">Upcoming Milestones</h2>
            <div className="space-y-1.5">
              {milestones.map((m: any) => {
                const proj = Array.isArray(m.projects) ? m.projects[0] : m.projects
                return (
                  <div key={m.id} className="flex items-center justify-between rounded-lg border bg-white dark:bg-slate-900 px-4 py-2.5">
                    <div>
                      <p className="text-sm font-medium">{m.name}</p>
                      {proj && <p className="text-xs text-muted-foreground">{proj.name}</p>}
                    </div>
                    <div className="text-right">
                      <Badge variant="outline" className={cn('text-[10px] border-transparent mb-0.5', getStatusBadgeColor(m.status))}>{m.status}</Badge>
                      <p className="text-xs text-muted-foreground">{formatDate(m.due_date, { month:'short', day:'numeric', year:'numeric' })}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* Releases */}
        {releases.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold mb-3">Upcoming Releases</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {releases.map((r: any) => {
                const prod = Array.isArray(r.products) ? r.products[0] : r.products
                return (
                  <Card key={r.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-semibold">{r.name}</p>
                        <Badge variant="outline" className={cn('text-[10px] border-transparent', getStatusBadgeColor(r.status))}>{STATUS_LABELS[r.status] ?? r.status}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground font-mono mb-1">{r.version}</p>
                      {prod && <p className="text-xs text-muted-foreground">📦 {prod.name}</p>}
                      {r.planned_date && <p className="text-[10px] text-muted-foreground mt-1.5">{formatDate(r.planned_date)}</p>}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </section>
        )}

        {/* Decisions */}
        {decisions.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold mb-3">Recent Decisions</h2>
            <div className="space-y-2">
              {decisions.map((d: any) => (
                <div key={d.id} className="rounded-lg border bg-white dark:bg-slate-900 px-4 py-3">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm font-medium">{d.title}</p>
                    <span className="text-xs text-muted-foreground shrink-0 ml-2">{formatDate(d.decision_date, { month:'short', day:'numeric' })}</span>
                  </div>
                  {d.reason && <p className="text-xs text-muted-foreground">{d.reason}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="border-t pt-6 text-center">
          <p className="text-xs text-muted-foreground">
            This is a read-only snapshot shared via PM Command Center.
            {portalLink.expires_at && ` Link expires ${formatDate(portalLink.expires_at)}.`}
          </p>
        </footer>
      </div>
    </div>
  )
}
