// src/lib/constants.ts
import type { UserRole } from '@/types/database'

export const APP_NAME = 'PM Command Center'
export const APP_DESCRIPTION = 'Your central command center for product and project management.'

// ─── Navigation ───────────────────────────────────────────────────────────────
export interface NavItem {
  href: string
  label: string
  icon: string
  badge?: number
  roles?: UserRole[]
  section?: string
}

export const NAV_ITEMS: NavItem[] = [
  // ── Overview
  { href: '/dashboard',     label: 'Executive Dashboard', icon: 'LayoutDashboard', section: 'Overview' },

  // ── Portfolio
  { href: '/products',      label: 'Products',           icon: 'Package',         section: 'Portfolio' },
  { href: '/projects',      label: 'Projects',           icon: 'FolderKanban',    section: 'Portfolio' },

  // ── Work
  { href: '/tasks',         label: 'Tasks',              icon: 'CheckSquare',     section: 'Work' },
  { href: '/tickets',       label: 'Tickets',            icon: 'Ticket',          section: 'Work' },
  { href: '/risks',         label: 'Risks',              icon: 'ShieldAlert',     section: 'Work' },

  // ── Knowledge
  { href: '/docs',          label: 'Documentation',      icon: 'FileText',        section: 'Knowledge' },
  { href: '/meetings',      label: 'Meetings',           icon: 'CalendarDays',    section: 'Knowledge' },
  { href: '/decisions',     label: 'Decisions',          icon: 'GitBranch',       section: 'Knowledge' },

  // ── Delivery
  { href: '/releases',      label: 'Releases',           icon: 'Rocket',          section: 'Delivery' },
  { href: '/stakeholders',  label: 'Stakeholders',       icon: 'Users',           section: 'Delivery',
    roles: ['super_admin','product_manager','project_manager','executive'] },
  { href: '/resources',     label: 'Resources',          icon: 'BarChart3',       section: 'Delivery' },

  // ── Intelligence
  { href: '/reports',       label: 'Reports',            icon: 'PieChart',        section: 'Intelligence' },
  { href: '/copilot',       label: 'PM Copilot',         icon: 'Sparkles',        section: 'Intelligence' },
]

export const NAV_SECTIONS = ['Overview', 'Portfolio', 'Work', 'Knowledge', 'Delivery', 'Intelligence']

// ─── Role Access ──────────────────────────────────────────────────────────────
export const READ_ONLY_ROLES: UserRole[] = ['stakeholder', 'executive']

export const ADMIN_ROLES: UserRole[] = ['super_admin', 'product_manager']

export const MANAGEMENT_ROLES: UserRole[] = [
  'super_admin', 'product_manager', 'project_manager', 'team_lead',
]

// Routes stakeholders are restricted to
export const STAKEHOLDER_ALLOWED_ROUTES = [
  '/dashboard',
  '/products',
  '/projects',
  '/releases',
  '/reports',
]

// ─── SLA Hours by Priority ────────────────────────────────────────────────────
export const SLA_HOURS: Record<string, number> = {
  critical: 4,
  high: 8,
  medium: 24,
  low: 72,
}

// ─── Pagination ───────────────────────────────────────────────────────────────
export const DEFAULT_PAGE_SIZE = 20
