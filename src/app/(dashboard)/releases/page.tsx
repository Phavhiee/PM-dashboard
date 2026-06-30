// src/app/(dashboard)/releases/page.tsx
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ReleasesClient } from '@/components/releases/releases-client'
import { Skeleton } from '@/components/ui/skeleton'
import { READ_ONLY_ROLES } from '@/lib/constants'

export const metadata: Metadata = { title: 'Release Management' }
export const revalidate = 30

export default async function ReleasesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, releasesRes, productsRes, projectsRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single() as any,
    supabase.from('releases').select('*, products:product_id(name)').order('planned_date', { ascending: false }) as any,
    supabase.from('products').select('id, name').order('name') as any,
    supabase.from('projects').select('id, name').order('name') as any,
  ])

  const profile = profileRes.data as { role: string } | null
  const releases = ((releasesRes.data ?? []) as any[]).map((r:any) => ({
    ...r, product_name: Array.isArray(r.products) ? (r.products[0]?.name ?? null) : (r.products?.name ?? null),
  }))

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6"><h2 className="text-2xl font-bold tracking-tight">Release Management</h2><p className="text-muted-foreground mt-1 text-sm">{releases.length} releases tracked</p></div>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <ReleasesClient releases={releases} products={productsRes.data ?? []} projects={projectsRes.data ?? []} currentUserId={user.id} canCreate={!READ_ONLY_ROLES.includes(profile?.role as never)} />
      </Suspense>
    </div>
  )
}
