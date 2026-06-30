// src/components/layout/top-nav-wrapper.tsx
// Client wrapper that provides the sign-out handler and passes it to both
// the TopNav and DesktopSidebar. Keeps the dashboard layout a Server Component.
'use client'

import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { TopNav } from './top-nav'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/types/database'

interface TopNavWrapperProps {
  profile: Profile | null
  unreadCount: number
}

export function TopNavWrapper({ profile, unreadCount }: TopNavWrapperProps) {
  const router = useRouter()

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    toast.success('Signed out successfully')
    router.push('/login')
    router.refresh()
  }

  return (
    <TopNav
      profile={profile}
      unreadCount={unreadCount}
      onSignOut={handleSignOut}
    />
  )
}
