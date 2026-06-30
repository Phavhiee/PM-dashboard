// src/components/layout/app-shell.tsx
// Client component that owns the sidebar + top-nav and the sign-out handler.
// Receives profile data as a prop from the Server Component layout.
'use client'

import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { DesktopSidebar } from './sidebar'
import { TopNav } from './top-nav'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/types/database'

interface AppShellProps {
  profile: Profile | null
  unreadCount: number
  children: React.ReactNode
}

export function AppShell({ profile, unreadCount, children }: AppShellProps) {
  const router = useRouter()

  const handleSignOut = async () => {
    const supabase = createClient()
    const { error } = await supabase.auth.signOut()
    if (error) {
      toast.error('Failed to sign out. Please try again.')
      return
    }
    toast.success('Signed out successfully')
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <DesktopSidebar
        role={profile?.role}
        unreadCount={unreadCount}
        onSignOut={handleSignOut}
      />

      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <TopNav
          profile={profile}
          unreadCount={unreadCount}
          onSignOut={handleSignOut}
        />

        <main className="flex-1 overflow-y-auto scrollbar-thin">
          {children}
        </main>
      </div>
    </div>
  )
}
