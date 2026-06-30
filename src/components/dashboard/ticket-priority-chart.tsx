// src/components/dashboard/ticket-priority-chart.tsx
'use client'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, Cell,
} from 'recharts'
import type { TicketPrioritySlice } from '@/lib/dashboard'

const PRIORITY_LABELS: Record<string, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
}

interface Props {
  data: TicketPrioritySlice[]
}

export function TicketPriorityChart({ data }: Props) {
  const hasData = data.some((d) => d.open > 0 || d.resolved > 0)

  if (!hasData) {
    return (
      <div className="flex h-[180px] items-center justify-center">
        <p className="text-sm text-muted-foreground">No tickets yet</p>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart
        data={data}
        margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
        barSize={16}
        barGap={2}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
        <XAxis
          dataKey="priority"
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
          tickFormatter={(v) => PRIORITY_LABELS[v] ?? v}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
          allowDecimals={false}
        />
        <Tooltip
          contentStyle={{
            borderRadius: 8,
            border: '1px solid hsl(var(--border))',
            background: 'hsl(var(--popover))',
            color: 'hsl(var(--popover-foreground))',
            fontSize: 12,
          }}
          formatter={(value: number, name: string) => [value, name === 'open' ? 'Open' : 'Resolved']}
          labelFormatter={(label) => PRIORITY_LABELS[label] ?? label}
        />
        <Legend
          wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
          formatter={(v) => v === 'open' ? 'Open' : 'Resolved'}
        />
        <Bar dataKey="open" name="open" radius={[3, 3, 0, 0]}>
          {data.map((entry) => (
            <Cell key={entry.priority} fill={entry.color} fillOpacity={0.9} />
          ))}
        </Bar>
        <Bar dataKey="resolved" name="resolved" radius={[3, 3, 0, 0]}>
          {data.map((entry) => (
            <Cell key={entry.priority} fill={entry.color} fillOpacity={0.3} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
