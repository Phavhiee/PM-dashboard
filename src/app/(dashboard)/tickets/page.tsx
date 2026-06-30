// src/app/(dashboard)/tickets/page.tsx
// Ticket management — Server Component.
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { TicketsClient } from '@/components/tickets/tickets-client'
import { Skeleton } from '@/components/ui/skeleton'
import { READ_ONLY_ROLES } from '@/lib/constants'

export const metadata: Metadata = { title: 'Ticket Management' }
export const revalidate = 30

export default async function TicketsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, ticketsRes, productsRes, projectsRes, profilesRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single() as any,
    supabase
      .from('tickets')
      .select('id, ticket_number, title, type, status, priority, severity, sla_deadline, sla_breached, created_at, resolved_at, assignee_id, product_id, project_id, profiles:assignee_id(full_name), products:product_id(name), projects:project_id(name)')
      .order('created_at', { ascending: false }) as any,
    supabase.from('products').select('id, name').order('name') as any,
    supabase.from('projects').select('id, name').order('name') as any,
    supabase.from('profiles').select('id, full_name').eq('is_active', true).order('full_name') as any,
  ])

  const profile  = profileRes.data as { role: string } | null
  const rawTickets = (ticketsRes.data ?? []) as any[]
  const products = (productsRes.data ?? []) as { id: string; name: string }[]
  const projects = (projectsRes.data ?? []) as { id: string; name: string }[]
  const profiles = (profilesRes.data ?? []) as { id: string; full_name: string | null }[]

  const tickets = rawTickets.map((t: any) => ({
    id: t.id,
    ticket_number: t.ticket_number,
    title: t.title,
    type: t.type,
    status: t.status,
    priority: t.priority,
    severity: t.severity,
    sla_deadline: t.sla_deadline,
    sla_breached: t.sla_breached,
    created_at: t.created_at,
    resolved_at: t.resolved_at,
    assignee_name: Array.isArray(t.profiles) ? (t.profiles[0]?.full_name ?? null) : (t.profiles?.full_name ?? null),
    product_name:  Array.isArray(t.products) ? (t.products[0]?.name ?? null) : (t.products?.name ?? null),
    project_name:  Array.isArray(t.projects) ? (t.projects[0]?.name ?? null) : (t.projects?.name ?? null),
  }))

  const canCreate = !READ_ONLY_ROLES.includes(profile?.role as never)

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight">Ticket Management</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          {tickets.length} ticket{tickets.length !== 1 ? 's' : ''} · SLA tracking enabled
        </p>
      </div>

      <Suspense fallback={<div className="space-y-2">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-12"/>)}</div>}>
        <TicketsClient
          tickets={tickets}
          products={products} projects={projects} profiles={profiles}
          currentUserId={user.id}
          canCreate={canCreate}
        />
      </Suspense>
    </div>
  )
}
