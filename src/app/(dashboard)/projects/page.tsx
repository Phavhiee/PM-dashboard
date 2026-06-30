// src/app/(dashboard)/projects/page.tsx
// Project management list — Server Component.
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ProjectsClient } from '@/components/projects/projects-client'
import { Skeleton } from '@/components/ui/skeleton'
import { READ_ONLY_ROLES } from '@/lib/constants'

export const metadata: Metadata = { title: 'Project Management' }
export const revalidate = 30

export default async function ProjectsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, projectsRes, productsRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single() as any,
    supabase
      .from('projects')
      .select('id, name, description, status, priority, completion_percentage, end_date, start_date, product_id, owner_id, budget, budget_used, profiles:owner_id(full_name), products:product_id(name)')
      .order('updated_at', { ascending: false }) as any,
    supabase.from('products').select('id, name').order('name') as any,
  ])

  const profile = profileRes.data as { role: string } | null
  const rawProjects = (projectsRes.data ?? []) as any[]
  const products = (productsRes.data ?? []) as { id: string; name: string }[]

  const projects = rawProjects.map((p: any) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    status: p.status,
    priority: p.priority,
    completion_percentage: p.completion_percentage,
    end_date: p.end_date,
    start_date: p.start_date,
    product_id: p.product_id,
    budget: p.budget,
    budget_used: p.budget_used ?? 0,
    product_name: Array.isArray(p.products) ? (p.products[0]?.name ?? null) : (p.products?.name ?? null),
    owner_name: Array.isArray(p.profiles) ? (p.profiles[0]?.full_name ?? null) : (p.profiles?.full_name ?? null),
  }))

  const canCreate = !READ_ONLY_ROLES.includes(profile?.role as never)

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight">Project Management</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          {projects.length} project{projects.length !== 1 ? 's' : ''} · List and Kanban views
        </p>
      </div>

      <Suspense fallback={<ProjectsLoadingSkeleton />}>
        <ProjectsClient projects={projects} products={products} canCreate={canCreate} />
      </Suspense>
    </div>
  )
}

function ProjectsLoadingSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-12 rounded-lg" />
      ))}
    </div>
  )
}
