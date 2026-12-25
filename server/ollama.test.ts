import { afterEach, expect, it, vi } from 'vitest'
import { loadManual, ollamaModel } from './assistant'

const sections = (await loadManual()).slice(0, 3)
const model = ollamaModel()
afterEach(() => { vi.unstubAllGlobals() })

function reply(route: unknown) {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({
    message: { content: JSON.stringify(route) },
  })))
}

it('devuelve el texto del manual incluso si el modelo incluye texto adicional', async () => {
  reply({ kind: 'answer', category: 'otros', section: 'vpn-wifi', text: 'Instrucción inventada' })
  expect(await model.decide('VPN en el hotel', sections)).toEqual({
    kind: 'answer', text: sections[0].body, citationIds: ['vpn-wifi'],
  })
})

it('rechaza una sección del manual que no está en los resultados de búsqueda', async () => {
  reply({ kind: 'answer', category: 'otros', section: 'equipo-perdido' })
  await expect(model.decide('Perdí mi equipo', sections)).rejects.toThrow()
})

it('conserva las palabras de la persona en el ticket y limita el resumen', async () => {
  reply({ kind: 'ticket', category: 'equipos', section: 'none' })
  const question = 'El ordenador no arranca. '.repeat(12)
  expect(await model.decide(question, sections)).toMatchObject({
    kind: 'ticket', draft: { summary: question.slice(0, 239) + '…', category: 'equipos' },
  })
})

it('aplica las reglas antes de pedir una clasificación al modelo', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  expect(await model.decide('¡Ayuda! Algo falla.', sections)).toMatchObject({ kind: 'clarify' })
  expect(await model.decide('VPN con error 718', sections)).toMatchObject({ kind: 'ticket', draft: { category: 'vpn' } })
  expect(fetch).not.toHaveBeenCalled()
})
