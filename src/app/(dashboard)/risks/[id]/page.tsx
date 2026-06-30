// src/app/(dashboard)/risks/[id]/page.tsx
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Pencil, Trash2, Shield, Calendar } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { cn, formatDate, getStatusBadgeColor, getInitials } from '@/lib/utils'
import { READ_ONLY_ROLES } from '@/lib/constants'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { RiskDetailActions } from '@/components/risks/risk-detail-actions'

interface Props { params: Promise<{ id: string }> }

const SEV_COLOR = (s: number) => s >= 20 ? '#ef4444' : s >= 15 ? '#f97316' : s >= 9 ? '#eab308' : '#22c55e'
const SEV_LABEL = (s: number) => s >= 20 ? 'Critical' : s >= 15 ? 'Very High' : s >= 9 ? 'High' : s >= 4 ? 'Medium' : 'Low'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('risks').select('title').eq('id', id).single() as any
  return { title: data?.title ?? 'Risk' }
}

export default async function RiskDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, riskRes, mitigationsRes, productsRes, projectsRes, profilesRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single() as any,
    supabase.from('risks').select('*, profiles:owner_id(full_name, avatar_url), products:product_id(id, name), projects:project_id(id, name)').eq('id', id).single() as any,
    supabase.from('risk_mitigations').select('*, profiles:owner_id(full_name)').eq('risk_id', id).order('created_at') as any,
    supabase.from('products').select('id, name').order('name') as any,
    supabase.from('projects').select('id, name').order('name') as any,
    supabase.from('profiles').select('id, full_name').eq('is_active', true).order('full_name') as any,
  ])

  if (riskRes.error || !riskRes.data) notFound()
  const risk = riskRes.data as any
  const profile = profileRes.data as { role: string } | null
  const mitigations = (mitigationsRes.data ?? []) as any[]
  const canEdit = !READ_ONLY_ROLES.includes(profile?.role as never)

  const owner = Array.isArray(risk.profiles) ? risk.profiles[0] : risk.profiles
  const product = Array.isArray(risk.products) ? risk.products[0] : risk.products
  const project = Array.isArray(risk.projects) ? risk.projects[0] : risk.projects
  const severity = risk.severity ?? (risk.probability * risk.impact)

  return (
    <div className="p-6 animate-fade-in space-y-6 max-w-4xl">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/risks" className="hover:text-foreground flex items-center gap-1"><ArrowLeft className="h-3.5 w-3.5" />Risks</Link>
        <span>/</span><span className="text-foreground font-medium truncate">{risk.title}</span>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="h-3 w-3 rounded-full" style={{ backgroundColor: SEV_COLOR(severity) }} />
            <Badge variant="outline" className={cn('text-xs border-transparent', getStatusBadgeColor(risk.status))}>{risk.status}</Badge>
            <Badge variant="outline" className="text-xs" style={{ backgroundColor: SEV_COLOR(severity) + '20', color: SEV_COLOR(severity), borderColor: 'transparent' }}>
              {SEV_LABEL(severity)} · {severity}/25
            </Badge>
          </div>
          <h1 className="text-2xl font-bold">{risk.title}</h1>
        </div>
        {canEdit && (
          <RiskDetailActions risk={{ id: risk.id, title: risk.title, description: risk.description, category: risk.category, status: risk.status, probability: risk.probability, impact: risk.impact, product_id: risk.product_id, project_id: risk.project_id, owner_id: risk.owner_id, mitigation_plan: risk.mitigation_plan, contingency_plan: risk.contingency_plan, due_date: risk.due_date }}
            products={(productsRes.data??[]) as any[]} projects={(projectsRes.data??[]) as any[]} profiles={(profilesRes.data??[]) as any[]} currentUserId={user.id} />
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {risk.description && <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Description</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground whitespace-pre-wrap">{risk.description}</p></CardContent></Card>}
          {risk.mitigation_plan && <Card><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Shield className="h-4 w-4 text-green-500" />Mitigation Plan</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground whitespace-pre-wrap">{risk.mitigation_plan}</p></CardContent></Card>}
          {risk.contingency_plan && <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Contingency Plan</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground whitespace-pre-wrap">{risk.contingency_plan}</p></CardContent></Card>}
          {mitigations.length > 0 && (
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Mitigation Actions</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {mitigations.map((m: any) => {
                  const mo = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles
                  return (
                    <div key={m.id} className="flex items-start gap-3 rounded-lg border p-3">
                      <div className={cn('h-2 w-2 rounded-full mt-1.5 shrink-0', m.status === 'completed' ? 'bg-green-500' : m.status === 'in_progress' ? 'bg-blue-500' : 'bg-muted-foreground')} />
                      <div className="flex-1"><p className="text-sm">{m.description}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{mo?.full_name ?? 'Unassigned'}{m.due_date ? ` · Due ${formatDate(m.due_date)}` : ''}</p>
                      </div>
                      <Badge variant="outline" className="text-[10px] shrink-0">{m.status}</Badge>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          )}
        </div>
        <div className="space-y-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Details</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div><p className="text-lg font-bold">{risk.probability}</p><p className="text-[10px] text-muted-foreground">Probability</p></div>
                <div><p className="text-lg font-bold text-muted-foreground">×</p></div>
                <div><p className="text-lg font-bold">{risk.impact}</p><p className="text-[10px] text-muted-foreground">Impact</p></div>
              </div>
              <div className="text-center rounded-lg p-2" style={{ backgroundColor: SEV_COLOR(severity) + '20' }}>
                <p className="text-2xl font-bold" style={{ color: SEV_COLOR(severity) }}>{severity}</p>
                <p className="text-xs" style={{ color: SEV_COLOR(severity) }}>{SEV_LABEL(severity)} Severity</p>
              </div>
              {owner && <div className="flex items-center gap-2"><Avatar className="h-6 w-6"><AvatarImage src={owner.avatar_url ?? undefined} /><AvatarFallback className="text-[9px] bg-blue-600 text-white">{getInitials(owner.full_name)}</AvatarFallback></Avatar><span className="text-xs">{owner.full_name}</span></div>}
              {product && <div className="flex justify-between"><span className="text-muted-foreground text-xs">Product</span><Link href={`/products/${product.id}`} className="text-xs text-primary hover:underline">{product.name}</Link></div>}
              {project && <div className="flex justify-between"><span className="text-muted-foreground text-xs">Project</span><Link href={`/projects/${project.id}`} className="text-xs text-primary hover:underline">{project.name}</Link></div>}
              {risk.due_date && <div className="flex justify-between"><span className="text-muted-foreground text-xs">Review</span><span className="text-xs">{formatDate(risk.due_date)}</span></div>}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
