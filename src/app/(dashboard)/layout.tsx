// src/app/(dashboard)/layout.tsx
// Authenticated layout — wraps all dashboard routes.
//
// Security decisions for this layout:
//   - Session is validated server-side via supabase.auth.getUser() before rendering.
//     The middleware provides a first line of defense; this is the authoritative gate.
//   - Profile/role data is fetched server-side and passed as props to client components.
//   - Sign-out happens client-side via supabase.auth.signOut(), which clears the JWT cookie.
//   - The Anthropic API key is never passed to the layout or any client component.

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AppShell } from '@/components/layout/app-shell'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const [profileResult, notifResult] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false),
  ])

  return (
    <AppShell
      profile={profileResult.data}
      unreadCount={notifResult.count ?? 0}
    >
      {children}
    </AppShell>
  )
}
