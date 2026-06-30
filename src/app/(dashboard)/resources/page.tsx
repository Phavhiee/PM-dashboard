// src/app/(dashboard)/resources/page.tsx
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ResourcesClient } from '@/components/resources/resources-client'
import { READ_ONLY_ROLES } from '@/lib/constants'

export const metadata: Metadata = { title: 'Resource Management' }
export const revalidate = 30

export default async function ResourcesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, allocRes, profilesRes, projectsRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single() as any,
    supabase.from('resource_allocations').select('*, profiles:user_id(full_name), projects:project_id(name)').order('start_date', { ascending: false }) as any,
    supabase.from('profiles').select('id, full_name').eq('is_active', true).order('full_name') as any,
    supabase.from('projects').select('id, name').order('name') as any,
  ])

  const profile = profileRes.data as { role: string } | null
  const allocations = ((allocRes.data ?? []) as any[]).map((a:any) => ({
    ...a,
    user_name: Array.isArray(a.profiles) ? (a.profiles[0]?.full_name ?? null) : (a.profiles?.full_name ?? null),
    project_name: Array.isArray(a.projects) ? (a.projects[0]?.name ?? null) : (a.projects?.name ?? null),
  }))

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6"><h2 className="text-2xl font-bold tracking-tight">Resource Management</h2><p className="text-muted-foreground mt-1 text-sm">Capacity, workload & utilization across your team</p></div>
      <ResourcesClient allocations={allocations} profiles={profilesRes.data ?? []} projects={projectsRes.data ?? []} canCreate={!READ_ONLY_ROLES.includes(profile?.role as never)} />
    </div>
  )
}
