// src/app/(dashboard)/dashboard/page.tsx
// Executive Dashboard — Server Component.
// All data is fetched server-side. Chart components are client components
// that receive only plain serialisable props.
//
// Security:
//   - supabase.auth.getUser() validates the session before any data is fetched.
//   - All queries run through the anon client, so RLS is enforced.
//   - No Supabase client or keys are passed to child components.

import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import {
  Package, FolderKanban, CheckSquare, Ticket,
  ShieldAlert, Sparkles, TrendingUp,
} from 'lucide-react'
import Link from 'next/link'

import { createClient } from '@/lib/supabase/server'
import { fetchDashboardData } from '@/lib/dashboard'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

import { KpiCard }               from '@/components/dashboard/kpi-card'
import { ProjectStatusChart }    from '@/components/dashboard/project-status-chart'
import { TicketPriorityChart }   from '@/components/dashboard/ticket-priority-chart'
import { PortfolioHealthWidget } from '@/components/dashboard/portfolio-health-widget'
import { MilestonesWidget }      from '@/components/dashboard/milestones-widget'
import { RiskSummaryWidget }     from '@/components/dashboard/risk-summary-widget'
import { ActivityFeed }          from '@/components/dashboard/activity-feed'
import { ReleasesWidget }        from '@/components/dashboard/releases-widget'
import { SlaBreachBanner }       from '@/components/dashboard/sla-breach-banner'
import { QuickActions }          from '@/components/dashboard/quick-actions'
import { ProjectListWidget }     from '@/components/dashboard/project-list-widget'

export const metadata: Metadata = { title: 'Executive Dashboard' }

// Revalidate every 60 seconds so the dashboard stays fresh without SSR on every visit.
export const revalidate = 60

function greeting(name: string | null | undefined): string {
  const hour = new Date().getHours()
  const first = name?.split(' ')[0] ?? 'there'
  if (hour < 12) return `Good morning, ${first}`
  if (hour < 18) return `Good afternoon, ${first}`
  return `Good evening, ${first}`
}

