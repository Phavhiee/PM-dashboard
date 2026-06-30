// src/app/(dashboard)/risks/page.tsx
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { RisksClient } from '@/components/risks/risks-client'
import { Skeleton } from '@/components/ui/skeleton'
import { READ_ONLY_ROLES } from '@/lib/constants'

export const metadata: Metadata = { title: 'Risk Management' }
export const revalidate = 30

export default async function RisksPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, risksRes, productsRes, projectsRes, profilesRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single() as any,
    supabase.from('risks').select('id, title, category, status, probability, impact, severity, due_date, mitigation_plan, owner_id, product_id, project_id, profiles:owner_id(full_name), products:product_id(name), projects:project_id(name)').order('severity', { ascending: false }) as any,
    supabase.from('products').select('id, name').order('name') as any,
    supabase.from('projects').select('id, name').order('name') as any,
    supabase.from('profiles').select('id, full_name').eq('is_active', true).order('full_name') as any,
  ])

  const profile = profileRes.data as { role: string } | null
  const risks = ((risksRes.data ?? []) as any[]).map((r: any) => ({
    id: r.id, title: r.title, category: r.category, status: r.status,
    probability: r.probability, impact: r.impact, severity: r.severity ?? (r.probability * r.impact),
    due_date: r.due_date, mitigation_plan: r.mitigation_plan,
    owner_name: Array.isArray(r.profiles) ? (r.profiles[0]?.full_name ?? null) : (r.profiles?.full_name ?? null),
    product_name: Array.isArray(r.products) ? (r.products[0]?.name ?? null) : (r.products?.name ?? null),
    project_name: Array.isArray(r.projects) ? (r.projects[0]?.name ?? null) : (r.projects?.name ?? null),
  }))

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight">Risk Register</h2>
        <p className="text-muted-foreground mt-1 text-sm">{risks.length} risks tracked · Interactive heatmap</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <RisksClient risks={risks} products={(productsRes.data??[]) as any[]} projects={(projectsRes.data??[]) as any[]} profiles={(profilesRes.data??[]) as any[]} currentUserId={user.id} canCreate={!READ_ONLY_ROLES.includes(profile?.role as never)} />
      </Suspense>
    </div>
  )
}
