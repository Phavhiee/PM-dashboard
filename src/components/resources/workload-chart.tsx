// src/components/resources/workload-chart.tsx
'use client'

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts'

interface PersonWorkload { name: string; hours: number; capacity: number }

interface Props { data: PersonWorkload[] }

export function WorkloadChart({ data }: Props) {
  if (data.length === 0) {
    return <div className="flex h-[240px] items-center justify-center"><p className="text-sm text-muted-foreground">No active allocations</p></div>
  }

  return (
    <ResponsiveContainer width="100%" height={Math.max(240, data.length * 36)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
        <XAxis type="number" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
        <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
        <Tooltip
          contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', color: 'hsl(var(--popover-foreground))', fontSize: 12 }}
          formatter={(value: number) => [`${value}h / week`, 'Allocated']}
        />
        <ReferenceLine x={40} stroke="#ef4444" strokeDasharray="4 4" label={{ value: '40h cap', fontSize: 10, fill: '#ef4444', position: 'top' }} />
        <Bar dataKey="hours" radius={[0, 4, 4, 0]} barSize={18}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.hours > 40 ? '#ef4444' : d.hours > 32 ? '#f97316' : '#3b82f6'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
