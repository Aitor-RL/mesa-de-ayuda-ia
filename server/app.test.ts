import type { AddressInfo } from 'node:net'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, expect, it } from 'vitest'
import { createApp } from './app'
import { createAssistant, loadManual } from './assistant'
import type { Model } from './assistant'
import { demoModel } from './demo'

const cleanup: Array<() => Promise<void>> = []
afterEach(async () => {
  for (const close of cleanup.splice(0)) await close()
})

async function start(model: Model = demoModel) {
  const db = new DatabaseSync(':memory:')
  const app = createApp(createAssistant(model, await loadManual()), db)
  const server = app.listen(0, '127.0.0.1')
  cleanup.push(async () => {
    await new Promise<void>((resolve, reject) => server.close(err => err ? reject(err) : resolve()))
    db.close()
  })
  await new Promise<void>((resolve, reject) => server.once('listening', resolve).once('error', reject))
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/'
  return (path: string, value?: unknown) => fetch(base + path, value === undefined ? undefined : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value),
  })
}

it('devuelve una cita que existe en el manual', async () => {
  const api = await start()
  const response = await api('chat', { question: '¿Cómo uso la VPN en un Wi-Fi público?' })
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({ kind: 'answer', citations: [{ id: 'vpn-wifi' }] })
})

it('rechaza referencias que no fueron recuperadas', async () => {
  const model: Model = { ...demoModel, async decide() {
    return { kind: 'answer', text: 'Una respuesta', citationIds: ['inventada'] }
  } }
  const api = await start(model)
  expect((await api('chat', { question: '¿Cómo uso la VPN?' })).status).toBe(503)
})

it('permite reintentar después de un error al indexar', async () => {
  let failed = false
  const model: Model = { ...demoModel, async embed(inputs) {
    if (inputs.length > 1 && !failed) {
      failed = true
      throw new Error('Ollama no disponible')
    }
    return demoModel.embed(inputs)
  } }
  const api = await start(model)
  const question = { question: '¿Cómo uso la VPN en un Wi-Fi público?' }
  expect((await api('chat', question)).status).toBe(503)
  expect((await api('chat', question)).status).toBe(200)
})

it('guarda el borrador editado una sola vez cuando se aprueba dos veces', async () => {
  const api = await start()
  const response = await api('chat', { question: 'La impresora deja las páginas en blanco.' })
  const { kind, draft, approvalId } = await response.json()
  expect(kind).toBe('ticket')
  expect(await (await api('tickets')).json()).toEqual([])
  const approval = { ...draft, approvalId, summary: 'Impresora de recepción' }
  const attempts = await Promise.all([api('tickets', approval), api('tickets', approval)])
  expect(attempts.map(item => item.status).sort()).toEqual([200, 201])
  expect(await (await api('tickets')).json()).toMatchObject([{ approvalId, summary: approval.summary }])
})

it('devuelve aclaración cuando faltan detalles y rechaza consultas vacías', async () => {
  const api = await start()
  expect(await (await api('chat', { question: 'No funciona.' })).json()).toMatchObject({ kind: 'clarify' })
  expect((await api('chat', { question: '  ' })).status).toBe(400)
})
