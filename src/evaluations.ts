import baseline from '../docs/evaluation-qwen-7b.jsonl?raw'
import hybrid from '../docs/evaluation-hybrid.jsonl?raw'
import type { Answer } from './transport'

export type Run = {
  test: { question: string; expected?: string; category?: string; section?: string; kind: Answer['kind'] }
  result: Exclude<Answer, { kind: 'ticket' }> | Omit<Extract<Answer, { kind: 'ticket' }>, 'approvalId'>
  pass: boolean
  elapsedMs: number
}

function readLog(log: string): Run[] {
  // La última línea de cada registro es el resumen de la ejecución.
  return log.trim().split(/\r?\n/).slice(0, -1).map(line => JSON.parse(line))
}

export const before = readLog(baseline)
export const after = readLog(hybrid)
const originals = new Map(before.map(row => [row.test.question, row]))
export const comparisons = after.map(current => {
  const original = originals.get(current.test.question)
  if (!original) throw new Error('Falta el caso original en la evaluación')
  return { original, current }
})

export const highlights = [
  { label: 'Error X912', match: 'X912', note: 'El manual no define X912. La primera versión inventó un diagnóstico. Ahora el asistente conserva la consulta y prepara un ticket de VPN para revisión.' },
  { label: 'Wi-Fi público', match: 'No aparece el portal', note: 'Las dos versiones citaron la sección correcta. Solo la segunda explicó cómo recuperar el portal. Este fallo apareció al revisar el texto a mano.' },
  { label: 'Sin contexto', match: 'No funciona.', note: 'La primera versión supuso que fallaba la VPN. Ahora el asistente pregunta por el equipo o servicio antes de buscar una solución.' },
  { label: 'Caso pendiente', match: 'buzón compartido', note: 'Las dos versiones pidieron más datos. El problema ya estaba descrito y debía pasar a soporte. Este caso sigue pendiente en la versión local.' },
].map(item => ({ ...item, index: comparisons.findIndex(row => row.current.test.question.includes(item.match)) }))
