// src/app/(dashboard)/docs/[id]/page.tsx
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, History } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { cn, formatDate, getStatusBadgeColor, getInitials } from '@/lib/utils'
import { READ_ONLY_ROLES } from '@/lib/constants'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { DocumentDetailActions } from '@/components/docs/document-detail-actions'

interface Props { params: Promise<{ id: string }> }

const TYPE_LABELS: Record<string,string> = { prd:'PRD', brd:'BRD', sop:'SOP', meeting_notes:'Meeting Notes', technical:'Technical', other:'Other' }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('documents').select('title').eq('id', id).single() as any
  return { title: data?.title ?? 'Document' }
}

export default async function DocumentDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, docRes, versionsRes, productsRes, projectsRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single() as any,
    supabase.from('documents').select('*, profiles:author_id(full_name, avatar_url), products:product_id(id,name), projects:project_id(id,name)').eq('id', id).single() as any,
    supabase.from('document_versions').select('*, profiles:author_id(full_name)').eq('document_id', id).order('version_number', { ascending: false }) as any,
    supabase.from('products').select('id, name').order('name') as any,
    supabase.from('projects').select('id, name').order('name') as any,
  ])

  if (docRes.error || !docRes.data) notFound()
  const doc = docRes.data as any
  const profile = profileRes.data as { role: string } | null
  const versions = (versionsRes.data ?? []) as any[]
  const canEdit = !READ_ONLY_ROLES.includes(profile?.role as never)
  const author = Array.isArray(doc.profiles) ? doc.profiles[0] : doc.profiles
  const product = Array.isArray(doc.products) ? doc.products[0] : doc.products
  const project = Array.isArray(doc.projects) ? doc.projects[0] : doc.projects

  return (
    <div className="p-6 animate-fade-in space-y-6 max-w-4xl">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/docs" className="hover:text-foreground flex items-center gap-1"><ArrowLeft className="h-3.5 w-3.5" />Documentation</Link>
        <span>/</span><span className="text-foreground font-medium truncate">{doc.title}</span>
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline">{TYPE_LABELS[doc.type]}</Badge>
            <Badge variant="outline" className={cn('text-xs border-transparent', getStatusBadgeColor(doc.status))}>{doc.status}</Badge>
            <span className="text-xs text-muted-foreground">v{doc.current_version}</span>
          </div>
          <h1 className="text-2xl font-bold">{doc.title}</h1>
          <p className="text-xs text-muted-foreground mt-1">By {author?.full_name ?? 'Unknown'} · Updated {formatDate(doc.updated_at)}</p>
        </div>
        {canEdit && <DocumentDetailActions doc={doc} products={productsRes.data ?? []} projects={projectsRes.data ?? []} currentUserId={user.id} />}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardContent className="p-6">
              {doc.content ? (
                <pre className="text-sm text-muted-foreground whitespace-pre-wrap font-sans leading-relaxed">{doc.content}</pre>
              ) : (
                <p className="text-sm text-muted-foreground italic">No content yet. Click Edit to add content.</p>
              )}
            </CardContent>
          </Card>
        </div>
        <div className="space-y-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Details</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {doc.tags?.length > 0 && <div className="flex flex-wrap gap-1">{doc.tags.map((t:string) => <span key={t} className="rounded bg-muted px-1.5 py-0.5 text-[10px]">{t}</span>)}</div>}
              {product && <div className="flex justify-between"><span className="text-muted-foreground text-xs">Product</span><Link href={`/products/${product.id}`} className="text-xs text-primary hover:underline">{product.name}</Link></div>}
              {project && <div className="flex justify-between"><span className="text-muted-foreground text-xs">Project</span><Link href={`/projects/${project.id}`} className="text-xs text-primary hover:underline">{project.name}</Link></div>}
            </CardContent>
          </Card>
          {versions.length > 0 && (
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><History className="h-4 w-4" />Version History</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {versions.map((v:any) => {
                  const va = Array.isArray(v.profiles) ? v.profiles[0] : v.profiles
                  return (
                    <div key={v.id} className="flex items-center justify-between text-xs">
                      <span>v{v.version_number} · {va?.full_name ?? 'Unknown'}</span>
                      <span className="text-muted-foreground">{formatDate(v.created_at, {month:'short',day:'numeric'})}</span>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
