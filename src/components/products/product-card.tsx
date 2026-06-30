// src/components/products/product-card.tsx
import Link from 'next/link'
import { ExternalLink, Github, Users } from 'lucide-react'
import { cn, getStatusBadgeColor, getHealthColor } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getInitials } from '@/lib/utils'
import { HEALTH_COLORS } from '@/lib/dashboard'

const STATUS_LABELS: Record<string, string> = {
  planning: 'Planning', active: 'Active', archived: 'Archived', sunset: 'Sunset',
}

const HEALTH_LABELS: Record<string, string> = {
  healthy: 'Healthy', at_risk: 'At Risk', critical: 'Critical', unknown: 'Unknown',
}

interface ProductCardProps {
  product: {
    id: string
    name: string
    description: string | null
    status: string
    health_status: string
    tech_stack: string[]
    category_name: string | null
    owner_name: string | null
    owner_avatar: string | null
    open_tickets: number
    open_tasks: number
    project_count: number
    target_date: string | null
  }
}

export function ProductCard({ product }: ProductCardProps) {
  const healthColor = HEALTH_COLORS[product.health_status] ?? '#94a3b8'

  return (
    <Link href={`/products/${product.id}`}>
      <div className="group relative flex flex-col gap-3 rounded-xl border bg-card p-5 transition-all hover:border-primary/50 hover:shadow-md">

        {/* Header row */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {/* Health dot */}
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0 mt-0.5"
              style={{ backgroundColor: healthColor }}
              title={HEALTH_LABELS[product.health_status]}
            />
            <h3 className="font-semibold text-sm truncate group-hover:text-primary transition-colors">
              {product.name}
            </h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {product.category_name && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">
                {product.category_name}
              </Badge>
            )}
            <Badge
              variant="outline"
              className={cn('text-[10px] px-1.5 py-0 h-4 border-transparent', getStatusBadgeColor(product.status))}
            >
              {STATUS_LABELS[product.status] ?? product.status}
            </Badge>
          </div>
        </div>

        {/* Description */}
        {product.description && (
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        )}

        {/* Tech stack */}
        {product.tech_stack.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {product.tech_stack.slice(0, 4).map((tech) => (
              <span
                key={tech}
                className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
              >
                {tech}
              </span>
            ))}
            {product.tech_stack.length > 4 && (
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                +{product.tech_stack.length - 4}
              </span>
            )}
          </div>
        )}

        {/* Footer: owner + stats */}
        <div className="flex items-center justify-between mt-auto pt-1">
          <div className="flex items-center gap-2">
            {product.owner_name ? (
              <>
                <Avatar className="h-5 w-5">
                  <AvatarImage src={product.owner_avatar ?? undefined} />
                  <AvatarFallback className="text-[9px] bg-blue-600 text-white">
                    {getInitials(product.owner_name)}
                  </AvatarFallback>
                </Avatar>
                <span className="text-[11px] text-muted-foreground truncate max-w-[100px]">
                  {product.owner_name.split(' ')[0]}
                </span>
              </>
            ) : (
              <span className="text-[11px] text-muted-foreground">Unassigned</span>
            )}
          </div>

          {/* Stats */}
          <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
            {product.project_count > 0 && (
              <span title={`${product.project_count} project(s)`}>
                📁 {product.project_count}
              </span>
            )}
            {product.open_tasks > 0 && (
              <span title={`${product.open_tasks} open task(s)`}>
                ✓ {product.open_tasks}
              </span>
            )}
            {product.open_tickets > 0 && (
              <span
                className={product.open_tickets > 5 ? 'text-orange-500' : ''}
                title={`${product.open_tickets} open ticket(s)`}
              >
                🎫 {product.open_tickets}
              </span>
            )}
          </div>
        </div>

        {/* Target date */}
        {product.target_date && (
          <p className="text-[10px] text-muted-foreground mt-0.5">
            Target: {new Date(product.target_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
          </p>
        )}
      </div>
    </Link>
  )
}
