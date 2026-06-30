// src/components/resources/resources-client.tsx
'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Users, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { cn, formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { WorkloadChart } from './workload-chart'
import { ResourceFormDialog } from './resource-form-dialog'

export function ResourcesClient({ allocations, profiles, projects, canCreate }: any) {
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(false)
  const [editAlloc, setEditAlloc] = useState<any>(null)

  const activeAllocs = useMemo(() => allocations.filter((a:any) => !a.end_date || new Date(a.end_date) >= new Date()), [allocations])

  const workloadByPerson = useMemo(() => {
    const map = new Map<string, number>()
    for (const a of activeAllocs) {
      map.set(a.user_name ?? 'Unknown', (map.get(a.user_name ?? 'Unknown') ?? 0) + a.allocated_hours_per_week)
    }
    return Array.from(map.entries()).map(([name, hours]) => ({ name, hours, capacity: 40 })).sort((a,b) => b.hours - a.hours)
  }, [activeAllocs])

  const overallocated = workloadByPerson.filter(p => p.hours > 40)

  const handleDelete = async (id: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (createClient().from as any)('resource_allocations').delete().eq('id', id)
    if (error) toast.error(error.message); else { toast.success('Allocation removed'); router.refresh() }
  }

  return (
    <div className="space-y-5">
      {overallocated.length > 0 && (
        <div className="rounded-lg border border-orange-200 bg-orange-50 dark:bg-orange-950/30 dark:border-orange-800/40 px-4 py-3">
          <p className="text-sm font-medium text-orange-700 dark:text-orange-300">
            {overallocated.length} team member{overallocated.length > 1 ? 's are' : ' is'} over-allocated (&gt;40h/week): {overallocated.map(p=>p.name).join(', ')}
          </p>
        </div>
      )}

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Team Workload (active allocations)</CardTitle></CardHeader>
        <CardContent><WorkloadChart data={workloadByPerson} /></CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">All Allocations ({allocations.length})</h3>
        {canCreate && <Button size="sm" onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" />Allocate Resource</Button>}
      </div>

      {allocations.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 border border-dashed rounded-lg">
          <Users className="h-10 w-10 text-muted-foreground/30" />
          <p className="text-muted-foreground font-semibold">No resource allocations yet</p>
          {canCreate && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" />Allocate first resource</Button>}
        </div>
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow><TableHead>Person</TableHead><TableHead>Project</TableHead><TableHead>Role</TableHead><TableHead>Hours/wk</TableHead><TableHead>Start</TableHead><TableHead>End</TableHead>{canCreate && <TableHead></TableHead>}</TableRow>
            </TableHeader>
            <TableBody>
              {allocations.map((a:any) => (
                <TableRow key={a.id}>
                  <TableCell className="text-sm font-medium">{a.user_name ?? '—'}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{a.project_name ?? '—'}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{a.role ?? '—'}</TableCell>
                  <TableCell><Badge variant="outline" className={cn('text-[10px]', a.allocated_hours_per_week > 40 && 'border-orange-300 text-orange-600')}>{a.allocated_hours_per_week}h</Badge></TableCell>
                  <TableCell className="text-xs text-muted-foreground">{formatDate(a.start_date, {month:'short',day:'numeric'})}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{a.end_date ? formatDate(a.end_date, {month:'short',day:'numeric'}) : 'Ongoing'}</TableCell>
                  {canCreate && <TableCell><Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => handleDelete(a.id)}><Trash2 className="h-3.5 w-3.5" /></Button></TableCell>}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <ResourceFormDialog open={createOpen} onOpenChange={setCreateOpen} profiles={profiles} projects={projects} />
    </div>
  )
}
