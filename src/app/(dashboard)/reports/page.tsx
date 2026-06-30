// src/app/(dashboard)/reports/page.tsx
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ReportsClient } from '@/components/reports/reports-client'

export const metadata: Metadata = { title: 'Reporting' }
export const revalidate = 60

export default async function ReportsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [productsRes, projectsRes, ticketsRes, risksRes] = await Promise.all([
    supabase.from('products').select('id, name, status, health_status') as any,
    supabase.from('projects').select('id, name, status, priority, completion_percentage, end_date') as any,
    supabase.from('tickets').select('id, ticket_number, title, status, priority, sla_breached') as any,
    supabase.from('risks').select('id, title, severity, category, status') as any,
  ])

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight">Reporting</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Live data reports · Export as CSV or print to PDF
        </p>
      </div>
      <ReportsClient
        products={productsRes.data ?? []}
        projects={projectsRes.data ?? []}
        tickets={ticketsRes.data ?? []}
        risks={risksRes.data ?? []}
      />
    </div>
  )
}
