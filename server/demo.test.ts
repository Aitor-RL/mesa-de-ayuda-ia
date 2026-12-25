import { expect, it } from 'vitest'
import cases from '../scripts/cases.json'
import { createAssistant, loadManual } from './assistant'
import { demoModel } from './demo'

const sections = await loadManual()
const local = createAssistant(demoModel, sections)

it.each(cases)('demo pública y local · $question', async test => {
  const browser = await demoModel.decide(test.question, sections)
  const api = await local(test.question)
  expect(browser.kind).toBe(test.kind)
  expect(api.kind).toBe(test.kind)
  if (test.kind === 'answer') {
    const section = sections.find(item => item.id === test.section)!
    expect(browser).toMatchObject({ text: section.body, citationIds: [test.section] })
    expect(api).toMatchObject({ text: section.body, citations: [section] })
  } else if (test.kind === 'ticket') {
    expect(browser).toMatchObject({ draft: { summary: test.question, category: test.category } })
    expect(api).toEqual(browser)
  }
})

it('tiene en cuenta una aclaración sin tildes', async () => {
  expect(await local('No funciona.\nAclaración: Olvide mi contrasena')).toMatchObject({
    kind: 'answer', citations: [{ id: 'acceso-clave' }],
  })
})

it('deriva errores concretos sin interpretar códigos desconocidos', async () => {
  expect(await local('La VPN da el error E-528')).toMatchObject({
    kind: 'ticket', draft: { category: 'vpn' },
  })
})
