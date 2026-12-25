import type { Model, Section } from './assistant'
import { answerFrom, clarify, prepareTicket } from '../shared/decisions'
import { categoryOf, normalize, triage } from '../shared/triage'

const topics = [
  { id: 'vpn-wifi', terms: [/vpn|portal/, /wi[ -]?fi|publica?|hotel/] },
  { id: 'vpn-error', terms: [/vpn/, /estado|servicio|error|no (?:se )?conecta|reinici|caid/] },
  { id: 'acceso-clave', terms: [/contrasena|\bclave\b/, /olvid|recuper|restablec|reset/] },
  { id: 'acceso-mfa', terms: [/autentic|metodos? de acceso|\bmfa\b|doble factor/, /movil|telefono|cambi|perd|nuevo|anadir|quit/] },
  { id: 'equipo-perdido', terms: [/portatil|equipo|ordenador/, /perd(?:i|er)|extravi|robaron|robado/] },
  { id: 'equipo-prestamo', terms: [/portatil|equipo|ordenador/, /presta/] },
] as const

function matchTopic(input: string) {
  return topics.find(topic => topic.terms.every(term => term.test(input)))
}

export const demoModel = {
  async embed(inputs: string[]) {
    return inputs.map(input => {
      const match = matchTopic(normalize(input))
      return topics.map(topic => Number(topic === match))
    })
  },
  async decide(question: string, sections: Section[]) {
    const decision = triage(question)
    if (decision) return decision
    const normalized = normalize(question)
    const match = matchTopic(normalized)
    const target = sections.find(section => section.id === match?.id)
    if (target) return answerFrom(target)
    const category = categoryOf(normalized)
    const details = normalized.split('aclaracion:').at(-1)!.trim()
    if (details.split(' ').length < (category === 'otros' ? 4 : 2)) {
      return clarify()
    }
    return prepareTicket(question, category)
  },
} satisfies Model
