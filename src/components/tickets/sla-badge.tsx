// src/components/tickets/sla-badge.tsx
// Live countdown to SLA deadline. Updates every minute client-side.
'use client'

import { useState, useEffect } from 'react'
import { Clock, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  deadline: string | null
  breached: boolean
  resolved: boolean
  className?: string
}

function getTimeLeft(deadline: string): { text: string; urgent: boolean; critical: boolean } {
  const now = Date.now()
  const end = new Date(deadline).getTime()
  const diffMs = end - now

  if (diffMs <= 0) return { text: 'Breached', urgent: true, critical: true }

  const hours   = Math.floor(diffMs / (1000 * 60 * 60))
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))

  if (hours >= 24) {
    const days = Math.floor(hours / 24)
    return { text: `${days}d ${hours % 24}h`, urgent: false, critical: false }
  }
  if (hours >= 4) return { text: `${hours}h ${minutes}m`, urgent: false, critical: false }
  if (hours >= 1) return { text: `${hours}h ${minutes}m`, urgent: true, critical: false }
  return { text: `${minutes}m`, urgent: true, critical: true }
}

export function SlaBadge({ deadline, breached, resolved, className }: Props) {
  const [timeLeft, setTimeLeft] = useState(() =>
    deadline ? getTimeLeft(deadline) : null
  )

  useEffect(() => {
    if (!deadline || resolved) return
    const interval = setInterval(() => setTimeLeft(getTimeLeft(deadline)), 60_000)
    return () => clearInterval(interval)
  }, [deadline, resolved])

  if (!deadline) return null

  if (resolved) {
    return (
      <span className={cn('inline-flex items-center gap-1 text-[10px] font-medium text-green-600 dark:text-green-400', className)}>
        <Clock className="h-3 w-3" />
        Met
      </span>
    )
  }

  if (breached || timeLeft?.critical) {
    return (
      <span className={cn('inline-flex items-center gap-1 text-[10px] font-semibold text-red-600 dark:text-red-400', className)}>
        <AlertTriangle className="h-3 w-3" />
        {breached ? 'Breached' : timeLeft?.text}
      </span>
    )
  }

  if (timeLeft?.urgent) {
    return (
      <span className={cn('inline-flex items-center gap-1 text-[10px] font-medium text-orange-500 dark:text-orange-400', className)}>
        <Clock className="h-3 w-3" />
        {timeLeft.text}
      </span>
    )
  }

  return (
    <span className={cn('inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground', className)}>
      <Clock className="h-3 w-3" />
      {timeLeft?.text}
    </span>
  )
}
