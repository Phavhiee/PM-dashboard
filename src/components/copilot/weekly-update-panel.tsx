// src/components/copilot/weekly-update-panel.tsx
// Generates, previews, edits, saves, exports, and sends weekly executive updates.
'use client'

import { useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Sparkles, Loader2, Download, Printer, Send, Save, Edit2, Eye,
  CheckCircle2, Calendar,
} from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

interface SavedUpdate {
  id: string; title: string; status: string; week_start_date: string
  week_end_date: string; generated_content: string | null; edited_content: string | null; created_at: string
}

interface Props {
  savedUpdates: SavedUpdate[]
  currentUserId: string
}

// Get Monday and Sunday of the current week
function getCurrentWeekRange(): { start: string; end: string } {
  const now = new Date()
  const day = now.getDay()
  const monday = new Date(now)
  monday.setDate(now.getDate() - (day === 0 ? 6 : day - 1))
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  const fmt = (d: Date) => d.toISOString().split('T')[0]
  return { start: fmt(monday), end: fmt(sunday) }
}

export function WeeklyUpdatePanel({ savedUpdates, currentUserId }: Props) {
  const router = useRouter()
  const week = getCurrentWeekRange()

  const [weekStart, setWeekStart] = useState(week.start)
  const [weekEnd, setWeekEnd]     = useState(week.end)
  const [generating, setGenerating] = useState(false)
  const [generated, setGenerated]   = useState('')
  const [edited, setEdited]         = useState('')
  const [updateId, setUpdateId]     = useState<string | null>(null)
  const [editMode, setEditMode]     = useState(false)
  const [saving, setSaving]         = useState(false)
  const [sending, setSending]       = useState(false)
  const [selectedSaved, setSelectedSaved] = useState<SavedUpdate | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const generate = useCallback(async () => {
    if (generating) return
    setGenerating(true); setGenerated(''); setEdited(''); setUpdateId(null); setEditMode(false)

    abortRef.current = new AbortController()
    try {
      const res = await fetch('/api/ai/weekly-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weekStartDate: weekStart, weekEndDate: weekEnd }),
        signal: abortRef.current.signal,
      })

      if (!res.ok) {
        const err = await res.json()
        toast.error(err.error ?? 'Generation failed')
        setGenerating(false); return
      }

      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let buffer = ''; let content = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n'); buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6).trim()
          try {
            const parsed = JSON.parse(data)
            if (parsed.updateId && !updateId) setUpdateId(parsed.updateId)
            if (parsed.text) { content += parsed.text; setGenerated(content) }
            if (parsed.done) { setEdited(content); router.refresh() }
            if (parsed.error) toast.error(parsed.error)
          } catch { /* ignore */ }
        }
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') toast.error('Generation failed')
    } finally {
      setGenerating(false)
    }
  }, [weekStart, weekEnd, updateId, router])

  const saveEdits = async () => {
    if (!updateId) return
    setSaving(true)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (createClient().from as any)('weekly_executive_updates')
      .update({ edited_content: edited, status: 'reviewed', reviewed_at: new Date().toISOString(), reviewed_by: currentUserId })
      .eq('id', updateId)
    if (error) toast.error(error.message)
    else { toast.success('Update saved as reviewed'); router.refresh() }
    setSaving(false)
  }

  const sendToStakeholders = async () => {
    if (!updateId) return
    setSending(true)
    try {
      const supabase = createClient()
      // Get all stakeholder and executive role users
      const { data: recipients } = await supabase
        .from('profiles')
        .select('id')
        .in('role', ['stakeholder', 'executive']) as any

      if ((recipients ?? []).length === 0) {
        toast.info('No stakeholder or executive users to notify')
        setSending(false); return
      }

      // Create a portal link for this update
      const { data: { user } } = await supabase.auth.getUser()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: portalLink } = await (supabase.from as any)('stakeholder_portal_links').insert({
        title: `Weekly Update ${weekStart}`,
        created_by: user?.id,
        product_ids: [], project_ids: [],
        is_active: true,
      }).select('token').single()

      // Send notification to each recipient
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase.from as any)('notifications').insert(
        (recipients ?? []).map((r: any) => ({
          user_id: r.id,
          type: 'weekly_update',
          title: `Weekly Executive Update — ${new Date(weekStart).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`,
          message: 'A new weekly executive update has been published.',
          link: portalLink?.token ? `/portal/${portalLink.token}` : '/dashboard',
          related_id: updateId,
          related_type: 'weekly_update',
        }))
      )

      // Mark as sent
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase.from as any)('weekly_executive_updates').update({
        status: 'sent', sent_at: new Date().toISOString(),
      }).eq('id', updateId)

      toast.success(`Sent to ${(recipients ?? []).length} stakeholder${(recipients ?? []).length > 1 ? 's' : ''}`)
      router.refresh()
    } catch {
      toast.error('Failed to send')
    }
    setSending(false)
  }

  const printPdf = () => window.print()

  const displayContent = editMode ? edited : (generated || selectedSaved?.edited_content || selectedSaved?.generated_content || '')

  return (
    <div className="space-y-6">
      {/* Week selector + generate */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Generate Weekly Update
          </CardTitle>
          <CardDescription className="text-xs">
            Pulls live data snapshot, generates an AI report, saves to history.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3 items-end">
            <div className="space-y-1.5">
              <Label className="text-xs">Week Start (Monday)</Label>
              <Input type="date" value={weekStart} onChange={e => setWeekStart(e.target.value)} className="h-9 w-40" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Week End (Sunday)</Label>
              <Input type="date" value={weekEnd} onChange={e => setWeekEnd(e.target.value)} className="h-9 w-40" />
            </div>
            <Button
              onClick={generate}
              disabled={generating}
              className="h-9 bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-90"
            >
              {generating ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Generating…</>
              ) : (
                <><Sparkles className="mr-2 h-4 w-4" />Generate with AI</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Live generation + edit panel */}
      {(generated || selectedSaved) && (
        <Card className="print:shadow-none print:border-none">
          <CardHeader className="pb-2 print:hidden">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="text-sm">
                Weekly Update Preview
                {updateId && (
                  <Badge variant="outline" className="ml-2 text-[10px] bg-green-50 text-green-700 border-green-200 dark:bg-green-950/30 dark:text-green-400">
                    <CheckCircle2 className="h-3 w-3 mr-1" />Saved
                  </Badge>
                )}
              </CardTitle>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setEditMode(v => !v)}>
                  {editMode ? <><Eye className="h-3 w-3 mr-1" />Preview</> : <><Edit2 className="h-3 w-3 mr-1" />Edit</>}
                </Button>
                {editMode && updateId && (
                  <Button size="sm" variant="outline" className="h-7 text-xs" onClick={saveEdits} disabled={saving}>
                    {saving ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Save className="h-3 w-3 mr-1" />}
                    Save
                  </Button>
                )}
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={printPdf}>
                  <Printer className="h-3 w-3 mr-1" />PDF
                </Button>
                {updateId && (
                  <Button size="sm" className="h-7 text-xs bg-blue-600 hover:bg-blue-500" onClick={sendToStakeholders} disabled={sending}>
                    {sending ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Send className="h-3 w-3 mr-1" />}
                    Send
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {editMode ? (
              <Textarea
                value={edited}
                onChange={e => setEdited(e.target.value)}
                rows={30}
                className="font-mono text-sm resize-y"
              />
            ) : (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed bg-transparent border-none p-0 m-0">
                  {displayContent}
                  {generating && <span className="inline-block h-4 w-0.5 bg-current animate-pulse ml-0.5" />}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* History */}
      {savedUpdates.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold mb-3">Previous Updates</h3>
          <div className="space-y-2">
            {savedUpdates.map(u => (
              <div
                key={u.id}
                onClick={() => { setSelectedSaved(u); setGenerated(''); setUpdateId(u.id); setEdited(u.edited_content ?? u.generated_content ?? '') }}
                className={cn(
                  'flex items-center justify-between rounded-lg border bg-card px-4 py-3 cursor-pointer hover:border-primary/50 transition-colors',
                  selectedSaved?.id === u.id && 'border-primary'
                )}
              >
                <div>
                  <p className="text-sm font-medium">{u.title}</p>
                  <p className="text-xs text-muted-foreground">{new Date(u.week_start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {new Date(u.week_end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                </div>
                <Badge variant="outline" className={cn('text-[10px] border-transparent', u.status === 'sent' ? 'bg-green-100 text-green-700' : u.status === 'reviewed' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600')}>
                  {u.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
