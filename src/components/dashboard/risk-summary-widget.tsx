// src/components/dashboard/risk-summary-widget.tsx
import Link from 'next/link'
import { ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import type { TopRisk } from '@/lib/dashboard'

function SeverityBadge({ severity }: { severity: number }) {
  let label = 'Low'
  let className = 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'

  if (severity >= 20) {
    label = 'Critical'
    className = 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
  } else if (severity >= 15) {
    label = 'High'
    className = 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
  } else if (severity >= 9) {
    label = 'Medium'
    className = 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
  }

  return (
    <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 h-4 shrink-0 font-semibold border-transparent', className)}>
      {label} {severity}
    </Badge>
  )
}

const CATEGORY_LABELS: Record<string, string> = {
  technical:   'Tech',
  business:    'Biz',
  operational: 'Ops',
  financial:   'Fin',
  compliance:  'Legal',
  external:    'Ext',
}

interface Props {
  risks: TopRisk[]
}

export function RiskSummaryWidget({ risks }: Props) {
  if (risks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-1.5 py-6">
        <ShieldAlert className="h-8 w-8 text-muted-foreground/40" />
        <p className="text-xs text-muted-foreground">No open risks registered</p>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      {risks.map((risk) => (
        <div
          key={risk.id}
          className="flex items-start gap-2.5 rounded-lg px-2 py-2 hover:bg-muted/50 transition-colors"
        >
          {/* Severity bar */}
          <div
            className="mt-1 h-8 w-1 shrink-0 rounded-full"
            style={{
              backgroundColor:
                risk.severity >= 20 ? '#ef4444' :
                risk.severity >= 15 ? '#f97316' :
                risk.severity >= 9  ? '#eab308' :
                                       '#22c55e',
            }}
          />

          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium">{risk.title}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[10px] text-muted-foreground">
                {CATEGORY_LABELS[risk.category] ?? risk.category}
              </span>
              {(risk.productName ?? risk.projectName) && (
                <>
                  <span className="text-[10px] text-muted-foreground">·</span>
                  <span className="text-[10px] text-muted-foreground truncate">
                    {risk.productName ?? risk.projectName}
                  </span>
                </>
              )}
            </div>
          </div>

          <SeverityBadge severity={risk.severity} />
        </div>
      ))}

      <Link href="/risks" className="block pt-1 text-center text-xs text-primary hover:underline">
        View risk register →
      </Link>
    </div>
  )
}
