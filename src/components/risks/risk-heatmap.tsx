// src/components/risks/risk-heatmap.tsx
// 5×5 severity grid. Each cell is colour-coded by probability × impact score.
'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'

interface HeatmapRisk {
  id: string
  probability: number
  impact: number
}

interface Props {
  risks: HeatmapRisk[]
  onCellClick?: (probability: number, impact: number) => void
}

function cellColor(prob: number, impact: number): string {
  const score = prob * impact
  if (score >= 20) return 'bg-red-500 hover:bg-red-600 text-white'
  if (score >= 15) return 'bg-orange-500 hover:bg-orange-600 text-white'
  if (score >= 9)  return 'bg-yellow-400 hover:bg-yellow-500 text-gray-900'
  if (score >= 4)  return 'bg-green-400 hover:bg-green-500 text-gray-900'
  return 'bg-green-200 hover:bg-green-300 text-gray-700'
}

export function RiskHeatmap({ risks, onCellClick }: Props) {
  const [hover, setHover] = useState<{ p: number; i: number } | null>(null)

  const countAt = (p: number, i: number) =>
    risks.filter(r => r.probability === p && r.impact === i).length

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {/* Y-axis label */}
        <div className="flex flex-col justify-between items-center w-6">
          <span className="text-[10px] text-muted-foreground rotate-[-90deg] whitespace-nowrap mt-4">Probability →</span>
        </div>

        <div className="flex-1 space-y-1">
          {/* Grid — probability 5 (top) to 1 (bottom) */}
          {[5, 4, 3, 2, 1].map(prob => (
            <div key={prob} className="flex items-center gap-1">
              <span className="text-[10px] text-muted-foreground w-3 text-right shrink-0">{prob}</span>
              <div className="flex flex-1 gap-1">
                {[1, 2, 3, 4, 5].map(impact => {
                  const count = countAt(prob, impact)
                  const isHovered = hover?.p === prob && hover?.i === impact
                  return (
                    <button
                      key={impact}
                      onClick={() => onCellClick?.(prob, impact)}
                      onMouseEnter={() => setHover({ p: prob, i: impact })}
                      onMouseLeave={() => setHover(null)}
                      className={cn(
                        'flex-1 aspect-square rounded flex items-center justify-center text-xs font-bold transition-all border',
                        cellColor(prob, impact),
                        isHovered ? 'scale-110 shadow-md z-10 relative' : '',
                        count > 0 ? 'ring-2 ring-white/40' : 'opacity-60'
                      )}
                      title={`P${prob} × I${impact} = Severity ${prob * impact}${count > 0 ? ` (${count} risk${count > 1 ? 's' : ''})` : ''}`}
                    >
                      {count > 0 ? count : ''}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}

          {/* X-axis */}
          <div className="flex items-center gap-1 mt-1">
            <div className="w-4 shrink-0" />
            <div className="flex flex-1 gap-1">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="flex-1 text-center text-[10px] text-muted-foreground">{i}</div>
              ))}
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground text-center">Impact →</p>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-[10px]">
        {[
          { label: 'Low (1-3)',      className: 'bg-green-200' },
          { label: 'Medium (4-8)',   className: 'bg-green-400' },
          { label: 'High (9-14)',    className: 'bg-yellow-400' },
          { label: 'V.High (15-19)',  className: 'bg-orange-500' },
          { label: 'Critical (20+)', className: 'bg-red-500' },
        ].map(({ label, className }) => (
          <div key={label} className="flex items-center gap-1.5">
            <div className={cn('h-3 w-3 rounded', className)} />
            <span className="text-muted-foreground">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
