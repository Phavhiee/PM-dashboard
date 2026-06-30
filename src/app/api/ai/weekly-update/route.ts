// src/app/api/ai/weekly-update/route.ts
// Generates a structured weekly executive update by:
//   1. Fetching a comprehensive data snapshot for the week
//   2. Saving the raw snapshot to weekly_executive_updates BEFORE the AI call
//   3. Streaming the AI-generated report back to the client
//
// Security: ANTHROPIC_API_KEY is server-side only. Session validated. Rate-limited.

import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@/lib/supabase/server'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Rate limit
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: rateLimit } = await (supabase.rpc as any)('check_ai_rate_limit', { p_user_id: user.id })
    if (rateLimit && !(rateLimit as any).allowed) {
      const wait = (rateLimit as any).seconds_until_reset ?? 60
      return NextResponse.json({ error: `Rate limited. Wait ${wait}s.` }, { status: 429 })
    }

    const { weekStartDate, weekEndDate, existingUpdateId } = await request.json()
    if (!weekStartDate || !weekEndDate) {
      return NextResponse.json({ error: 'weekStartDate and weekEndDate are required' }, { status: 400 })
    }

    // Fetch comprehensive week data snapshot
    const [
      projectsRes, tasksRes, ticketsRes, risksRes,
      milestonesRes, releasesRes, decisionsRes, productsRes,
    ] = await Promise.all([
      supabase.from('projects').select('name, status, completion_percentage, priority, end_date').order('status') as any,
      supabase.from('tasks').select('status, due_date, priority').filter('updated_at', 'gte', weekStartDate).filter('updated_at', 'lte', weekEndDate + 'T23:59:59Z') as any,
      supabase.from('tickets').select('status, priority, sla_breached, type').filter('updated_at', 'gte', weekStartDate).filter('updated_at', 'lte', weekEndDate + 'T23:59:59Z') as any,
      supabase.from('risks').select('title, severity, status, category').not('status', 'in', '("closed","accepted")').order('severity', { ascending: false }).limit(10) as any,
      supabase.from('project_milestones').select('name, due_date, status, projects:project_id(name)').gte('due_date', weekStartDate).lte('due_date', weekEndDate) as any,
      supabase.from('releases').select('name, version, status, environment, planned_date, products:product_id(name)').filter('planned_date', 'gte', weekStartDate).filter('planned_date', 'lte', weekEndDate) as any,
      supabase.from('decisions').select('title, decision_date, impact, reason').gte('decision_date', weekStartDate).lte('decision_date', weekEndDate) as any,
      supabase.from('products').select('name, status, health_status') as any,
    ])

    const projects   = (projectsRes.data   ?? []) as any[]
    const tasks      = (tasksRes.data      ?? []) as any[]
    const tickets    = (ticketsRes.data    ?? []) as any[]
    const risks      = (risksRes.data      ?? []) as any[]
    const milestones = (milestonesRes.data ?? []) as any[]
    const releases   = (releasesRes.data   ?? []) as any[]
    const decisions  = (decisionsRes.data  ?? []) as any[]
    const products   = (productsRes.data   ?? []) as any[]

    // Build the data snapshot object (saved to DB)
    const snapshot = {
      week_start: weekStartDate,
      week_end: weekEndDate,
      generated_at: new Date().toISOString(),
      products: {
        total: products.length,
        healthy: products.filter((p: any) => p.health_status === 'healthy').length,
        at_risk: products.filter((p: any) => p.health_status === 'at_risk').length,
        critical: products.filter((p: any) => p.health_status === 'critical').length,
      },
      projects: {
        total: projects.length,
        active: projects.filter((p: any) => p.status === 'active').length,
        at_risk: projects.filter((p: any) => p.status === 'at_risk').length,
        delayed: projects.filter((p: any) => p.status === 'delayed').length,
        completed: projects.filter((p: any) => p.status === 'completed').length,
        list: projects.map((p: any) => ({ name: p.name, status: p.status, completion: p.completion_percentage })),
      },
      tasks: {
        updated_this_week: tasks.length,
        completed: tasks.filter((t: any) => t.status === 'done').length,
        overdue: tasks.filter((t: any) => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done').length,
      },
      tickets: {
        updated_this_week: tickets.length,
        resolved: tickets.filter((t: any) => ['resolved','closed'].includes(t.status)).length,
        sla_breached: tickets.filter((t: any) => t.sla_breached).length,
        critical_open: tickets.filter((t: any) => t.priority === 'critical' && ['open','in_progress'].includes(t.status)).length,
      },
      risks: {
        open: risks.length,
        critical: risks.filter((r: any) => (r.severity ?? 0) >= 20).length,
        top_risks: risks.slice(0, 5).map((r: any) => ({ title: r.title, severity: r.severity, category: r.category })),
      },
      milestones: {
        this_week: milestones.map((m: any) => ({
          name: m.name, status: m.status,
          project: Array.isArray(m.projects) ? (m.projects[0]?.name ?? null) : (m.projects?.name ?? null),
        })),
      },
      releases: releases.map((r: any) => ({
        name: r.name, version: r.version, status: r.status, environment: r.environment,
        product: Array.isArray(r.products) ? (r.products[0]?.name ?? null) : (r.products?.name ?? null),
      })),
      decisions: decisions.map((d: any) => ({ title: d.title, impact: d.impact, reason: d.reason })),
    }

    // Save/update the weekly_executive_updates record BEFORE the AI call
    let updateId = existingUpdateId
    if (!updateId) {
      const title = `Weekly Update — ${new Date(weekStartDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })} to ${new Date(weekEndDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: newUpdate } = await (supabase.from as any)('weekly_executive_updates').insert({
        week_start_date: weekStartDate,
        week_end_date: weekEndDate,
        title,
        data_snapshot: snapshot,
        author_id: user.id,
        status: 'draft',
      }).select('id').single()
      updateId = newUpdate?.id
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase.from as any)('weekly_executive_updates').update({ data_snapshot: snapshot }).eq('id', updateId)
    }

    // Build the detailed prompt
    const prompt = `Generate a professional Weekly Executive Update for the week of ${weekStartDate} to ${weekEndDate}.

LIVE DATA SNAPSHOT:
${JSON.stringify(snapshot, null, 2)}

Write a comprehensive weekly executive update in Markdown with these exact sections:

# Weekly Executive Update
**Week of ${weekStartDate} — ${weekEndDate}**

## 📊 Portfolio Health Summary
[Overall health narrative + key metrics]

## ✅ Wins This Week
[What went well — completed tasks, milestones reached, releases deployed]

## ⚠️ Risks & Issues
[Active risks, SLA breaches, at-risk/delayed projects — what needs attention]

## 🔑 Decisions Required
[Anything the leadership team needs to decide or approve]

## 👀 Next Week Preview
[What to expect next week — planned releases, upcoming milestones, key events]

---
*Generated by PM Command Center · ${new Date().toLocaleDateString()}*

Be specific, data-driven, and use the exact numbers from the snapshot. Write in a confident executive tone.`

    // Stream from Claude
    const stream = await anthropic.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: 'You are an expert PM communications specialist who writes clear, executive-level weekly updates. Always use Markdown formatting.',
      messages: [{ role: 'user', content: prompt }],
    })

    let fullResponse = ''
    const encoder = new TextEncoder()

    const readable = new ReadableStream({
      async start(controller) {
        try {
          // First, send the update ID so client can track it
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ updateId })}\n\n`))

          for await (const event of stream) {
            if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
              fullResponse += event.delta.text
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`))
            }
          }

          // Save generated content to DB
          if (updateId) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            await (supabase.from as any)('weekly_executive_updates').update({
              generated_content: fullResponse,
              edited_content: fullResponse,
            }).eq('id', updateId)
          }

          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true, updateId })}\n\n`))
          controller.close()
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
    console.error('[AI Weekly Update]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
