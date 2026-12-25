import { readFile } from 'node:fs/promises'
import { createAssistant, defaultModel, embeddingModel, loadManual, ollamaModel } from '../server/assistant'

type Case = { question: string } & (
  { kind: 'answer'; section: string; expected: string } |
  { kind: 'ticket'; category: string } |
  { kind: 'clarify' }
)

const cases: Case[] = JSON.parse(await readFile(new URL('cases.json', import.meta.url), 'utf8'))
const model = process.env.OLLAMA_MODEL ?? defaultModel
const assistant = createAssistant(ollamaModel(), await loadManual())
const totals = { answer: { pass: 0, total: 0 }, ticket: { pass: 0, total: 0 }, clarify: { pass: 0, total: 0 } }
const latencies: number[] = []
for (const test of cases) {
  const started = performance.now()
  let result
  let error
  try {
    result = await assistant(test.question)
  } catch (issue) {
    error = issue instanceof Error ? issue.message : String(issue)
  }
  const elapsedMs = Math.round(performance.now() - started)
  latencies.push(elapsedMs)
  const pass = result?.kind === test.kind && (
    test.kind === 'answer' ? result.kind === 'answer' && result.citations.some(source => source.id === test.section)
      : test.kind === 'ticket' ? result.kind === 'ticket' && result.draft.category === test.category
        : true
  )
  totals[test.kind].total++
  if (pass) totals[test.kind].pass++
  console.log(JSON.stringify({ test, result, error, pass, elapsedMs }))
}
latencies.sort((a, b) => a - b)
console.log(JSON.stringify({
  model, embeddingModel, totals,
  latencyMs: { p50: latencies[Math.ceil(latencies.length * .5) - 1], p95: latencies[Math.ceil(latencies.length * .95) - 1] },
  review: 'Revisar manualmente si cada respuesta coincide con expected y está respaldada por sus citas.',
}))
if (totals.answer.pass < 10 || totals.ticket.pass < 7 || totals.clarify.pass < 3) process.exitCode = 1
