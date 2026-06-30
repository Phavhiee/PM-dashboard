// src/app/(dashboard)/notifications/page.tsx
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { NotificationsClient } from '@/components/notifications/notifications-client'

export const metadata: Metadata = { title: 'Notifications' }
export const revalidate = 10

export default async function NotificationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(100)

  return (
    <div className="p-6 animate-fade-in max-w-2xl">
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight">Notifications</h2>
        <p className="text-muted-foreground mt-1 text-sm">Stay on top of tasks, risks, and deadlines</p>
      </div>
      <NotificationsClient notifications={data ?? []} />
    </div>
  )
}
