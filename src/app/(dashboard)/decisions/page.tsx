// src/app/(dashboard)/decisions/page.tsx
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { DecisionsClient } from '@/components/decisions/decisions-client'
import { Skeleton } from '@/components/ui/skeleton'
import { READ_ONLY_ROLES } from '@/lib/constants'

export const metadata: Metadata = { title: 'Decision Register' }
export const revalidate = 30

export default async function DecisionsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, decisionsRes, productsRes, projectsRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single() as any,
    supabase.from('decisions').select('*, profiles:owner_id(full_name), products:product_id(name), projects:project_id(name)').order('decision_date', { ascending: false }) as any,
    supabase.from('products').select('id, name').order('name') as any,
    supabase.from('projects').select('id, name').order('name') as any,
  ])

  const profile = profileRes.data as { role: string } | null
  const decisions = ((decisionsRes.data ?? []) as any[]).map((d:any) => ({
    ...d,
    owner_name: Array.isArray(d.profiles) ? (d.profiles[0]?.full_name ?? null) : (d.profiles?.full_name ?? null),
    product_name: Array.isArray(d.products) ? (d.products[0]?.name ?? null) : (d.products?.name ?? null),
    project_name: Array.isArray(d.projects) ? (d.projects[0]?.name ?? null) : (d.projects?.name ?? null),
  }))

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6"><h2 className="text-2xl font-bold tracking-tight">Decision Register</h2><p className="text-muted-foreground mt-1 text-sm">{decisions.length} decisions logged</p></div>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <DecisionsClient decisions={decisions} products={productsRes.data ?? []} projects={projectsRes.data ?? []} currentUserId={user.id} canCreate={!READ_ONLY_ROLES.includes(profile?.role as never)} />
      </Suspense>
    </div>
  )
}
