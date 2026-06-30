// src/components/dashboard/sla-breach-banner.tsx
import Link from 'next/link'
import { AlertTriangle } from 'lucide-react'

interface Props {
  breachCount: number
  criticalOpen: number
}

export function SlaBreachBanner({ breachCount, criticalOpen }: Props) {
  if (breachCount === 0 && criticalOpen === 0) return null

  return (
    <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 dark:border-red-800/40 dark:bg-red-950/30">
      <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-red-700 dark:text-red-300">
          Attention required
          {breachCount > 0 && (
            <span className="font-bold"> — {breachCount} ticket{breachCount > 1 ? 's' : ''} breached SLA</span>
          )}
          {criticalOpen > 0 && breachCount > 0 && ' and '}
          {criticalOpen > 0 && (
            <span className="font-bold"> {criticalOpen} critical ticket{criticalOpen > 1 ? 's' : ''} open</span>
          )}
        </p>
      </div>
      <Link
        href="/tickets?filter=sla_breached"
        className="shrink-0 rounded-md bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 transition-colors"
      >
        Review
      </Link>
    </div>
  )
}
