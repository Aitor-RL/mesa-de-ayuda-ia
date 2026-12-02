/// <reference types="vite/client" />
import type { Draft, Section } from '../server/assistant'
import { demoModel } from '../server/demo'
import { parseManual } from '../shared/manual'
import manual from '../manual/soporte.md?raw'

export type Approval = Draft & { approvalId: string }
export type Ticket = Approval & { createdAt: string }
export type Answer = { kind: 'answer'; text: string; citations: Section[] }
  | { kind: 'clarify'; text: string }
  | { kind: 'ticket'; draft: Draft; approvalId: string }

export const publicDemo = import.meta.env.MODE === 'public-demo'

async function request<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch('/api/' + path, body === undefined ? undefined : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? 'No se pudo completar la solicitud.')
  return data
}

const sections = publicDemo ? parseManual(manual) : []
const tickets = new Map<string, Ticket>()
const publicTransport = {
  async mode() { return { demo: true } },
  async list() { return [...tickets.values()].reverse() },
  async ask(question: string): Promise<Answer> {
    const decision = await demoModel.decide(question, sections)
    if (decision.kind === 'answer') {
      return { kind: 'answer', text: decision.text, citations: sections.filter(section => decision.citationIds.includes(section.id)) }
    }
    if (decision.kind === 'clarify') return decision
    return { ...decision, approvalId: crypto.randomUUID() }
  },
  async approve(approval: Approval): Promise<Ticket> {
    const summary = approval.summary.trim()
    if (!summary || approval.missing.length > 5 || approval.missing.some(line => line.length > 160)) {
      throw new Error('Escribe un resumen y hasta cinco datos pendientes de 160 caracteres cada uno.')
    }
    const existing = tickets.get(approval.approvalId)
    if (existing) return existing
    const ticket = { ...approval, summary, createdAt: new Date().toISOString() }
    tickets.set(ticket.approvalId, ticket)
    return ticket
  },
}

export const transport = publicDemo ? publicTransport : {
  mode: () => request<{ demo: boolean }>('mode'),
  list: () => request<Ticket[]>('tickets'),
  ask: (question: string) => request<Answer>('chat', { question }),
  approve: (approval: Approval) => request<Ticket>('tickets', approval),
}
