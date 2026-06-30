// src/app/(dashboard)/products/page.tsx
// Product portfolio list — Server Component.
// Fetches all products with aggregated stats, then passes to the client shell.
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ProductsClient } from '@/components/products/products-client'
import { Skeleton } from '@/components/ui/skeleton'
import { READ_ONLY_ROLES } from '@/lib/constants'

export const metadata: Metadata = { title: 'Product Portfolio' }
export const revalidate = 30

export default async function ProductsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [profileRes, productsRes, categoriesRes, projectCountsRes, taskCountsRes, ticketCountsRes] =
    await Promise.all([
      supabase.from('profiles').select('role').eq('id', user.id).single() as any,
      supabase
        .from('products')
        .select('id, name, description, status, health_status, tech_stack, target_date, category_id, owner_id, profiles:owner_id(full_name, avatar_url), product_categories:category_id(name)')
        .order('name') as any,
      supabase.from('product_categories').select('id, name').order('name') as any,
      supabase.from('projects').select('product_id') as any,
      supabase.from('tasks').select('product_id, status').in('status', ['todo','in_progress','in_review']) as any,
      supabase.from('tickets').select('product_id, status').in('status', ['open','in_progress','pending']) as any,
    ])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const profile = profileRes.data as { role: string } | null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawProducts = (productsRes.data ?? []) as any[]
  const categories = (categoriesRes.data ?? []) as { id: string; name: string }[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const projectCounts = (projectCountsRes.data ?? []) as any[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const taskCounts = (taskCountsRes.data ?? []) as any[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ticketCounts = (ticketCountsRes.data ?? []) as any[]

  // Aggregate stats per product
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const products = rawProducts.map((p: any) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    status: p.status,
    health_status: p.health_status,
    tech_stack: p.tech_stack ?? [],
    target_date: p.target_date,
    category_id: p.category_id,
    category_name: Array.isArray(p.product_categories)
      ? (p.product_categories[0]?.name ?? null)
      : (p.product_categories?.name ?? null),
    owner_name: Array.isArray(p.profiles)
      ? (p.profiles[0]?.full_name ?? null)
      : (p.profiles?.full_name ?? null),
    owner_avatar: Array.isArray(p.profiles)
      ? (p.profiles[0]?.avatar_url ?? null)
      : (p.profiles?.avatar_url ?? null),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    project_count: projectCounts.filter((pr: any) => pr.product_id === p.id).length,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    open_tasks: taskCounts.filter((t: any) => t.product_id === p.id).length,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    open_tickets: ticketCounts.filter((t: any) => t.product_id === p.id).length,
  }))

  const canCreate = !READ_ONLY_ROLES.includes(profile?.role as never)

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight">Product Portfolio</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          {products.length} product{products.length !== 1 ? 's' : ''} across all categories
        </p>
      </div>

      <Suspense fallback={<ProductsLoadingSkeleton />}>
        <ProductsClient
          products={products}
          categories={categories}
          canCreate={canCreate}
        />
      </Suspense>
    </div>
  )
}

function ProductsLoadingSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-48 rounded-xl" />
      ))}
    </div>
  )
}
