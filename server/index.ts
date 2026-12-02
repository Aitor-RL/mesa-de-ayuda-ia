import { mkdir } from 'node:fs/promises'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { createAssistant, loadManual, ollamaModel } from './assistant'
import { createApp } from './app'
import { demoModel } from './demo'

const demo = process.env.DEMO_MODE === '1' || process.argv.includes('--demo')
const data = new URL('../data/', import.meta.url)
if (!demo) await mkdir(data, { recursive: true })
const db = new DatabaseSync(demo ? ':memory:' : fileURLToPath(new URL('tickets.sqlite', data)))
const sections = await loadManual()
if (!sections.length) throw new Error('El manual está vacío')
const app = createApp(createAssistant(demo ? demoModel : ollamaModel(), sections), db, demo)
app.use(express.static(fileURLToPath(new URL('../dist/', import.meta.url))))
const port = Number(process.env.PORT ?? 3000)
app.listen(port, '127.0.0.1', () => {
  console.log('Mesa de Ayuda IA disponible en http://127.0.0.1:' + port)
})
