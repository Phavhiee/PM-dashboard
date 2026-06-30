// src/components/layout/sidebar.tsx
'use client'

import { useState, useCallback } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Package, FolderKanban, CheckSquare, Ticket,
  ShieldAlert, FileText, CalendarDays, GitBranch, Rocket, Users,
  BarChart3, PieChart, Sparkles, ChevronLeft, ChevronRight,
  Bell, Settings, LogOut, Menu,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { NAV_ITEMS, NAV_SECTIONS, type NavItem } from '@/lib/constants'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import type { UserRole } from '@/types/database'

// Map icon string names to Lucide components
const ICON_MAP: Record<string, React.ElementType> = {
  LayoutDashboard, Package, FolderKanban, CheckSquare, Ticket,
  ShieldAlert, FileText, CalendarDays, GitBranch, Rocket, Users,
  BarChart3, PieChart, Sparkles, Bell, Settings,
}

function NavIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name] ?? LayoutDashboard
  return <Icon className={cn('shrink-0', className)} />
}

interface SidebarNavItemProps {
  item: NavItem
  collapsed: boolean
  onClick?: () => void
}

function SidebarNavItem({ item, collapsed, onClick }: SidebarNavItemProps) {
  const pathname = usePathname()
  const isActive = pathname === item.href || pathname.startsWith(item.href + '/')

  const content = (
    <Link
      href={item.href}
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150',
        'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
        isActive
          ? 'bg-sidebar-primary/20 text-sidebar-primary font-semibold'
          : 'text-sidebar-foreground/80',
        collapsed && 'justify-center px-2'
      )}
    >
      <NavIcon name={item.icon} className="h-4.5 w-4.5 h-[18px] w-[18px]" />
      {!collapsed && <span className="truncate">{item.label}</span>}
      {!collapsed && !!item.badge && item.badge > 0 && (
        <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white leading-none">
          {item.badge > 99 ? '99+' : item.badge}
        </span>
      )}
    </Link>
  )

  if (collapsed) {
    return (
      <Tooltip delayDuration={0}>
        <TooltipTrigger asChild>{content}</TooltipTrigger>
        <TooltipContent side="right" className="font-medium">
          {item.label}
        </TooltipContent>
      </Tooltip>
    )
  }

  return content
}

interface SidebarContentProps {
  role?: UserRole
  collapsed?: boolean
  onItemClick?: () => void
}

function SidebarContent({ role, collapsed = false, onItemClick }: SidebarContentProps) {
  const filteredItems = NAV_ITEMS.filter(
    (item) => !item.roles || !role || item.roles.includes(role)
  )

  return (
    <div className="flex flex-1 flex-col gap-1 overflow-y-auto scrollbar-thin px-2 py-2">
      {NAV_SECTIONS.map((section) => {
        const sectionItems = filteredItems.filter((i) => i.section === section)
        if (sectionItems.length === 0) return null

        return (
          <div key={section} className="mb-2">
            {!collapsed && (
              <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/40">
                {section}
              </p>
            )}
            {collapsed && (
              <div className="my-2 border-t border-sidebar-border" />
            )}
            <div className="space-y-0.5">
              {sectionItems.map((item) => (
                <SidebarNavItem
                  key={item.href}
                  item={item}
                  collapsed={collapsed}
                  onClick={onItemClick}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Desktop Sidebar ──────────────────────────────────────────────────────────
interface DesktopSidebarProps {
  role?: UserRole
  unreadCount?: number
  onSignOut: () => void
}

export function DesktopSidebar({ role, unreadCount = 0, onSignOut }: DesktopSidebarProps) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <TooltipProvider>
      <aside
        className={cn(
          'relative hidden lg:flex flex-col h-screen bg-sidebar border-r border-sidebar-border sidebar-transition',
          collapsed ? 'w-16' : 'w-[240px]'
        )}
      >
        {/* Logo */}
        <div className={cn(
          'flex h-14 items-center border-b border-sidebar-border shrink-0',
          collapsed ? 'justify-center px-2' : 'px-4 gap-3'
        )}>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600">
            <LayoutDashboard className="h-4 w-4 text-white" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-sidebar-foreground leading-tight">
                PM Command
              </p>
              <p className="truncate text-[10px] text-sidebar-foreground/50 leading-tight">
                Center
              </p>
            </div>
          )}
        </div>

        {/* Nav */}
        <SidebarContent role={role} collapsed={collapsed} />

        {/* Bottom actions */}
        <div className={cn(
          'shrink-0 border-t border-sidebar-border p-2 space-y-0.5',
        )}>
          {collapsed ? (
            <>
              <Tooltip delayDuration={0}>
                <TooltipTrigger asChild>
                  <Link
                    href="/notifications"
                    className="relative flex h-9 w-full items-center justify-center rounded-lg text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
                  >
                    <Bell className="h-[18px] w-[18px]" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" />
                    )}
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right">Notifications</TooltipContent>
              </Tooltip>
              <Tooltip delayDuration={0}>
                <TooltipTrigger asChild>
                  <button
                    onClick={onSignOut}
                    className="flex h-9 w-full items-center justify-center rounded-lg text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
                  >
                    <LogOut className="h-[18px] w-[18px]" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">Sign out</TooltipContent>
              </Tooltip>
            </>
          ) : (
            <>
              <Link
                href="/notifications"
                className="relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
              >
                <Bell className="h-[18px] w-[18px] shrink-0" />
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white leading-none">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>
              <button
                onClick={onSignOut}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
              >
                <LogOut className="h-[18px] w-[18px] shrink-0" />
                <span>Sign out</span>
              </button>
            </>
          )}
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed((v) => !v)}
          className="absolute -right-3 top-[72px] flex h-6 w-6 items-center justify-center rounded-full border border-sidebar-border bg-sidebar text-sidebar-foreground/60 hover:text-sidebar-foreground shadow-sm transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="h-3 w-3" />
          ) : (
            <ChevronLeft className="h-3 w-3" />
          )}
        </button>
      </aside>
    </TooltipProvider>
  )
}

// ─── Mobile Sidebar (Sheet) ───────────────────────────────────────────────────
interface MobileSidebarProps {
  role?: UserRole
  onSignOut: () => void
}

export function MobileSidebar({ role, onSignOut }: MobileSidebarProps) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[280px] p-0 bg-sidebar border-sidebar-border">
        <SheetHeader className="sr-only">
          <SheetTitle>Navigation</SheetTitle>
        </SheetHeader>

        {/* Logo */}
        <div className="flex h-14 items-center gap-3 border-b border-sidebar-border px-4">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600">
            <LayoutDashboard className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-sidebar-foreground leading-tight">
              PM Command
            </p>
            <p className="text-[10px] text-sidebar-foreground/50 leading-tight">Center</p>
          </div>
        </div>

        <SidebarContent role={role} onItemClick={close} />

        {/* Bottom actions */}
        <div className="border-t border-sidebar-border p-2 space-y-0.5">
          <Link
            href="/notifications"
            onClick={close}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
          >
            <Bell className="h-[18px] w-[18px] shrink-0" />
            <span>Notifications</span>
          </Link>
          <button
            onClick={() => { close(); onSignOut() }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
