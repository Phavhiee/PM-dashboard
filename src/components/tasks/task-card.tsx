// src/components/tasks/task-card.tsx
import { cn, formatDate, getPriorityBadge } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getInitials, getStatusBadgeColor } from '@/lib/utils'

const TYPE_ICONS: Record<string, string> = {
  task: '📋', story: '📖', bug: '🐛', epic: '⚡',
}

export interface TaskCardData {
  id: string
  title: string
  type: string
  status: string
  priority: string
  story_points: number | null
  due_date: string | null
  labels: string[]
  assignee_name: string | null
  assignee_avatar: string | null
  project_name: string | null
  subtask_count: number
  subtask_done: number
}

interface Props {
  task: TaskCardData
  onClick: (id: string) => void
  compact?: boolean
}

export function TaskCard({ task, onClick, compact = false }: Props) {
  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done'

  return (
    <div
      onClick={() => onClick(task.id)}
      className="group cursor-pointer rounded-lg border bg-card p-3 hover:border-primary/50 hover:shadow-sm transition-all"
    >
      {/* Type + priority row */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-xs shrink-0">{TYPE_ICONS[task.type] ?? '📋'}</span>
          <p className="text-xs font-semibold line-clamp-2 leading-snug group-hover:text-primary transition-colors">
            {task.title}
          </p>
        </div>
        <Badge
          variant="outline"
          className={cn('text-[9px] px-1 py-0 h-4 shrink-0 border-transparent font-semibold', getPriorityBadge(task.priority))}
        >
          {task.priority[0].toUpperCase()}
        </Badge>
      </div>

      {/* Labels */}
      {!compact && task.labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {task.labels.slice(0, 3).map(l => (
            <span key={l} className="rounded bg-muted px-1 py-0 text-[9px] text-muted-foreground font-medium">
              {l}
            </span>
          ))}
        </div>
      )}

      {/* Footer row */}
      <div className="flex items-center justify-between mt-1">
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
          {task.subtask_count > 0 && (
            <span title={`${task.subtask_done}/${task.subtask_count} subtasks done`}>
              ✓ {task.subtask_done}/{task.subtask_count}
            </span>
          )}
          {task.story_points != null && (
            <span className="rounded bg-muted px-1 font-mono">{task.story_points} pts</span>
          )}
          {task.due_date && (
            <span className={cn(isOverdue ? 'text-red-500 font-medium' : '')}>
              {formatDate(task.due_date, { month: 'short', day: 'numeric' })}
            </span>
          )}
        </div>

        {task.assignee_name ? (
          <Avatar className="h-5 w-5">
            <AvatarImage src={task.assignee_avatar ?? undefined} />
            <AvatarFallback className="text-[8px] bg-blue-600 text-white">
              {getInitials(task.assignee_name)}
            </AvatarFallback>
          </Avatar>
        ) : (
          <div className="h-5 w-5 rounded-full border border-dashed border-muted-foreground/40" />
        )}
      </div>
    </div>
  )
}
