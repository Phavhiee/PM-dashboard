// src/components/layout/top-nav.tsx
'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { Moon, Sun, Bell, ChevronDown, Search } from 'lucide-react'
import { useTheme } from 'next-themes'

import { MobileSidebar } from './sidebar'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { NAV_ITEMS } from '@/lib/constants'
import { getInitials, getRoleBadgeColor, getRoleLabel, cn } from '@/lib/utils'
import type { Profile } from '@/types/database'

function ThemeToggle() {
  const { theme, setTheme } = useTheme()

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8 text-muted-foreground hover:text-foreground"
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      aria-label="Toggle theme"
    >
      <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
    </Button>
  )
}

interface TopNavProps {
  profile: Profile | null
  unreadCount?: number
  onSignOut: () => void
}

export function TopNav({ profile, unreadCount = 0, onSignOut }: TopNavProps) {
  const pathname = usePathname()

  // Derive page title from pathname
  const currentNavItem = NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(item.href + '/')
  )
  const pageTitle = currentNavItem?.label ?? 'PM Command Center'

  const initials = getInitials(profile?.full_name, profile?.email)

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4">
      {/* Mobile menu trigger */}
      <MobileSidebar role={profile?.role} onSignOut={onSignOut} />

      {/* Page title */}
      <div className="flex-1 min-w-0">
        <h1 className="text-sm font-semibold truncate text-foreground">{pageTitle}</h1>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1 shrink-0">
        {/* Search placeholder */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-foreground hidden sm:inline-flex"
          aria-label="Search"
        >
          <Search className="h-4 w-4" />
        </Button>

        {/* Theme toggle */}
        <ThemeToggle />

        {/* Notifications bell */}
        <Button
          variant="ghost"
          size="icon"
          className="relative h-8 w-8 text-muted-foreground hover:text-foreground"
          asChild
        >
          <Link href="/notifications" aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}>
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-0.5 text-[9px] font-bold text-white leading-none">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>
        </Button>

        {/* User avatar menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="h-8 flex items-center gap-2 px-1.5 hover:bg-accent rounded-lg"
              aria-label="User menu"
            >
              <Avatar className="h-7 w-7">
                <AvatarImage src={profile?.avatar_url ?? undefined} alt={profile?.full_name ?? 'User'} />
                <AvatarFallback className="text-[11px] font-semibold bg-blue-600 text-white">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <ChevronDown className="h-3 w-3 text-muted-foreground hidden sm:block" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-56" sideOffset={8}>
            <DropdownMenuLabel className="py-2">
              <p className="text-sm font-semibold truncate">
                {profile?.full_name ?? profile?.email ?? 'User'}
              </p>
              <p className="text-xs text-muted-foreground truncate">{profile?.email}</p>
              {profile?.role && (
                <Badge
                  variant="outline"
                  className={cn(
                    'mt-1.5 text-[10px] font-medium px-1.5 py-0 h-4',
                    getRoleBadgeColor(profile.role)
                  )}
                >
                  {getRoleLabel(profile.role)}
                </Badge>
              )}
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            <DropdownMenuItem asChild>
              <Link href="/settings/profile">Profile settings</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/notifications">Notifications</Link>
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              className="text-red-600 dark:text-red-400 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950/40 cursor-pointer"
              onClick={onSignOut}
            >
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
