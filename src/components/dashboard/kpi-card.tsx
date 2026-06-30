// src/components/dashboard/kpi-card.tsx
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import type { LucideIcon } from 'lucide-react'

interface SubStat {
  label: string
  value: number | string
  color?: string
}

interface KpiCardProps {
  title: string
  value: number | string
  icon: LucideIcon
  iconColor?: string
  iconBg?: string
  subStats?: SubStat[]
  trend?: { value: number; label: string }
  className?: string
}

export function KpiCard({
  title,
  value,
  icon: Icon,
  iconColor = 'text-blue-600',
  iconBg = 'bg-blue-100 dark:bg-blue-900/30',
  subStats,
  className,
}: KpiCardProps) {
  return (
    <Card className={cn('relative overflow-hidden', className)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              {title}
            </p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-foreground">
              {value}
            </p>
          </div>
          <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', iconBg)}>
            <Icon className={cn('h-5 w-5', iconColor)} />
          </div>
        </div>

        {subStats && subStats.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
            {subStats.map((stat) => (
              <div key={stat.label} className="flex items-center gap-1 text-xs">
                <span className={cn('font-semibold', stat.color ?? 'text-foreground')}>
                  {stat.value}
                </span>
                <span className="text-muted-foreground">{stat.label}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
