import type { Draft } from '../server/assistant'
import type { Section } from './manual'

export function answerFrom(section: Section) {
  return { kind: 'answer' as const, text: section.body, citationIds: [section.id] }
}

export function clarify() {
  return { kind: 'clarify' as const, text: '¿Qué equipo o servicio usabas y qué ocurrió?' }
}

const pendingInfo = {
  vpn: ['Hora de la incidencia', 'Código de error de la VPN, si aparece'],
  equipos: ['Modelo o identificador del equipo', 'Desde cuándo ocurre'],
  accesos: ['Servicio afectado', 'Mensaje de error, sin contraseñas ni códigos de acceso'],
  otros: ['Hora aproximada de la incidencia', 'Mensaje de error, si aparece'],
}

export function prepareTicket(question: string, category: Draft['category']) {
  const summary = question.trim().replace(/\s+/g, ' ')
  return {
    kind: 'ticket' as const,
    draft: {
      summary: summary.length > 240 ? summary.slice(0, 239) + '…' : summary,
      category,
      missing: pendingInfo[category],
    },
  }
}
