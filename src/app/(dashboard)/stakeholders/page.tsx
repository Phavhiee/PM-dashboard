// src/app/(dashboard)/stakeholders/page.tsx
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { StakeholdersClient } from '@/components/stakeholders/stakeholders-client'
import { ADMIN_ROLES } from '@/lib/constants'

export const metadata: Metadata = { title: 'Stakeholder Portal' }
export const revalidate = 30

export default async function StakeholdersPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, portalsRes, productsRes, projectsRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single() as any,
    supabase.from('stakeholder_portal_links').select('*').order('created_at', { ascending: false }) as any,
    supabase.from('products').select('id, name').order('name') as any,
    supabase.from('projects').select('id, name').order('name') as any,
  ])

  const profile = profileRes.data as { role: string } | null
  const canCreate = ADMIN_ROLES.includes(profile?.role as never) || profile?.role === 'project_manager'
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight">Stakeholder Portal</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Generate token-gated read-only links — no account needed for recipients
        </p>
      </div>
      <StakeholdersClient
        portals={portalsRes.data ?? []}
        products={productsRes.data ?? []}
        projects={projectsRes.data ?? []}
        appUrl={appUrl}
        canCreate={canCreate}
      />
    </div>
  )
}
