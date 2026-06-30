// src/app/(dashboard)/meetings/page.tsx
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MeetingsClient } from '@/components/meetings/meetings-client'
import { Skeleton } from '@/components/ui/skeleton'
import { READ_ONLY_ROLES } from '@/lib/constants'

export const metadata: Metadata = { title: 'Meeting Center' }
export const revalidate = 30

export default async function MeetingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, meetingsRes, productsRes, projectsRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single() as any,
    supabase.from('meetings').select('id, title, scheduled_at, duration_minutes, location, meeting_url, status, product_id, project_id, products:product_id(name)').order('scheduled_at', { ascending: false }) as any,
    supabase.from('products').select('id, name').order('name') as any,
    supabase.from('projects').select('id, name').order('name') as any,
  ])

  const profile = profileRes.data as { role: string } | null
  const meetings = ((meetingsRes.data ?? []) as any[]).map((m:any) => ({
    ...m, product_name: Array.isArray(m.products) ? (m.products[0]?.name ?? null) : (m.products?.name ?? null),
  }))

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6"><h2 className="text-2xl font-bold tracking-tight">Meeting Center</h2><p className="text-muted-foreground mt-1 text-sm">{meetings.length} meetings · Notes, decisions & action items</p></div>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <MeetingsClient meetings={meetings} products={productsRes.data ?? []} projects={projectsRes.data ?? []} currentUserId={user.id} canCreate={!READ_ONLY_ROLES.includes(profile?.role as never)} />
      </Suspense>
    </div>
  )
}
