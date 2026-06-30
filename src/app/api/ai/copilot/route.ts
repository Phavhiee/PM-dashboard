// src/app/api/ai/copilot/route.ts
// Streaming AI endpoint for the PM Copilot.
//
// Security:
//   - ANTHROPIC_API_KEY is server-side only, never exposed to the client.
//   - Session is validated with supabase.auth.getUser() before any processing.
//   - Rate limiting: 1 call per user per minute via check_ai_rate_limit() DB function.
//   - All AI interactions are logged to ai_interactions table.
//   - Context data is fetched with the user's anon client (RLS enforced).

import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@/lib/supabase/server'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const SYSTEM_PROMPTS: Record<string, string> = {
  copilot: `You are a senior Product Manager AI assistant embedded in PM Command Center, a portfolio management platform.
You have deep knowledge of product management, agile methodology, OKRs, roadmaps, risk management, and stakeholder communication.
You help the PM answer questions, draft documents, analyze situations, and make better decisions.
Be concise, actionable, and specific. Reference the portfolio context provided.`,

  prd_generator: `You are an expert at writing Product Requirements Documents (PRDs).
Generate a comprehensive, well-structured PRD based on the information provided.
Include: Executive Summary, Problem Statement, Goals & Non-Goals, User Stories, Functional Requirements, Non-Functional Requirements, Success Metrics, Timeline, and Open Questions.
Use clear headings in Markdown format.`,

  sprint_planner: `You are an agile sprint planning expert.
Based on the team's current backlog, velocity, and capacity, help plan the upcoming sprint.
Suggest which tasks/stories to include, flag dependencies and risks, and provide a recommended sprint goal.
Be specific about story points and time estimates.`,

  meeting_summary: `You are an expert meeting facilitator and note-taker.
Summarize the meeting notes provided into a structured format with:
- Key Decisions Made
- Action Items (with owners and due dates)
- Discussion Highlights
- Next Steps
Keep it concise and actionable.`,

  executive_report: `You are an expert at writing executive-level reports and communications.
Generate a clear, data-driven executive summary of the portfolio status.
Focus on business impact, key risks, critical decisions needed, and forward-looking insights.
Use executive language — avoid technical jargon. Format with clear sections.`,

  risk_detector: `You are a risk management expert for product and project portfolios.
Analyze the portfolio data provided and identify potential risks that may not be formally registered yet.
For each risk: provide title, category, probability (1-5), impact (1-5), description, and recommended mitigation.
Focus on patterns, interdependencies, and early warning signals.`,

  ticket_prioritizer: `You are an expert at ticket triage and prioritization.
Analyze the provided ticket backlog and recommend a prioritization order.
Consider: business impact, user-facing severity, SLA deadlines, dependencies, and effort.
Provide a ranked list with clear reasoning for each ticket's priority.`,

  weekly_update: `You are a communications expert helping a Product Manager write a weekly executive update.
Generate a professional, concise weekly update covering:
1. Portfolio Health Summary
2. Key Wins This Week
3. Risks & Issues (requiring attention)
4. Decisions Required
5. Next Week Preview
Use a confident, executive-appropriate tone. Format in Markdown.`,
}

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 2. Rate limit (1 call per minute per user)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: rateLimit } = await (supabase.rpc as any)('check_ai_rate_limit', { p_user_id: user.id })
    if (rateLimit && !(rateLimit as any).allowed) {
      const wait = (rateLimit as any).seconds_until_reset ?? 60
      return NextResponse.json({ error: `Rate limited. Please wait ${wait} seconds.` }, { status: 429 })
    }

    // 3. Parse request body
    const { mode = 'copilot', prompt, productId, projectId, history = [] } = await request.json()
    if (!prompt?.trim()) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 })
    }

    // 4. Fetch portfolio context (server-side, RLS enforced)
    const [productsRes, projectsRes, risksRes, ticketsRes] = await Promise.all([
      supabase.from('products').select('name, status, health_status').order('name').limit(20) as any,
      supabase.from('projects').select('name, status, completion_percentage, priority').order('updated_at', { ascending: false }).limit(20) as any,
      supabase.from('risks').select('title, severity, status').not('status', 'in', '("closed","accepted")').order('severity', { ascending: false }).limit(10) as any,
      supabase.from('tickets').select('title, priority, status, sla_breached').in('status', ['open','in_progress','pending']).limit(20) as any,
    ])

    // Build context for optional product/project-scoped queries
    let scopedContext = ''
    if (productId) {
      const { data: prod } = await supabase.from('products').select('name, description, vision, health_status').eq('id', productId).single() as any
      if (prod) scopedContext += `\nFocused Product: ${prod.name}\nDescription: ${prod.description ?? 'N/A'}\nVision: ${prod.vision ?? 'N/A'}\nHealth: ${prod.health_status}`
    }
    if (projectId) {
      const { data: proj } = await supabase.from('projects').select('name, description, status, completion_percentage, goals').eq('id', projectId).single() as any
      if (proj) scopedContext += `\nFocused Project: ${proj.name}\nStatus: ${proj.status} (${proj.completion_percentage}% complete)\nGoals: ${proj.goals ?? 'N/A'}`
    }

    const portfolioContext = `
PORTFOLIO CONTEXT (live data):
Products (${(productsRes.data ?? []).length}): ${(productsRes.data ?? []).map((p: any) => `${p.name} [${p.status}, ${p.health_status}]`).join(', ')}
Active Projects: ${(projectsRes.data ?? []).filter((p: any) => p.status === 'active').map((p: any) => `${p.name} (${p.completion_percentage}%)`).join(', ')}
At-Risk Projects: ${(projectsRes.data ?? []).filter((p: any) => ['at_risk','delayed'].includes(p.status)).map((p: any) => p.name).join(', ') || 'None'}
Open Risks (top): ${(risksRes.data ?? []).slice(0, 5).map((r: any) => `${r.title} [sev:${r.severity}]`).join(', ') || 'None'}
Open Tickets: ${(ticketsRes.data ?? []).length} total, ${(ticketsRes.data ?? []).filter((t: any) => t.sla_breached).length} SLA breached${scopedContext}`

    const systemPrompt = SYSTEM_PROMPTS[mode] ?? SYSTEM_PROMPTS.copilot

    // 5. Build messages array (include history for multi-turn)
    const messages: Anthropic.Messages.MessageParam[] = [
      ...history.slice(-10).map((h: any) => ({
        role: h.role as 'user' | 'assistant',
        content: h.content,
      })),
      { role: 'user', content: prompt },
    ]

    // 6. Stream response from Claude
    const stream = await anthropic.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: `${systemPrompt}\n\n${portfolioContext}`,
      messages,
    })

    // 7. Create streaming response
    let fullResponse = ''
    const encoder = new TextEncoder()

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of stream) {
            if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
              const text = event.delta.text
              fullResponse += text
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`))
            }
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()

          // 8. Log interaction (fire-and-forget)
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          ;(supabase.from as any)('ai_interactions').insert({
            user_id: user.id,
            mode,
            prompt: prompt.slice(0, 2000),
            response: fullResponse.slice(0, 10000),
            product_id: productId ?? null,
            project_id: projectId ?? null,
          }).then(() => {}) // eslint-disable-line
        } catch (err) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: 'Stream error' })}\n\n`))
          controller.close()
        }
      },
    })

    return new NextResponse(readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })

  } catch (error) {
    console.error('[AI Copilot]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
