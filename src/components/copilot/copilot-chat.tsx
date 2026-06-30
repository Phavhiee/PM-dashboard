// src/components/copilot/copilot-chat.tsx
// Real-time streaming AI chat. All AI calls go through /api/ai/copilot.
'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Loader2, Sparkles, RefreshCw, Copy, Check } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'

const MODES = [
  { value: 'copilot',           label: '🤖 PM Copilot',         desc: 'General PM assistant' },
  { value: 'prd_generator',     label: '📋 PRD Generator',       desc: 'Write product requirements' },
  { value: 'sprint_planner',    label: '🗓 Sprint Planner',       desc: 'Plan your next sprint' },
  { value: 'meeting_summary',   label: '📝 Meeting Summary',      desc: 'Summarize meeting notes' },
  { value: 'executive_report',  label: '📊 Executive Report',     desc: 'Write exec summaries' },
  { value: 'risk_detector',     label: '⚠️ Risk Detector',        desc: 'Identify hidden risks' },
  { value: 'ticket_prioritizer',label: '🎫 Ticket Prioritizer',   desc: 'Prioritize your backlog' },
  { value: 'weekly_update',     label: '📅 Weekly Update',        desc: 'Draft weekly update' },
]

const STARTERS: Record<string, string[]> = {
  copilot: [
    'What are the biggest risks in my current portfolio?',
    'Summarize the health of my active projects',
    'What should I focus on this week as a PM?',
    'Help me write a stakeholder update email',
  ],
  prd_generator: [
    'Write a PRD for a user authentication revamp',
    'Create requirements for a mobile dashboard feature',
    'Draft a PRD for an AI-powered search feature',
  ],
  sprint_planner: [
    'Help me plan our next two-week sprint',
    'How should I balance bug fixes vs new features this sprint?',
    'Write sprint goals for the platform team',
  ],
  meeting_summary: [
    'Summarize this meeting: [paste your notes here]',
    'Extract action items from these meeting notes: [paste notes]',
  ],
  risk_detector: [
    'Analyze my portfolio and identify potential risks not yet logged',
    'What risks might I be overlooking based on current project status?',
  ],
  ticket_prioritizer: [
    'How should I prioritize my current open tickets?',
    'Suggest a triage order for my critical and high-priority tickets',
  ],
  executive_report: [
    'Write an executive summary of portfolio status for the board',
    'Create a monthly PM report for senior leadership',
  ],
  weekly_update: [
    'Draft this week\'s executive update based on current data',
    'Write a weekly summary covering wins, risks, and next steps',
  ],
}

interface Message { role: 'user' | 'assistant'; content: string; streaming?: boolean }

interface Props {
  products: { id: string; name: string }[]
  projects: { id: string; name: string }[]
  defaultMode?: string
}

