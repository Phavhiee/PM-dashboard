// src/components/tasks/tasks-client.tsx
'use client'

import { useState, useMemo, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Plus, Search, LayoutGrid, AlignJustify, User } from 'lucide-react'
import { cn, getStatusBadgeColor, getPriorityBadge, formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TaskKanban } from './task-kanban'
import { TaskFormDialog } from './task-form-dialog'
import { TaskDetailSheet } from './task-detail-sheet'
import type { TaskCardData } from './task-card'

interface Profile { id: string; full_name: string | null }
interface Project { id: string; name: string }
interface Product { id: string; name: string }

interface Props {
  tasks: TaskCardData[]
  profiles: Profile[]
  projects: Project[]
  products: Product[]
  currentUserId: string
  canCreate: boolean
}

const STATUS_LABELS: Record<string, string> = {
  todo: 'To Do', in_progress: 'In Progress', in_review: 'In Review', done: 'Done', cancelled: 'Cancelled',
}
const TYPE_ICONS: Record<string, string> = { task: '📋', story: '📖', bug: '🐛', epic: '⚡' }

export function TasksClient({ tasks, profiles, projects, products, currentUserId, canCreate }: Props) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [createOpen, setCreateOpen]       = useState(false)
  const [editTask, setEditTask]           = useState<TaskCardData | null>(null)
  const [selectedId, setSelectedId]       = useState<string | null>(null)
  const [detailOpen, setDetailOpen]       = useState(false)
  const [view, setView]                   = useState<'list' | 'kanban'>('kanban')
  const [search, setSearch]               = useState('')
  const [statusFilter, setStatusFilter]   = useState('all')
  const [priorityFilter, setPriority]     = useState('all')
  const [typeFilter, setTypeFilter]       = useState('all')
  const [assigneeFilter, setAssignee]     = useState('all')
  const [projectFilter, setProject]       = useState(searchParams.get('project') ?? 'all')
  const [myTasksOnly, setMyTasksOnly]     = useState(false)

  useEffect(() => {
    if (searchParams.get('new') === '1' && canCreate) setCreateOpen(true)
  }, [searchParams, canCreate])

  const filtered = useMemo(() => {
    return tasks.filter(t => {
      if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false
      if (typeFilter !== 'all' && t.type !== typeFilter) return false
      if (assigneeFilter !== 'all' && t.assignee_name !== assigneeFilter) return false
      if (projectFilter !== 'all' && t.project_name !== projectFilter) return false
      if (myTasksOnly) {
        const myProfile = profiles.find(p => p.id === currentUserId)
        if (t.assignee_name !== myProfile?.full_name) return false
      }
      return true
    })
  }, [tasks, search, statusFilter, priorityFilter, typeFilter, assigneeFilter, projectFilter, myTasksOnly, profiles, currentUserId])

  const openDetail = (id: string) => { setSelectedId(id); setDetailOpen(true) }
  const openEdit = (id: string) => {
    const t = tasks.find(t => t.id === id)
    if (t) { setEditTask(t); setDetailOpen(false) }
  }

  const projectNames = [...new Set(tasks.map(t => t.project_name).filter(Boolean))] as string[]

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative flex-1 min-w-[160px] max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search tasks…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-9" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-36"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(STATUS_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={priorityFilter} onValueChange={setPriority}>
            <SelectTrigger className="h-9 w-32"><SelectValue placeholder="Priority" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All priorities</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-9 w-32"><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="task">📋 Task</SelectItem>
              <SelectItem value="story">📖 Story</SelectItem>
              <SelectItem value="bug">🐛 Bug</SelectItem>
              <SelectItem value="epic">⚡ Epic</SelectItem>
            </SelectContent>
          </Select>
          {projectNames.length > 0 && (
            <Select value={projectFilter} onValueChange={setProject}>
              <SelectTrigger className="h-9 w-36"><SelectValue placeholder="Project" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All projects</SelectItem>
                {projectNames.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <Button
            variant={myTasksOnly ? 'default' : 'outline'}
            size="sm"
            className="h-9"
            onClick={() => setMyTasksOnly(v => !v)}
          >
            <User className="h-3.5 w-3.5 mr-1.5" />
            My Tasks
          </Button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex rounded-md border">
            <Button variant="ghost" size="icon" className={cn('h-9 w-9 rounded-r-none', view === 'kanban' && 'bg-muted')} onClick={() => setView('kanban')} aria-label="Kanban">
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className={cn('h-9 w-9 rounded-l-none border-l', view === 'list' && 'bg-muted')} onClick={() => setView('list')} aria-label="List">
              <AlignJustify className="h-4 w-4" />
            </Button>
          </div>
          {canCreate && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" /> New Task
            </Button>
          )}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        {filtered.length} of {tasks.length} task{tasks.length !== 1 ? 's' : ''}
      </p>

      {/* Kanban */}
      {view === 'kanban' && (
        filtered.length === 0
          ? <EmptyState canCreate={canCreate} onNew={() => setCreateOpen(true)} />
          : <TaskKanban tasks={filtered} onTaskClick={openDetail} />
      )}

      {/* List */}
      {view === 'list' && (
        filtered.length === 0
          ? <EmptyState canCreate={canCreate} onNew={() => setCreateOpen(true)} />
          : (
            <div className="rounded-lg border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Task</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Assignee</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Points</TableHead>
                    <TableHead>Due</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(t => (
                    <TableRow key={t.id} className="cursor-pointer" onClick={() => openDetail(t.id)}>
                      <TableCell className="max-w-[220px]">
                        <p className="text-sm font-medium truncate">{t.title}</p>
                      </TableCell>
                      <TableCell className="text-sm">{TYPE_ICONS[t.type]}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn('text-[10px] border-transparent', getStatusBadgeColor(t.status))}>
                          {STATUS_LABELS[t.status] ?? t.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn('text-[10px] border-transparent', getPriorityBadge(t.priority))}>
                          {t.priority}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{t.assignee_name ?? '—'}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{t.project_name ?? '—'}</TableCell>
                      <TableCell className="text-xs text-center">{t.story_points ?? '—'}</TableCell>
                      <TableCell className={cn('text-xs',
                        t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done'
                          ? 'text-red-500 font-medium' : 'text-muted-foreground'
                      )}>
                        {t.due_date ? formatDate(t.due_date, { month: 'short', day: 'numeric' }) : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )
      )}

      {/* Task detail sheet */}
      <TaskDetailSheet
        taskId={selectedId}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        currentUserId={currentUserId}
        onEdit={openEdit}
      />

      {/* Create dialog */}
      <TaskFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        projects={projects} products={products} profiles={profiles}
        currentUserId={currentUserId}
        defaultProjectId={searchParams.get('project') ?? undefined}
        onCreated={id => { setSelectedId(id); setDetailOpen(true) }}
      />

      {/* Edit dialog (opened from detail sheet) */}
      {editTask && (
        <TaskFormDialog
          open={!!editTask}
          onOpenChange={v => { if (!v) setEditTask(null) }}
          projects={projects} products={products} profiles={profiles}
          currentUserId={currentUserId}
          task={{
            id: editTask.id, title: editTask.title, description: null, type: editTask.type,
            status: editTask.status, priority: editTask.priority, project_id: null,
            product_id: null, assignee_id: null, due_date: editTask.due_date,
            story_points: editTask.story_points, sprint: null, labels: editTask.labels,
            estimated_hours: null,
          }}
        />
      )}
    </div>
  )
}

function EmptyState({ canCreate, onNew }: { canCreate: boolean; onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 rounded-lg border border-dashed">
      <p className="text-muted-foreground font-semibold">No tasks found</p>
      {canCreate && <Button onClick={onNew}><Plus className="mr-1.5 h-4 w-4" />New Task</Button>}
    </div>
  )
}
