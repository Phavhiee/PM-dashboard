// src/types/index.ts
// App-level types that combine database rows with joined relations.

import type { Profile, UserRole } from './database'

export type { UserRole }

// Profile enriched with a display-friendly initial
export interface AuthUser extends Profile {
  initials: string
}

// Navigation item shape used in the sidebar
export interface NavItem {
  href: string
  label: string
  icon: string        // lucide icon name
  badge?: number      // notification count
  roles?: UserRole[]  // if set, only these roles can see this item
  children?: NavItem[]
}

// Generic API response wrapper
export interface ApiResponse<T> {
  data: T | null
  error: string | null
}

// Pagination
export interface PaginationParams {
  page: number
  pageSize: number
}

export interface PaginatedResult<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

// Toast / notification helper
export type ToastVariant = 'default' | 'destructive' | 'success'

// AI streaming chunk
export interface AiStreamChunk {
  type: 'text' | 'error' | 'done'
  content: string
}
