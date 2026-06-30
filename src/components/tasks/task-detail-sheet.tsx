// src/components/tasks/task-detail-sheet.tsx
// Slide-over panel showing full task detail: metadata, subtasks, comments, time logs.
// Fetches all detailed data client-side when the sheet opens.
'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Clock, Plus, Trash2, Check, Pencil, Timer, MessageSquare,
  Calendar, Tag, Layers, User, FolderKanban,
} from 'lucide-react'
import { toast } from 'sonner'
import { formatRelativeTime, cn, getPriorityBadge, getStatusBadgeColor, formatDate } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { getInitials } from '@/lib/utils'

const TYPE_LABELS: Record<string, string> = { task: '📋 Task', story: '📖 Story', bug: '🐛 Bug', epic: '⚡ Epic' }
const STATUS_LABELS: Record<string, string> = {
  todo: 'To Do', in_progress: 'In Progress', in_review: 'In Review', done: 'Done', cancelled: 'Cancelled',
}
const PRIORITY_LABELS: Record<string, string> = { low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical' }

interface Comment { id: string; content: string; created_at: string; user: { full_name: string | null; avatar_url: string | null } | null }
interface Subtask { id: string; title: string; is_completed: boolean; assignee_name: string | null }
interface TimeLog { id: string; hours_logged: number; description: string | null; logged_date: string; user: { full_name: string | null } | null }
interface TaskDetail {
  id: string; title: string; description: string | null; type: string; status: string
  priority: string; story_points: number | null; due_date: string | null
  labels: string[]; sprint: string | null; estimated_hours: number | null
  project_name: string | null; product_name: string | null
  assignee: { full_name: string | null; avatar_url: string | null } | null
  reporter: { full_name: string | null; avatar_url: string | null } | null
  created_at: string; updated_at: string
}

interface Props {
  taskId: string | null
  open: boolean
  onOpenChange: (v: boolean) => void
  currentUserId: string
  onEdit: (taskId: string) => void
}

export function TaskDetailSheet({ taskId, open, onOpenChange, currentUserId, onEdit }: Props) {
  const router = useRouter()
  const supabase = createClient()

  const [task, setTask]           = useState<TaskDetail | null>(null)
  const [comments, setComments]   = useState<Comment[]>([])
  const [subtasks, setSubtasks]   = useState<Subtask[]>([])
  const [timeLogs, setTimeLogs]   = useState<TimeLog[]>([])
  const [loading, setLoading]     = useState(false)

  const [newComment, setNewComment]       = useState('')
  const [submittingComment, setSubmit]    = useState(false)
  const [newSubtask, setNewSubtask]       = useState('')
  const [addingSubtask, setAddingSubtask] = useState(false)
  const [logHours, setLogHours]           = useState('')
  const [logDesc, setLogDesc]             = useState('')
  const [loggingTime, setLoggingTime]     = useState(false)
  const [activeSection, setActiveSection] = useState<'comments' | 'time'>('comments')

  const fetchTask = useCallback(async () => {
    if (!taskId) return
    setLoading(true)
    const [taskRes, commentsRes, subtasksRes, timeRes] = await Promise.all([
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (supabase.from as any)('tasks')
        .select('*, assignee:assignee_id(full_name, avatar_url), reporter:reporter_id(full_name, avatar_url), projects:project_id(name), products:product_id(name)')
        .eq('id', taskId).single(),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (supabase.from as any)('task_comments')
        .select('id, content, created_at, user:user_id(full_name, avatar_url)')
        .eq('task_id', taskId).order('created_at'),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (supabase.from as any)('tasks')
        .select('id, title, status, assignee_id, profiles:assignee_id(full_name)')
        .eq('parent_id', taskId).order('created_at'),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (supabase.from as any)('task_time_logs')
        .select('id, hours_logged, description, logged_date, user:user_id(full_name)')
        .eq('task_id', taskId).order('logged_date', { ascending: false }),
    ])

    if (taskRes.data) {
      const t = taskRes.data as any
      setTask({
        id: t.id, title: t.title, description: t.description, type: t.type,
        status: t.status, priority: t.priority, story_points: t.story_points,
        due_date: t.due_date, labels: t.labels ?? [], sprint: t.sprint,
        estimated_hours: t.estimated_hours,
        project_name: Array.isArray(t.projects) ? (t.projects[0]?.name ?? null) : (t.projects?.name ?? null),
        product_name: Array.isArray(t.products) ? (t.products[0]?.name ?? null) : (t.products?.name ?? null),
        assignee: Array.isArray(t.assignee) ? (t.assignee[0] ?? null) : (t.assignee ?? null),
        reporter: Array.isArray(t.reporter) ? (t.reporter[0] ?? null) : (t.reporter ?? null),
        created_at: t.created_at, updated_at: t.updated_at,
      })
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setComments((commentsRes.data ?? []).map((c: any) => ({
      ...c,
      user: Array.isArray(c.user) ? (c.user[0] ?? null) : (c.user ?? null),
    })))
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setSubtasks((subtasksRes.data ?? []).map((s: any) => ({
      id: s.id, title: s.title, is_completed: s.status === 'done',
      assignee_name: Array.isArray(s.profiles) ? (s.profiles[0]?.full_name ?? null) : (s.profiles?.full_name ?? null),
    })))
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setTimeLogs((timeRes.data ?? []).map((l: any) => ({
      ...l,
      user: Array.isArray(l.user) ? (l.user[0] ?? null) : (l.user ?? null),
    })))
    setLoading(false)
  }, [taskId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (open && taskId) fetchTask() }, [open, taskId, fetchTask])

  const addComment = async () => {
    if (!newComment.trim() || !taskId) return
    setSubmit(true)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase.from as any)('task_comments')
      .insert({ task_id: taskId, user_id: currentUserId, content: newComment.trim() })
    if (error) { toast.error(error.message) } else {
      setNewComment(''); await fetchTask()
    }
    setSubmit(false)
  }

  const toggleSubtask = async (subtask: Subtask) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase.from as any)('tasks')
      .update({ status: subtask.is_completed ? 'todo' : 'done' })
      .eq('id', subtask.id)
    setSubtasks(prev => prev.map(s => s.id === subtask.id ? { ...s, is_completed: !s.is_completed } : s))
  }

  const addSubtask = async () => {
    if (!newSubtask.trim() || !taskId) return
    setAddingSubtask(true)
    const { data: { user } } = await supabase.auth.getUser()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase.from as any)('tasks').insert({
      title: newSubtask.trim(), parent_id: taskId,
      status: 'todo', priority: 'medium', type: 'task',
      reporter_id: user?.id,
    })
    if (error) { toast.error(error.message) } else {
      setNewSubtask(''); await fetchTask()
    }
    setAddingSubtask(false)
  }

  const logTime = async () => {
    if (!logHours || parseFloat(logHours) <= 0 || !taskId) return
    setLoggingTime(true)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase.from as any)('task_time_logs').insert({
      task_id: taskId, user_id: currentUserId,
      hours_logged: parseFloat(logHours),
      description: logDesc.trim() || null,
      logged_date: new Date().toISOString().split('T')[0],
    })
    if (error) { toast.error(error.message) } else {
      setLogHours(''); setLogDesc(''); toast.success('Time logged'); await fetchTask()
    }
    setLoggingTime(false)
  }

  const totalLogged = timeLogs.reduce((sum, l) => sum + l.hours_logged, 0)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl p-0 flex flex-col overflow-hidden">
        {loading || !task ? (
          <div className="p-6 space-y-4">
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : (
          <>
            {/* Header */}
            <SheetHeader className="px-6 pt-6 pb-4 border-b shrink-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-sm">{TYPE_ICONS_FULL[task.type]}</span>
                    <Badge variant="outline" className={cn('text-[10px] border-transparent', getStatusBadgeColor(task.status))}>
                      {STATUS_LABELS[task.status]}
                    </Badge>
                    <Badge variant="outline" className={cn('text-[10px] border-transparent', getPriorityBadge(task.priority))}>
                      {PRIORITY_LABELS[task.priority]}
                    </Badge>
                  </div>
                  <SheetTitle className="text-base font-semibold leading-snug pr-8">
                    {task.title}
                  </SheetTitle>
                </div>
                <Button size="sm" variant="outline" className="shrink-0" onClick={() => onEdit(task.id)}>
                  <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit
                </Button>
              </div>
            </SheetHeader>

            <ScrollArea className="flex-1 overflow-y-auto">
              <div className="px-6 py-4 space-y-5">

                {/* Description */}
                {task.description && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Description</p>
                    <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{task.description}</p>
                  </div>
                )}

                {/* Metadata grid */}
                <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <MetaRow icon={User} label="Assignee">
                    {task.assignee ? (
                      <div className="flex items-center gap-1.5">
                        <Avatar className="h-4 w-4">
                          <AvatarImage src={task.assignee.avatar_url ?? undefined} />
                          <AvatarFallback className="text-[8px] bg-blue-600 text-white">
                            {getInitials(task.assignee.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <span>{task.assignee.full_name ?? 'Unknown'}</span>
                      </div>
                    ) : <span className="text-muted-foreground">Unassigned</span>}
                  </MetaRow>

                  <MetaRow icon={User} label="Reporter">
                    <span>{task.reporter?.full_name ?? '—'}</span>
                  </MetaRow>

                  {task.project_name && (
                    <MetaRow icon={FolderKanban} label="Project">
                      <span>{task.project_name}</span>
                    </MetaRow>
                  )}

                  {task.product_name && (
                    <MetaRow icon={Layers} label="Product">
                      <span>{task.product_name}</span>
                    </MetaRow>
                  )}

                  {task.due_date && (
                    <MetaRow icon={Calendar} label="Due Date">
                      <span className={cn(
                        new Date(task.due_date) < new Date() && task.status !== 'done'
                          ? 'text-red-500 font-medium' : ''
                      )}>
                        {formatDate(task.due_date)}
                      </span>
                    </MetaRow>
                  )}

                  {task.sprint && (
                    <MetaRow icon={Layers} label="Sprint">
                      <span>{task.sprint}</span>
                    </MetaRow>
                  )}

                  {task.story_points != null && (
                    <MetaRow icon={Layers} label="Story Points">
                      <span>{task.story_points} pts</span>
                    </MetaRow>
                  )}

                  <MetaRow icon={Timer} label="Time">
                    <span>
                      {totalLogged}h logged
                      {task.estimated_hours ? ` / ${task.estimated_hours}h est` : ''}
                    </span>
                  </MetaRow>
                </div>

                {/* Labels */}
                {task.labels.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5 flex items-center gap-1">
                      <Tag className="h-3 w-3" /> Labels
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {task.labels.map(l => (
                        <span key={l} className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">{l}</span>
                      ))}
                    </div>
                  </div>
                )}

                <Separator />

                {/* Subtasks */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                    Subtasks ({subtasks.filter(s => s.is_completed).length}/{subtasks.length})
                  </p>
                  <div className="space-y-1.5">
                    {subtasks.map(s => (
                      <div key={s.id} className="flex items-center gap-2 group">
                        <button
                          onClick={() => toggleSubtask(s)}
                          className={cn(
                            'h-4 w-4 rounded border shrink-0 flex items-center justify-center transition-colors',
                            s.is_completed
                              ? 'bg-green-500 border-green-500 text-white'
                              : 'border-muted-foreground/40 hover:border-primary'
                          )}
                        >
                          {s.is_completed && <Check className="h-2.5 w-2.5" />}
                        </button>
                        <span className={cn('text-sm flex-1', s.is_completed && 'line-through text-muted-foreground')}>
                          {s.title}
                        </span>
                      </div>
                    ))}
                    {/* Add subtask input */}
                    <div className="flex items-center gap-2 mt-2">
                      <div className="h-4 w-4 shrink-0 rounded border border-dashed border-muted-foreground/30" />
                      <Input
                        value={newSubtask}
                        onChange={e => setNewSubtask(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && !e.shiftKey && addSubtask()}
                        placeholder="Add subtask…"
                        className="h-7 text-sm border-0 shadow-none focus-visible:ring-0 px-0"
                      />
                      {newSubtask.trim() && (
                        <Button size="sm" variant="ghost" className="h-6 px-2" onClick={addSubtask} disabled={addingSubtask}>
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Tab switcher: Comments / Time */}
                <div>
                  <div className="flex gap-1 mb-3">
                    {(['comments', 'time'] as const).map(s => (
                      <button
                        key={s}
                        onClick={() => setActiveSection(s)}
                        className={cn(
                          'px-3 py-1 text-xs font-medium rounded-md transition-colors',
                          activeSection === s
                            ? 'bg-primary text-primary-foreground'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                        )}
                      >
                        {s === 'comments'
                          ? <><MessageSquare className="inline h-3 w-3 mr-1" />Comments ({comments.length})</>
                          : <><Timer className="inline h-3 w-3 mr-1" />Time ({totalLogged}h)</>
                        }
                      </button>
                    ))}
                  </div>

                  {/* Comments section */}
                  {activeSection === 'comments' && (
                    <div className="space-y-4">
                      <div className="space-y-3">
                        {comments.length === 0 && (
                          <p className="text-xs text-muted-foreground text-center py-3">No comments yet.</p>
                        )}
                        {comments.map(c => (
                          <div key={c.id} className="flex items-start gap-2.5">
                            <Avatar className="h-6 w-6 shrink-0 mt-0.5">
                              <AvatarImage src={c.user?.avatar_url ?? undefined} />
                              <AvatarFallback className="text-[8px] bg-slate-500 text-white">
                                {getInitials(c.user?.full_name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-baseline gap-1.5 mb-0.5">
                                <span className="text-xs font-semibold">{c.user?.full_name ?? 'Unknown'}</span>
                                <span className="text-[10px] text-muted-foreground">{formatRelativeTime(c.created_at)}</span>
                              </div>
                              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{c.content}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                      {/* Add comment */}
                      <div className="space-y-2">
                        <Textarea
                          value={newComment}
                          onChange={e => setNewComment(e.target.value)}
                          placeholder="Add a comment…"
                          rows={3}
                          className="text-sm resize-none"
                        />
                        <Button
                          size="sm"
                          onClick={addComment}
                          disabled={!newComment.trim() || submittingComment}
                        >
                          {submittingComment && <Loader className="mr-2 h-3.5 w-3.5 animate-spin" />}
                          Comment
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Time log section */}
                  {activeSection === 'time' && (
                    <div className="space-y-4">
                      {timeLogs.length === 0 && (
                        <p className="text-xs text-muted-foreground text-center py-3">No time logged yet.</p>
                      )}
                      <div className="space-y-2">
                        {timeLogs.map(l => (
                          <div key={l.id} className="flex items-start gap-3 text-sm">
                            <Clock className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                            <div className="flex-1">
                              <div className="flex items-baseline gap-2">
                                <span className="font-semibold">{l.hours_logged}h</span>
                                <span className="text-xs text-muted-foreground">
                                  {l.user?.full_name ?? 'Unknown'} · {formatDate(l.logged_date)}
                                </span>
                              </div>
                              {l.description && <p className="text-xs text-muted-foreground mt-0.5">{l.description}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                      {/* Log time form */}
                      <div className="rounded-lg border p-3 space-y-2">
                        <p className="text-xs font-semibold">Log time</p>
                        <div className="flex gap-2">
                          <Input
                            type="number" min="0.25" step="0.25"
                            value={logHours}
                            onChange={e => setLogHours(e.target.value)}
                            placeholder="Hours (e.g. 1.5)"
                            className="h-8 text-sm"
                          />
                          <Button size="sm" onClick={logTime} disabled={!logHours || loggingTime}>
                            Log
                          </Button>
                        </div>
                        <Input
                          value={logDesc}
                          onChange={e => setLogDesc(e.target.value)}
                          placeholder="Description (optional)"
                          className="h-8 text-sm"
                        />
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </ScrollArea>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const TYPE_ICONS_FULL: Record<string, string> = { task: '📋', story: '📖', bug: '🐛', epic: '⚡' }

function Loader({ className }: { className?: string }) {
  return (
    <svg className={cn('animate-spin', className)} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )
}

function MetaRow({
  icon: Icon, label, children,
}: { icon: React.ElementType; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
      <div className="min-w-0">
        <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p>
        <div className="text-xs font-medium mt-0.5">{children}</div>
      </div>
    </div>
  )
}
