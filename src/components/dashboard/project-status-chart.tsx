// src/components/dashboard/project-status-chart.tsx
'use client'

import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import type { ProjectStatusSlice } from '@/lib/dashboard'

const STATUS_LABELS: Record<string, string> = {
  planning:  'Planning',
  active:    'Active',
  at_risk:   'At Risk',
  delayed:   'Delayed',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

interface Props {
  data: ProjectStatusSlice[]
  total: number
}

function CustomLabel({ cx, cy, total }: { cx: number; cy: number; total: number }) {
  return (
    <text textAnchor="middle" dominantBaseline="central">
      <tspan x={cx} y={cy - 8} className="fill-foreground" style={{ fontSize: 26, fontWeight: 700 }}>
        {total}
      </tspan>
      <tspan x={cx} y={cy + 14} style={{ fontSize: 11, fill: '#94a3b8' }}>
        projects
      </tspan>
    </text>
  )
}

export function ProjectStatusChart({ data, total }: Props) {
  if (data.length === 0) {
    return (
      <div className="flex h-[220px] items-center justify-center">
        <div className="text-center">
          <p className="text-3xl font-bold">0</p>
          <p className="text-sm text-muted-foreground mt-1">No projects yet</p>
        </div>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={62}
          outerRadius={88}
          paddingAngle={2}
          dataKey="count"
          nameKey="status"
          labelLine={false}
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          label={(props: any) =>
            props.cx && <CustomLabel cx={props.cx} cy={props.cy} total={total} />
          }
        >
          {data.map((entry) => (
            <Cell key={entry.status} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: number, name: string) => [value, STATUS_LABELS[name] ?? name]}
          contentStyle={{
            borderRadius: 8,
            border: '1px solid hsl(var(--border))',
            background: 'hsl(var(--popover))',
            color: 'hsl(var(--popover-foreground))',
            fontSize: 12,
          }}
        />
        <Legend
          formatter={(value) => STATUS_LABELS[value] ?? value}
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: 11 }}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