function todayLabel(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [profileRes, dashData, projectsFullRes] = await Promise.all([
    supabase.from('profiles').select('full_name, role').eq('id', user.id).single() as any,
    fetchDashboardData(supabase as any),
    supabase
      .from('projects')
      .select('id, name, status, priority, completion_percentage, end_date')
      .order('updated_at', { ascending: false })
      .limit(8) as any,
  ])

  const profile = profileRes.data as { full_name: string | null; role: string } | null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const projectsFull = (projectsFullRes.data ?? []) as any[]

  const {
    kpis,
    projectStatusData,
    ticketPriorityData,
    upcomingMilestones,
    topRisks,
    productHealth,
    activityItems,
    recentItems,
    upcomingReleases,
  } = dashData

  const isExecutiveView = profile?.role === 'executive' || profile?.role === 'super_admin' || profile?.role === 'product_manager'

  return (
    <div className="flex flex-col gap-6 p-6 pb-12 animate-fade-in">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {greeting(profile?.full_name)}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">{todayLabel()}</p>
        </div>
        {isExecutiveView && (
          <div className="flex gap-2 shrink-0">
            <Button variant="outline" size="sm" asChild>
              <Link href="/copilot?mode=weekly_update">
                <Sparkles className="h-3.5 w-3.5 mr-1.5 text-amber-500" />
                Generate Weekly Update
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/reports">
                <TrendingUp className="h-3.5 w-3.5 mr-1.5" />
                Reports
              </Link>
            </Button>
          </div>
        )}
      </div>

      {/* ── SLA breach banner ───────────────────────────────────────────────── */}
      <SlaBreachBanner
        breachCount={kpis.tickets.slaBreached}
        criticalOpen={kpis.tickets.critical}
      />

      {/* ── KPI cards ───────────────────────────────────────────────────────── */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Products"
          value={kpis.products.total}
          icon={Package}
          iconColor="text-blue-600"
          iconBg="bg-blue-100 dark:bg-blue-900/30"
          subStats={[
            { label: 'active',   value: kpis.products.active,  color: 'text-blue-600' },
            { label: 'at risk',  value: kpis.products.atRisk,  color: kpis.products.atRisk > 0 ? 'text-orange-500' : undefined },
            { label: 'healthy',  value: kpis.products.healthy, color: 'text-green-600' },
          ]}
        />
        <KpiCard
          title="Projects"
          value={kpis.projects.total}
          icon={FolderKanban}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-100 dark:bg-indigo-900/30"
          subStats={[
            { label: 'active',   value: kpis.projects.active,    color: 'text-blue-600' },
            { label: 'at risk',  value: kpis.projects.atRisk,    color: kpis.projects.atRisk > 0 ? 'text-orange-500' : undefined },
            { label: 'delayed',  value: kpis.projects.delayed,   color: kpis.projects.delayed > 0 ? 'text-red-500' : undefined },
          ]}
        />
        <KpiCard
          title="Tasks"
          value={kpis.tasks.total}
          icon={CheckSquare}
          iconColor="text-green-600"
          iconBg="bg-green-100 dark:bg-green-900/30"
          subStats={[
            { label: 'in progress', value: kpis.tasks.inProgress, color: 'text-blue-600' },
            { label: 'done',        value: kpis.tasks.done,        color: 'text-green-600' },
            { label: 'overdue',     value: kpis.tasks.overdue,     color: kpis.tasks.overdue > 0 ? 'text-red-500' : undefined },
          ]}
        />
        <KpiCard
          title="Tickets"
          value={kpis.tickets.total}
          icon={Ticket}
          iconColor="text-purple-600"
          iconBg="bg-purple-100 dark:bg-purple-900/30"
          subStats={[
            { label: 'open',       value: kpis.tickets.open,        color: 'text-blue-600' },
            { label: 'SLA breach', value: kpis.tickets.slaBreached, color: kpis.tickets.slaBreached > 0 ? 'text-red-500' : undefined },
            { label: 'critical',   value: kpis.tickets.critical,    color: kpis.tickets.critical > 0 ? 'text-orange-500' : undefined },
          ]}
        />
      </div>

      {/* ── Quick actions ────────────────────────────────────────────────────── */}
      <QuickActions />

      {/* ── Row 1: Project status + Ticket breakdown ────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-5">
        {/* Project status donut */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Project Status</CardTitle>
            <CardDescription className="text-xs">All projects by current status</CardDescription>
          </CardHeader>
          <CardContent>
            <ProjectStatusChart
              data={projectStatusData}
              total={kpis.projects.total}
            />
          </CardContent>
        </Card>

        {/* Active projects list */}
        <Card className="lg:col-span-3">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">Active Projects</CardTitle>
                <CardDescription className="text-xs">Progress and status at a glance</CardDescription>
              </div>
              <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                <Link href="/projects">View all</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <ProjectListWidget projects={projectsFull} />
          </CardContent>
        </Card>
      </div>

      {/* ── Row 2: Ticket chart + Portfolio health ───────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-5">
        {/* Ticket priority chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Ticket Breakdown</CardTitle>
            <CardDescription className="text-xs">Open vs resolved by priority</CardDescription>
          </CardHeader>
          <CardContent>
            <TicketPriorityChart data={ticketPriorityData} />
          </CardContent>
        </Card>

        {/* Portfolio health */}
        <Card className="lg:col-span-3">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">Portfolio Health</CardTitle>
                <CardDescription className="text-xs">Product status and open workload</CardDescription>
              </div>
              <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                <Link href="/products">View all</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <PortfolioHealthWidget products={productHealth} />
          </CardContent>
        </Card>
      </div>

      {/* ── Row 3: Activity + Side widgets ──────────────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Activity feed */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Recent Activity</CardTitle>
            <CardDescription className="text-xs">
              {activityItems.length > 0
                ? 'Your latest notifications'
                : 'Latest items across your portfolio'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ActivityFeed
              notifications={activityItems}
              recentItems={recentItems}
            />
          </CardContent>
        </Card>

        {/* Right column: milestones + risks + releases */}
        <div className="flex flex-col gap-4">
          {/* Upcoming milestones */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Upcoming Milestones</CardTitle>
              <CardDescription className="text-xs">Next 14 days</CardDescription>
            </CardHeader>
            <CardContent>
              <MilestonesWidget milestones={upcomingMilestones} />
            </CardContent>
          </Card>

          {/* Upcoming releases */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Upcoming Releases</CardTitle>
              <CardDescription className="text-xs">Planned deployments</CardDescription>
            </CardHeader>
            <CardContent>
              <ReleasesWidget releases={upcomingReleases} />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Row 4: Risk register ─────────────────────────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-red-500" />
                  Top Risks
                </CardTitle>
                <CardDescription className="text-xs">Highest-severity open risks</CardDescription>
              </div>
              <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                <Link href="/risks">View register</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <RiskSummaryWidget risks={topRisks} />
          </CardContent>
        </Card>

        {/* Risk stats summary */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Risk Summary</CardTitle>
            <CardDescription className="text-xs">Current risk exposure</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 mb-4">
              {[
                { label: 'Total Risks',  value: kpis.risks.total,    color: 'text-foreground' },
                { label: 'Critical (≥20)', value: kpis.risks.critical, color: kpis.risks.critical > 0 ? 'text-red-500' : 'text-foreground' },
                { label: 'High (≥12)',   value: kpis.risks.high,     color: kpis.risks.high > 0 ? 'text-orange-500' : 'text-foreground' },
              ].map(({ label, value, color }) => (
                <div key={label} className="text-center">
                  <p className={`text-2xl font-bold ${color}`}>{value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-tight">{label}</p>
                </div>
              ))}
            </div>
            {kpis.risks.open > 0 ? (
              <div className="rounded-lg bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800/40 px-3 py-2.5">
                <p className="text-xs text-orange-700 dark:text-orange-300 font-medium">
                  {kpis.risks.open} risk{kpis.risks.open > 1 ? 's' : ''} identified or assessed —
                  mitigation required
                </p>
              </div>
            ) : kpis.risks.total > 0 ? (
              <div className="rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800/40 px-3 py-2.5">
                <p className="text-xs text-green-700 dark:text-green-300 font-medium">
                  All risks have mitigation plans in place
                </p>
              </div>
            ) : (
              <div className="rounded-lg bg-muted px-3 py-2.5">
                <p className="text-xs text-muted-foreground">
                  No risks registered yet.{' '}
                  <Link href="/risks?new=1" className="text-primary hover:underline">Add your first risk →</Link>
                </p>
              </div>
            )}
            <div className="mt-3 pt-3 border-t text-center">
              <Link href="/copilot?mode=risk_detector" className="text-xs text-primary hover:underline flex items-center justify-center gap-1">
                <Sparkles className="h-3 w-3 text-amber-500" />
                AI Risk Detector (Phase 7)
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

    </div>
  )
}
