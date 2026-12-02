import type { Model } from './assistant'

const topics = [/wi-?fi|públic/i, /vpn/i, /contraseña/i, /móvil/i, /préstamo/i, /perdido|pérdida/i]

export const demoModel: Model = {
  async embed(inputs) {
    return inputs.map(input => topics.map(pattern => Number(pattern.test(input))))
  },
  async decide(question, sections) {
    const target = sections.find(section => section.id === 'vpn-wifi')
    if (/vpn/i.test(question) && /wi-?fi|públic/i.test(question) && target) {
      return { kind: 'answer', text: target.body, citationIds: [target.id] }
    }
    if (question.trim().split(/\s+/).length < 4) {
      return { kind: 'clarify', text: '¿Qué estabas intentando hacer y qué ocurrió?' }
    }
    return { kind: 'ticket', draft: {
      summary: question.slice(0, 240), category: /impresora|portátil/i.test(question) ? 'equipos' : 'otros',
      missing: ['Hora aproximada de la incidencia', 'Mensaje de error, si aparece'],
    } }
  },
}
