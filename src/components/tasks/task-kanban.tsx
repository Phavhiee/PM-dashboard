// src/components/tasks/task-kanban.tsx
'use client'

import { TaskCard, type TaskCardData } from './task-card'

const COLUMNS = [
  { key: 'todo',        label: 'To Do',      color: '#94a3b8' },
  { key: 'in_progress', label: 'In Progress', color: '#3b82f6' },
  { key: 'in_review',   label: 'In Review',   color: '#a855f7' },
  { key: 'done',        label: 'Done',        color: '#22c55e' },
]

interface Props {
  tasks: TaskCardData[]
  onTaskClick: (id: string) => void
}

export function TaskKanban({ tasks, onTaskClick }: Props) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-4 -mx-1 px-1">
      {COLUMNS.map(col => {
        const colTasks = tasks.filter(t => t.status === col.key)
        return (
          <div key={col.key} className="flex flex-col gap-2 min-w-[260px] w-[260px] shrink-0">
            {/* Column header */}
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: col.color }} />
                <span className="text-xs font-semibold">{col.label}</span>
              </div>
              <span className="text-xs text-muted-foreground bg-muted rounded-full px-1.5 py-0.5">
                {colTasks.length}
              </span>
            </div>

            {/* Cards */}
            <div className="flex flex-col gap-2 min-h-[80px]">
              {colTasks.length === 0 ? (
                <div className="rounded-lg border border-dashed py-5 flex items-center justify-center">
                  <p className="text-[11px] text-muted-foreground">No tasks</p>
                </div>
              ) : (
                colTasks.map(task => (
                  <TaskCard key={task.id} task={task} onClick={onTaskClick} />
                ))
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
