// src/components/dashboard/portfolio-health-widget.tsx
import Link from 'next/link'
import { cn, getStatusBadgeColor } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { HEALTH_COLORS } from '@/lib/dashboard'
import type { ProductHealthItem } from '@/lib/dashboard'

const HEALTH_LABELS: Record<string, string> = {
  healthy:  'Healthy',
  at_risk:  'At Risk',
  critical: 'Critical',
  unknown:  'Unknown',
}

const STATUS_LABELS: Record<string, string> = {
  planning: 'Planning',
  active:   'Active',
  archived: 'Archived',
  sunset:   'Sunset',
}

function HealthDot({ health }: { health: string }) {
  const color = HEALTH_COLORS[health] ?? '#94a3b8'
  return (
    <span
      className="inline-block h-2 w-2 rounded-full shrink-0"
      style={{ backgroundColor: color }}
      aria-label={HEALTH_LABELS[health] ?? health}
    />
  )
}

interface Props {
  products: ProductHealthItem[]
}

export function PortfolioHealthWidget({ products }: Props) {
  if (products.length === 0) {
    return (
      <div className="flex h-40 flex-col items-center justify-center gap-2">
        <p className="text-sm text-muted-foreground">No products yet</p>
        <Link href="/products" className="text-xs text-primary hover:underline">
          Add your first product →
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {products.map((product) => (
        <Link
          key={product.id}
          href={`/products/${product.id}`}
          className="group flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-muted/50 transition-colors"
        >
          {/* Health indicator */}
          <HealthDot health={product.health} />

          {/* Name + category */}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium group-hover:text-primary transition-colors">
              {product.name}
            </p>
            {product.category && (
              <p className="text-xs text-muted-foreground truncate">{product.category}</p>
            )}
          </div>

          {/* Status badge */}
          <Badge
            variant="outline"
            className={cn(
              'text-[10px] shrink-0 px-1.5 py-0 h-4 font-medium',
              getStatusBadgeColor(product.status)
            )}
          >
            {STATUS_LABELS[product.status] ?? product.status}
          </Badge>

          {/* Open counts */}
          <div className="flex items-center gap-2 shrink-0 text-xs text-muted-foreground">
            {product.openTasks > 0 && (
              <span title={`${product.openTasks} open tasks`}>
                {product.openTasks}T
              </span>
            )}
            {product.openTickets > 0 && (
              <span
                className={cn(product.openTickets > 5 ? 'text-orange-500' : '')}
                title={`${product.openTickets} open tickets`}
              >
                {product.openTickets}🎫
              </span>
            )}
          </div>
        </Link>
      ))}

      <Link
        href="/products"
        className="block pt-1 text-center text-xs text-primary hover:underline"
      >
        View all products →
      </Link>
    </div>
  )
}
