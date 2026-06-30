// src/components/dashboard/project-list-widget.tsx
import Link from 'next/link'
import { FolderKanban } from 'lucide-react'
import { cn, getStatusBadgeColor, getPriorityBadge } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'

interface ProjectRow {
  id: string
  name: string
  status: string
  priority: string
  completion_percentage: number
  end_date: string | null
}

const STATUS_LABELS: Record<string, string> = {
  planning:  'Planning',
  active:    'Active',
  at_risk:   'At Risk',
  delayed:   'Delayed',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

interface Props {
  projects: ProjectRow[]
}

export function ProjectListWidget({ projects }: Props) {
  if (projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-8">
        <FolderKanban className="h-9 w-9 text-muted-foreground/30" />
        <p className="text-sm text-muted-foreground">No projects yet</p>
        <Link href="/projects?new=1" className="text-xs text-primary hover:underline">
          Create your first project →
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {projects.slice(0, 6).map((p) => (
        <Link key={p.id} href={`/projects/${p.id}`}>
          <div className="group rounded-lg border bg-card px-4 py-3 hover:border-primary/50 hover:shadow-sm transition-all">
            <div className="flex items-center justify-between gap-3 mb-2">
              <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                {p.name}
              </p>
              <div className="flex items-center gap-1.5 shrink-0">
                <Badge
                  variant="outline"
                  className={cn('text-[10px] px-1.5 py-0 h-4 border-transparent', getPriorityBadge(p.priority))}
                >
                  {p.priority}
                </Badge>
                <Badge
                  variant="outline"
                  className={cn('text-[10px] px-1.5 py-0 h-4 border-transparent', getStatusBadgeColor(p.status))}
                >
                  {STATUS_LABELS[p.status] ?? p.status}
                </Badge>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Progress
                value={p.completion_percentage}
                className={cn(
                  'flex-1 h-1.5',
                  p.status === 'at_risk' || p.status === 'delayed'
                    ? '[&>div]:bg-orange-500'
                    : p.status === 'completed'
                    ? '[&>div]:bg-green-500'
                    : ''
                )}
              />
              <span className="text-[11px] text-muted-foreground shrink-0 font-medium">
                {p.completion_percentage}%
              </span>
            </div>
          </div>
        </Link>
      ))}
      {projects.length > 6 && (
        <Link href="/projects" className="block text-center text-xs text-primary hover:underline pt-1">
          View all {projects.length} projects →
        </Link>
      )}
    </div>
  )
}
