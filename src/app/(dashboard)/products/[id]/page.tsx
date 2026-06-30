// src/app/(dashboard)/products/[id]/page.tsx
// Product detail — Server Component with tabbed layout.
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, ExternalLink, Github, Calendar, Pencil, Trash2,
  Users, FolderKanban, Ticket, ShieldAlert, FileText,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { cn, formatDate, getStatusBadgeColor, getHealthColor } from '@/lib/utils'
import { HEALTH_COLORS } from '@/lib/dashboard'
import { READ_ONLY_ROLES } from '@/lib/constants'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getInitials } from '@/lib/utils'
import { ProductDetailActions } from '@/components/products/product-detail-actions'

interface Props {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('products').select('name').eq('id', id).single() as any
  return { title: data?.name ?? 'Product' }
}

const HEALTH_LABELS: Record<string, string> = {
  healthy: 'Healthy', at_risk: 'At Risk', critical: 'Critical', unknown: 'Unknown',
}
const STATUS_LABELS: Record<string, string> = {
  planning: 'Planning', active: 'Active', archived: 'Archived', sunset: 'Sunset',
}

export default async function ProductDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, productRes, membersRes, projectsRes, kpisRes, risksRes, ticketsRes, docsRes] =
    await Promise.all([
      supabase.from('profiles').select('role').eq('id', user.id).single() as any,
      supabase
        .from('products')
        .select('*, profiles:owner_id(id, full_name, avatar_url, job_title), product_categories:category_id(id, name, color)')
        .eq('id', id)
        .single() as any,
      supabase
        .from('product_members')
        .select('id, role, profiles:user_id(id, full_name, avatar_url, job_title, role)')
        .eq('product_id', id) as any,
      supabase
        .from('projects')
        .select('id, name, status, completion_percentage, priority, end_date')
        .eq('product_id', id)
        .order('updated_at', { ascending: false }) as any,
      supabase
        .from('product_kpis')
        .select('*')
        .eq('product_id', id)
        .eq('is_active', true)
        .order('name') as any,
      supabase
        .from('risks')
        .select('id, title, severity, status, category')
        .eq('product_id', id)
        .not('status', 'in', '("closed","accepted")')
        .order('severity', { ascending: false })
        .limit(5) as any,
      supabase
        .from('tickets')
        .select('id, title, ticket_number, status, priority, type, created_at')
        .eq('product_id', id)
        .in('status', ['open','in_progress','pending'])
        .order('created_at', { ascending: false })
        .limit(10) as any,
      supabase
        .from('documents')
        .select('id, title, type, status, updated_at')
        .eq('product_id', id)
        .order('updated_at', { ascending: false })
        .limit(8) as any,
    ])

  if (productRes.error || !productRes.data) notFound()

  const product = productRes.data as any
  const profile = profileRes.data as { role: string } | null
  const members = (membersRes.data ?? []) as any[]
  const projects = (projectsRes.data ?? []) as any[]
  const kpis = (kpisRes.data ?? []) as any[]
  const risks = (risksRes.data ?? []) as any[]
  const tickets = (ticketsRes.data ?? []) as any[]
  const docs = (docsRes.data ?? []) as any[]

  const canEdit = !READ_ONLY_ROLES.includes(profile?.role as never)
  const owner = Array.isArray(product.profiles) ? product.profiles[0] : product.profiles
  const category = Array.isArray(product.product_categories) ? product.product_categories[0] : product.product_categories
  const healthColor = HEALTH_COLORS[product.health_status] ?? '#94a3b8'

  return (
    <div className="p-6 animate-fade-in space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/products" className="hover:text-foreground transition-colors flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" />
          Products
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium">{product.name}</span>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          {/* Health dot */}
          <div
            className="mt-1.5 h-3 w-3 rounded-full shrink-0"
            style={{ backgroundColor: healthColor }}
            title={HEALTH_LABELS[product.health_status]}
          />
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight">{product.name}</h1>
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              {category && (
                <Badge variant="outline" className="text-xs">
                  {category.name}
                </Badge>
              )}
              <Badge
                variant="outline"
                className={cn('text-xs border-transparent', getStatusBadgeColor(product.status))}
              >
                {STATUS_LABELS[product.status] ?? product.status}
              </Badge>
              <span className={cn('text-xs font-medium', getHealthColor(product.health_status))}>
                {HEALTH_LABELS[product.health_status]}
              </span>
            </div>
          </div>
        </div>

        {canEdit && (
          <ProductDetailActions
            productId={product.id}
            product={{
              id: product.id,
              name: product.name,
              description: product.description,
              category_id: product.category_id,
              status: product.status,
              health_status: product.health_status,
              tech_stack: product.tech_stack ?? [],
              vision: product.vision,
              start_date: product.start_date,
              target_date: product.target_date,
              website_url: product.website_url,
              repository_url: product.repository_url,
            }}
            canEdit={canEdit}
          />
        )}
      </div>

      {/* Quick stats bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Projects', value: projects.length, icon: FolderKanban, href: `/projects?product=${id}` },
          { label: 'Open Tickets', value: tickets.length, icon: Ticket, href: `/tickets?product=${id}` },
          { label: 'Open Risks', value: risks.length, icon: ShieldAlert, href: `/risks?product=${id}` },
          { label: 'Documents', value: docs.length, icon: FileText, href: `/docs?product=${id}` },
        ].map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href}>
            <Card className="hover:border-primary/50 transition-colors cursor-pointer">
              <CardContent className="flex items-center gap-3 p-4">
                <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-lg font-bold">{value}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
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
          <TabsTrigger value="team" className="text-xs">
            Team {members.length > 0 && `(${members.length})`}
          </TabsTrigger>
          <TabsTrigger value="projects" className="text-xs">
            Projects {projects.length > 0 && `(${projects.length})`}
          </TabsTrigger>
          <TabsTrigger value="risks" className="text-xs">
            Risks {risks.length > 0 && `(${risks.length})`}
          </TabsTrigger>
        </TabsList>

        {/* ── Overview tab ──────────────────────────────────────────────────── */}
        <TabsContent value="overview" className="mt-4 space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Main info */}
            <div className="lg:col-span-2 space-y-4">
              {product.description && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Description</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                      {product.description}
                    </p>
                  </CardContent>
                </Card>
              )}

              {product.vision && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Vision / Mission</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                      {product.vision}
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* KPIs */}
              {kpis.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Key Performance Indicators</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {kpis.map((kpi: any) => {
                        const pct = kpi.target_value
                          ? Math.min(100, Math.round(((kpi.current_value ?? 0) / kpi.target_value) * 100))
                          : null
                        return (
                          <div key={kpi.id}>
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-sm font-medium">{kpi.name}</span>
                              <span className="text-sm font-bold">
                                {kpi.current_value ?? '—'}
                                {kpi.unit && <span className="text-muted-foreground font-normal ml-1">{kpi.unit}</span>}
                                {kpi.target_value && (
                                  <span className="text-muted-foreground font-normal">
                                    {' '}/ {kpi.target_value}{kpi.unit}
                                  </span>
                                )}
                              </span>
                            </div>
                            {pct !== null && <Progress value={pct} className="h-1.5" />}
                            {kpi.description && (
                              <p className="text-[11px] text-muted-foreground mt-1">{kpi.description}</p>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Sidebar info */}
            <div className="space-y-4">
              {/* Owner */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-muted-foreground shrink-0">Owner</span>
                    {owner ? (
                      <div className="flex items-center gap-1.5">
                        <Avatar className="h-5 w-5">
                          <AvatarImage src={owner.avatar_url ?? undefined} />
                          <AvatarFallback className="text-[9px] bg-blue-600 text-white">
                            {getInitials(owner.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium text-xs">{owner.full_name}</span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-xs">Unassigned</span>
                    )}
                  </div>

                  {product.start_date && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Start</span>
                      <span className="font-medium text-xs">{formatDate(product.start_date)}</span>
                    </div>
                  )}
                  {product.target_date && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Target</span>
                      <span className="font-medium text-xs">{formatDate(product.target_date)}</span>
                    </div>
                  )}

                  {product.tech_stack?.length > 0 && (
                    <div>
                      <span className="text-muted-foreground">Tech Stack</span>
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {product.tech_stack.map((t: string) => (
                          <span key={t} className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {product.website_url && (
                    <a href={product.website_url} target="_blank" rel="noopener noreferrer"
                       className="flex items-center gap-1 text-primary text-xs hover:underline">
                      <ExternalLink className="h-3 w-3" /> Website
                    </a>
                  )}
                  {product.repository_url && (
                    <a href={product.repository_url} target="_blank" rel="noopener noreferrer"
                       className="flex items-center gap-1 text-primary text-xs hover:underline">
                      <Github className="h-3 w-3" /> Repository
                    </a>
                  )}
                </CardContent>
              </Card>

              {/* Recent tickets */}
              {tickets.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Open Tickets</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1.5">
                    {tickets.slice(0, 5).map((t: any) => (
                      <Link key={t.id} href="/tickets">
                        <div className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted text-xs transition-colors">
                          <Badge
                            variant="outline"
                            className={cn('text-[9px] px-1 py-0 h-4 border-transparent shrink-0', getStatusBadgeColor(t.priority))}
                          >
                            {t.priority}
                          </Badge>
                          <span className="truncate">TKT-{t.ticket_number} {t.title}</span>
                        </div>
                      </Link>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        {/* ── Team tab ───────────────────────────────────────────────────────── */}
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
                        {p?.job_title && (
                          <p className="text-[10px] text-muted-foreground truncate">{p.job_title}</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* ── Projects tab ───────────────────────────────────────────────────── */}
        <TabsContent value="projects" className="mt-4">
          {projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 rounded-lg border border-dashed">
              <FolderKanban className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">No projects linked to this product</p>
              <Link href={`/projects?new=1&product=${id}`} className="text-xs text-primary hover:underline">
                Create a project for this product →
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {projects.map((proj: any) => (
                <Link key={proj.id} href={`/projects/${proj.id}`}>
                  <Card className="hover:border-primary/50 transition-colors">
                    <CardContent className="flex items-center gap-4 p-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-sm font-medium truncate">{proj.name}</p>
                          <Badge
                            variant="outline"
                            className={cn('text-[10px] px-1.5 py-0 h-4 border-transparent shrink-0', getStatusBadgeColor(proj.status))}
                          >
                            {proj.status.replace('_', ' ')}
                          </Badge>
                        </div>
                        <Progress value={proj.completion_percentage} className="h-1.5" />
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold">{proj.completion_percentage}%</p>
                        {proj.end_date && (
                          <p className="text-[10px] text-muted-foreground">
                            Due {formatDate(proj.end_date, { month: 'short', day: 'numeric' })}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ── Risks tab ──────────────────────────────────────────────────────── */}
        <TabsContent value="risks" className="mt-4">
          {risks.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 rounded-lg border border-dashed">
              <ShieldAlert className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">No open risks for this product</p>
            </div>
          ) : (
            <div className="space-y-2">
              {risks.map((r: any) => (
                <Link key={r.id} href="/risks">
                  <div className="flex items-center gap-3 rounded-lg border px-4 py-3 hover:border-primary/50 transition-colors">
                    <div
                      className="h-8 w-1 rounded-full shrink-0"
                      style={{
                        backgroundColor: r.severity >= 20 ? '#ef4444' : r.severity >= 15 ? '#f97316' : r.severity >= 9 ? '#eab308' : '#22c55e',
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{r.title}</p>
                      <p className="text-xs text-muted-foreground capitalize">{r.category} · {r.status}</p>
                    </div>
                    <span className="text-xs font-bold shrink-0">
                      Sev {r.severity}
                    </span>
                  </div>
                </Link>
              ))}
              <Link href="/risks" className="block text-center text-xs text-primary hover:underline pt-2">
                View all risks →
              </Link>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
