// src/app/(dashboard)/docs/page.tsx
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { DocsClient } from '@/components/docs/docs-client'
import { Skeleton } from '@/components/ui/skeleton'
import { READ_ONLY_ROLES } from '@/lib/constants'

export const metadata: Metadata = { title: 'Documentation Hub' }
export const revalidate = 30

export default async function DocsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, docsRes, productsRes, projectsRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single() as any,
    supabase.from('documents').select('id, title, type, status, tags, current_version, updated_at, product_id, project_id, products:product_id(name), projects:project_id(name)').order('updated_at', { ascending: false }) as any,
    supabase.from('products').select('id, name').order('name') as any,
    supabase.from('projects').select('id, name').order('name') as any,
  ])

  const profile = profileRes.data as { role: string } | null
  const docs = ((docsRes.data ?? []) as any[]).map((d: any) => ({
    ...d,
    product_name: Array.isArray(d.products) ? (d.products[0]?.name ?? null) : (d.products?.name ?? null),
    project_name: Array.isArray(d.projects) ? (d.projects[0]?.name ?? null) : (d.projects?.name ?? null),
  }))

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6"><h2 className="text-2xl font-bold tracking-tight">Documentation Hub</h2><p className="text-muted-foreground mt-1 text-sm">{docs.length} documents · PRDs, BRDs, SOPs & more</p></div>
      <Suspense fallback={<div className="grid grid-cols-3 gap-3">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-40" />)}</div>}>
        <DocsClient docs={docs} products={productsRes.data ?? []} projects={projectsRes.data ?? []} currentUserId={user.id} canCreate={!READ_ONLY_ROLES.includes(profile?.role as never)} />
      </Suspense>
    </div>
  )
}
