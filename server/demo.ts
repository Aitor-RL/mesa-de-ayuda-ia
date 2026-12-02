import type { Draft, Model, Section } from './assistant'

const examples = [
  { id: 'vpn-wifi', keywords: /vpn.*(?:wi-?fi|públic|hotel)|(?:wi-?fi|públic|hotel).*vpn/ },
  { id: 'vpn-error', keywords: /vpn.*(?:estado|servicio)|estado.*vpn/ },
  { id: 'acceso-clave', keywords: /contraseñ.*(?:olvid|recuper|restablec)|(?:olvid|recuper|restablec).*contraseñ/ },
  { id: 'equipo-prestamo', keywords: /préstamo|portátil.*prestad/ },
] as const

type Decision =
  | { kind: 'answer'; text: string; citationIds: string[] }
  | { kind: 'clarify'; text: string }
  | { kind: 'ticket'; draft: Draft }

export const demoModel = {
  async embed(inputs: string[]) {
    return inputs.map(input => examples.map(({ keywords }) => Number(keywords.test(input.toLowerCase()))))
  },
  async decide(question: string, sections: Section[]): Promise<Decision> {
    const normalized = question.toLowerCase()
    const match = examples.find(item => item.keywords.test(normalized))
    const target = sections.find(section => section.id === match?.id)
    if (target) return { kind: 'answer', text: target.body, citationIds: [target.id] }
    if (question.trim().split(/\s+/).length < 4) {
      return { kind: 'clarify', text: '¿Qué estabas intentando hacer y qué ocurrió?' }
    }
    const category = /vpn/i.test(question) ? 'vpn'
      : /impresora|portátil|monitor|teclado/i.test(question) ? 'equipos'
        : /contraseña|cuenta|autenticación/i.test(question) ? 'accesos' : 'otros'
    return { kind: 'ticket', draft: {
      summary: question.slice(0, 240), category,
      missing: ['Hora aproximada de la incidencia', 'Mensaje de error, si aparece'],
    } }
  },
} satisfies Model