export function CopilotChat({ products, projects, defaultMode = 'copilot' }: Props) {
  const [mode, setMode]           = useState(defaultMode)
  const [input, setInput]         = useState('')
  const [messages, setMessages]   = useState<Message[]>([])
  const [streaming, setStreaming]  = useState(false)
  const [productId, setProductId] = useState('')
  const [projectId, setProjectId] = useState('')
  const [copiedIdx, setCopied]    = useState<number | null>(null)
  const scrollRef                 = useRef<HTMLDivElement>(null)
  const abortRef                  = useRef<AbortController | null>(null)

  // Auto-scroll on new content
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages])

  const send = useCallback(async (userMessage?: string) => {
    const text = (userMessage ?? input).trim()
    if (!text || streaming) return

    setInput('')
    const userMsg: Message = { role: 'user', content: text }
    const assistantMsg: Message = { role: 'assistant', content: '', streaming: true }
    setMessages(prev => [...prev, userMsg, assistantMsg])
    setStreaming(true)

    abortRef.current = new AbortController()

    try {
      const res = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode, prompt: text,
          productId: productId || undefined,
          projectId: projectId || undefined,
          history: messages.slice(-10).map(m => ({ role: m.role, content: m.content })),
        }),
        signal: abortRef.current.signal,
      })

      if (!res.ok) {
        const err = await res.json()
        toast.error(err.error ?? 'AI request failed')
        setMessages(prev => prev.slice(0, -1)) // remove empty assistant msg
        setStreaming(false)
        return
      }

      if (!res.body) { setStreaming(false); return }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6).trim()
          if (data === '[DONE]') break
          try {
            const parsed = JSON.parse(data)
            if (parsed.text) {
              setMessages(prev => {
                const updated = [...prev]
                const last = updated[updated.length - 1]
                if (last?.role === 'assistant') {
                  updated[updated.length - 1] = { ...last, content: last.content + parsed.text }
                }
                return updated
              })
            }
            if (parsed.error) toast.error(parsed.error)
          } catch { /* ignore parse errors */ }
        }
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') toast.error('Connection error')
    } finally {
      setMessages(prev => {
        const updated = [...prev]
        const last = updated[updated.length - 1]
        if (last?.role === 'assistant') updated[updated.length - 1] = { ...last, streaming: false }
        return updated
      })
      setStreaming(false)
    }
  }, [input, mode, messages, productId, projectId, streaming])

  const stop = () => { abortRef.current?.abort(); setStreaming(false) }
  const clear = () => { setMessages([]); stop() }

  const copyMessage = async (idx: number, content: string) => {
    await navigator.clipboard.writeText(content)
    setCopied(idx)
    setTimeout(() => setCopied(null), 2000)
  }

  const currentMode = MODES.find(m => m.value === mode)
  const starters = STARTERS[mode] ?? STARTERS.copilot

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Mode + context selectors */}
      <div className="flex flex-wrap gap-2 pb-4 border-b shrink-0">
        <Select value={mode} onValueChange={v => { setMode(v); setMessages([]) }}>
          <SelectTrigger className="h-9 w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MODES.map(m => (
              <SelectItem key={m.value} value={m.value}>
                <div>
                  <span className="font-medium">{m.label}</span>
                  <span className="text-xs text-muted-foreground ml-2">{m.desc}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {products.length > 0 && (
          <Select value={productId} onValueChange={setProductId}>
            <SelectTrigger className="h-9 w-44">
              <SelectValue placeholder="📦 All products" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">📦 All products</SelectItem>
              {products.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
        )}

        {projects.length > 0 && (
          <Select value={projectId} onValueChange={setProjectId}>
            <SelectTrigger className="h-9 w-44">
              <SelectValue placeholder="📁 All projects" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">📁 All projects</SelectItem>
              {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
        )}

        {messages.length > 0 && (
          <Button variant="ghost" size="sm" className="h-9 ml-auto" onClick={clear}>
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />New chat
          </Button>
        )}
      </div>

      {/* Chat messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto py-4 space-y-4 scrollbar-thin">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-6 px-4">
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <p className="text-lg font-semibold">{currentMode?.label}</p>
              <p className="text-sm text-muted-foreground">{currentMode?.desc}</p>
            </div>
            <div className="grid gap-2 w-full max-w-lg">
              {starters.map(s => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="text-left rounded-xl border bg-card px-4 py-2.5 text-sm hover:border-primary/50 hover:bg-muted/50 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div key={idx} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
            {msg.role === 'assistant' && (
              <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mr-2 shrink-0 mt-1">
                <Sparkles className="h-3.5 w-3.5 text-white" />
              </div>
            )}
            <div className={cn(
              'group relative max-w-[85%] rounded-2xl px-4 py-3 text-sm',
              msg.role === 'user'
                ? 'bg-primary text-primary-foreground rounded-br-sm'
                : 'bg-muted rounded-bl-sm'
            )}>
              {msg.role === 'assistant' ? (
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{msg.content}</pre>
                  {msg.streaming && <span className="inline-block h-4 w-0.5 bg-current animate-pulse ml-0.5" />}
                </div>
              ) : (
                <p className="whitespace-pre-wrap">{msg.content}</p>
              )}
              {msg.role === 'assistant' && !msg.streaming && msg.content && (
                <button
                  onClick={() => copyMessage(idx, msg.content)}
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-background/50"
                >
                  {copiedIdx === idx ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5 text-muted-foreground" />}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Input area */}
      <div className="border-t pt-4 shrink-0">
        <div className="flex gap-2 items-end">
          <Textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
            }}
            placeholder={`Ask ${currentMode?.label ?? 'PM Copilot'} anything… (Enter to send, Shift+Enter for new line)`}
            rows={3}
            disabled={streaming}
            className="resize-none text-sm"
          />
          <div className="flex flex-col gap-2">
            {streaming ? (
              <Button variant="destructive" size="icon" className="h-10 w-10" onClick={stop}>
                <span className="h-3 w-3 rounded-sm bg-white" />
              </Button>
            ) : (
              <Button size="icon" className="h-10 w-10 bg-gradient-to-br from-amber-400 to-orange-500 hover:opacity-90" onClick={() => send()} disabled={!input.trim()}>
                <Send className="h-4 w-4 text-white" />
              </Button>
            )}
          </div>
        </div>
        <p className="text-[10px] text-muted-foreground mt-2 text-center">
          Claude claude-sonnet-4-6 · Live portfolio data injected as context · Rate limited to 1 request/minute
        </p>
      </div>
    </div>
  )
}
