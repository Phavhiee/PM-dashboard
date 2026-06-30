// src/app/(dashboard)/copilot/page.tsx
// PM Copilot — AI-powered assistant + Weekly Executive Update Generator.
// Two tabs: Chat (all Copilot modes) and Weekly Update.
//
// Security:
//   - No Anthropic API key is passed to this page or its client components.
//   - All AI calls go through /api/ai/copilot and /api/ai/weekly-update route handlers.
//   - Supabase session is validated in the API routes, not here.
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CopilotChat } from '@/components/copilot/copilot-chat'
import { WeeklyUpdatePanel } from '@/components/copilot/weekly-update-panel'

export const metadata: Metadata = { title: 'PM Copilot' }

export default async function CopilotPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const params = await searchParams
  const defaultMode = params.mode ?? 'copilot'
  const defaultTab = defaultMode === 'weekly_update' ? 'weekly' : 'chat'

  const [productsRes, projectsRes, savedUpdatesRes] = await Promise.all([
    supabase.from('products').select('id, name').order('name') as any,
    supabase.from('projects').select('id, name').order('name') as any,
    supabase
      .from('weekly_executive_updates')
      .select('id, title, status, week_start_date, week_end_date, generated_content, edited_content, created_at')
      .order('week_start_date', { ascending: false })
      .limit(10) as any,
  ])

  return (
    <div className="p-6 animate-fade-in">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            PM Copilot
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            AI assistant powered by Claude claude-sonnet-4-6 · Live portfolio context injected automatically
          </p>
        </div>
      </div>

      <Tabs defaultValue={defaultTab} className="h-full">
        <TabsList className="mb-4">
          <TabsTrigger value="chat">💬 Chat</TabsTrigger>
          <TabsTrigger value="weekly">📅 Weekly Update</TabsTrigger>
        </TabsList>

        <TabsContent value="chat" className="mt-0">
          <CopilotChat
            products={(productsRes.data ?? []) as { id: string; name: string }[]}
            projects={(projectsRes.data ?? []) as { id: string; name: string }[]}
            defaultMode={defaultMode === 'weekly_update' ? 'copilot' : defaultMode}
          />
        </TabsContent>

        <TabsContent value="weekly" className="mt-0">
          <WeeklyUpdatePanel
            savedUpdates={(savedUpdatesRes.data ?? []) as any[]}
            currentUserId={user.id}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
