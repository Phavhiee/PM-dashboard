// src/components/dashboard/releases-widget.tsx
import Link from 'next/link'
import { Rocket } from 'lucide-react'
import { cn, formatDate, getStatusBadgeColor } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

interface Release {
  id: string
  name: string
  version: string
  status: string
  plannedDate: string | null
  productName: string | null
}

const STATUS_LABELS: Record<string, string> = {
  planning:    'Planning',
  ready:       'Ready',
  in_progress: 'In Progress',
  deployed:    'Deployed',
  rolled_back: 'Rolled Back',
}

interface Props {
  releases: Release[]
}

export function ReleasesWidget({ releases }: Props) {
  if (releases.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-1.5 py-5">
        <Rocket className="h-7 w-7 text-muted-foreground/40" />
        <p className="text-xs text-muted-foreground">No upcoming releases</p>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      {releases.map((release) => (
        <Link key={release.id} href="/releases">
          <div className="flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-muted/50 transition-colors">
            <Rocket className="h-3.5 w-3.5 shrink-0 text-green-500" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{release.name}</p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[10px] text-muted-foreground font-mono">{release.version}</span>
                {release.productName && (
                  <>
                    <span className="text-[10px] text-muted-foreground">·</span>
                    <span className="text-[10px] text-muted-foreground truncate">{release.productName}</span>
                  </>
                )}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <Badge
                variant="outline"
                className={cn('text-[9px] px-1.5 py-0 h-4 border-transparent', getStatusBadgeColor(release.status))}
              >
                {STATUS_LABELS[release.status] ?? release.status}
              </Badge>
              {release.plannedDate && (
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {formatDate(release.plannedDate, { month: 'short', day: 'numeric' })}
                </p>
              )}
            </div>
          </div>
        </Link>
      ))}
      <Link href="/releases" className="block pt-1 text-center text-xs text-primary hover:underline">
        View release calendar →
      </Link>
    </div>
  )
}
