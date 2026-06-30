// src/app/(dashboard)/tasks/page.tsx
// Task management — Server Component. Fetches all tasks with stats, passes to client.
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { TasksClient } from '@/components/tasks/tasks-client'
import { Skeleton } from '@/components/ui/skeleton'
import { READ_ONLY_ROLES } from '@/lib/constants'

export const metadata: Metadata = { title: 'Task Management' }
export const revalidate = 30

export default async function TasksPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, tasksRes, subtasksRes, projectsRes, productsRes, profilesRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single() as any,
    supabase
      .from('tasks')
      .select('id, title, type, status, priority, story_points, due_date, labels, parent_id, project_id, product_id, assignee_id, profiles:assignee_id(full_name, avatar_url), projects:project_id(name)')
      .is('parent_id', null)  // only top-level tasks
      .order('position')
      .order('created_at', { ascending: false }) as any,
    supabase.from('tasks').select('parent_id, status').not('parent_id', 'is', null) as any,
    supabase.from('projects').select('id, name').order('name') as any,
    supabase.from('products').select('id, name').order('name') as any,
    supabase.from('profiles').select('id, full_name').eq('is_active', true).order('full_name') as any,
  ])

  const profile = profileRes.data as { role: string } | null
  const rawTasks = (tasksRes.data ?? []) as any[]
  const subtasks = (subtasksRes.data ?? []) as any[]
  const projects = (projectsRes.data ?? []) as { id: string; name: string }[]
  const products = (productsRes.data ?? []) as { id: string; name: string }[]
  const profiles = (profilesRes.data ?? []) as { id: string; full_name: string | null }[]

  const tasks = rawTasks.map((t: any) => {
    const mySubtasks = subtasks.filter((s: any) => s.parent_id === t.id)
    const assignee = Array.isArray(t.profiles) ? t.profiles[0] : t.profiles
    const project = Array.isArray(t.projects) ? t.projects[0] : t.projects
    return {
      id: t.id,
      title: t.title,
      type: t.type,
      status: t.status,
      priority: t.priority,
      story_points: t.story_points,
      due_date: t.due_date,
      labels: t.labels ?? [],
      assignee_name: assignee?.full_name ?? null,
      assignee_avatar: assignee?.avatar_url ?? null,
      project_name: project?.name ?? null,
      subtask_count: mySubtasks.length,
      subtask_done: mySubtasks.filter((s: any) => s.status === 'done').length,
    }
  })

  const canCreate = !READ_ONLY_ROLES.includes(profile?.role as never)

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight">Task Management</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          {tasks.length} task{tasks.length !== 1 ? 's' : ''} · Kanban and List views
        </p>
      </div>

      <Suspense fallback={<div className="grid grid-cols-4 gap-3">{Array.from({length:8}).map((_,i)=><Skeleton key={i} className="h-28 rounded-lg"/>)}</div>}>
        <TasksClient
          tasks={tasks}
          profiles={profiles}
          projects={projects}
          products={products}
          currentUserId={user.id}
          canCreate={canCreate}
        />
      </Suspense>
    </div>
  )
}
