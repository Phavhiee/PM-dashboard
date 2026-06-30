// src/app/(dashboard)/releases/[id]/page.tsx
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { cn, formatDate, getStatusBadgeColor } from '@/lib/utils'
import { READ_ONLY_ROLES } from '@/lib/constants'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ReleaseDetailActions } from '@/components/releases/release-detail-actions'

interface Props { params: Promise<{ id: string }> }

const STATUS_LABELS: Record<string,string> = { planning:'Planning', ready:'Ready', in_progress:'In Progress', deployed:'Deployed', rolled_back:'Rolled Back' }
const ITEM_ICONS: Record<string,string> = { feature:'✨', bug_fix:'🐛', improvement:'⚡', breaking_change:'⚠️', security:'🔒', chore:'🔧' }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('releases').select('name, version').eq('id', id).single() as any
  return { title: data ? `${data.name} (${data.version})` : 'Release' }
}

export default async function ReleaseDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, releaseRes, itemsRes, approvalsRes, productsRes, projectsRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single() as any,
    supabase.from('releases').select('*, products:product_id(id,name), projects:project_id(id,name)').eq('id', id).single() as any,
    supabase.from('release_items').select('*').eq('release_id', id).order('created_at') as any,
    supabase.from('release_approvals').select('*, profiles:approver_id(full_name)').eq('release_id', id) as any,
    supabase.from('products').select('id, name').order('name') as any,
    supabase.from('projects').select('id, name').order('name') as any,
  ])

  if (releaseRes.error || !releaseRes.data) notFound()
  const release = releaseRes.data as any
  const profile = profileRes.data as { role: string } | null
  const items = (itemsRes.data ?? []) as any[]
  const approvals = (approvalsRes.data ?? []) as any[]
  const canEdit = !READ_ONLY_ROLES.includes(profile?.role as never)
  const product = Array.isArray(release.products) ? release.products[0] : release.products

  return (
    <div className="p-6 animate-fade-in space-y-6 max-w-4xl">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/releases" className="hover:text-foreground flex items-center gap-1"><ArrowLeft className="h-3.5 w-3.5" />Releases</Link>
        <span>/</span><span className="text-foreground font-medium">{release.name}</span>
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className={cn('text-xs border-transparent', getStatusBadgeColor(release.status))}>{STATUS_LABELS[release.status]}</Badge>
            <Badge variant="outline" className="text-xs">{release.environment}</Badge>
          </div>
          <h1 className="text-2xl font-bold">{release.name}</h1>
          <p className="text-sm text-muted-foreground font-mono mt-1">{release.version}</p>
        </div>
        {canEdit && <ReleaseDetailActions release={release} products={productsRes.data??[]} projects={projectsRes.data??[]} currentUserId={user.id} />}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {release.release_notes && <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Release Notes</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground whitespace-pre-wrap">{release.release_notes}</p></CardContent></Card>}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Release Items ({items.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {items.length === 0 ? <p className="text-xs text-muted-foreground">No items added yet.</p> : items.map((item:any) => (
                <div key={item.id} className="flex items-start gap-2.5 rounded-lg border px-3 py-2">
                  <span className="text-sm">{ITEM_ICONS[item.type]}</span>
                  <div><p className="text-sm">{item.title}</p>{item.description && <p className="text-xs text-muted-foreground">{item.description}</p>}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
        <div className="space-y-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Timeline</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {release.planned_date && <div className="flex justify-between"><span className="text-muted-foreground text-xs">Planned</span><span className="text-xs">{formatDate(release.planned_date)}</span></div>}
              {release.actual_date && <div className="flex justify-between"><span className="text-muted-foreground text-xs">Actual</span><span className="text-xs">{formatDate(release.actual_date)}</span></div>}
              {product && <div className="flex justify-between"><span className="text-muted-foreground text-xs">Product</span><Link href={`/products/${product.id}`} className="text-xs text-primary hover:underline">{product.name}</Link></div>}
            </CardContent>
          </Card>
          {approvals.length > 0 && (
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Approvals</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {approvals.map((a:any) => {
                  const p = Array.isArray(a.profiles) ? a.profiles[0] : a.profiles
                  return <div key={a.id} className="flex justify-between text-xs"><span>{p?.full_name ?? 'Unknown'}</span><Badge variant="outline" className="text-[9px]">{a.status}</Badge></div>
                })}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
