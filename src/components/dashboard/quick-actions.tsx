// src/components/dashboard/quick-actions.tsx
import Link from 'next/link'
import {
  Plus, FolderKanban, CheckSquare, Ticket,
  ShieldAlert, FileText, Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

const ACTIONS = [
  { label: 'New Project',  href: '/projects?new=1',  icon: FolderKanban, color: 'text-indigo-600' },
  { label: 'Add Task',     href: '/tasks?new=1',     icon: CheckSquare,  color: 'text-blue-600' },
  { label: 'Log Ticket',   href: '/tickets?new=1',   icon: Ticket,       color: 'text-purple-600' },
  { label: 'Add Risk',     href: '/risks?new=1',     icon: ShieldAlert,  color: 'text-red-500' },
  { label: 'New Doc',      href: '/docs?new=1',      icon: FileText,     color: 'text-green-600' },
  { label: 'PM Copilot',   href: '/copilot',         icon: Sparkles,     color: 'text-amber-500' },
]

export function QuickActions() {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {ACTIONS.map(({ label, href, icon: Icon, color }) => (
        <Link key={href} href={href}>
          <Button
            variant="outline"
            className="h-auto w-full flex-col gap-1.5 py-3 px-2 text-center hover:bg-muted"
          >
            <Icon className={`h-4 w-4 ${color}`} />
            <span className="text-[10px] font-medium text-muted-foreground leading-tight">
              {label}
            </span>
          </Button>
        </Link>
      ))}
    </div>
  )
}
