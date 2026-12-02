import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import express from 'express'
import { z } from 'zod'
import { createAssistant, draftSchema } from './assistant'

const questionSchema = z.object({ question: z.string().trim().min(1).max(2000) })
const approvalSchema = draftSchema.extend({ approvalId: z.uuid() })
type Ticket = z.infer<typeof approvalSchema> & { createdAt: string }
type TicketRow = Omit<Ticket, 'missing'> & { missing: string }

export function createApp(assistant: ReturnType<typeof createAssistant>, db: DatabaseSync, demo = false) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tickets (
      approvalId TEXT PRIMARY KEY NOT NULL,
      summary TEXT NOT NULL,
      category TEXT NOT NULL,
      missing TEXT NOT NULL,
      createdAt TEXT NOT NULL
    )
  `)
  const app = express()
  app.disable('x-powered-by')
  app.use('/api', express.json({ limit: '16kb' }))
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  app.get('/api/mode', (_req, res) => res.json({ demo }))

  app.post('/api/chat', async (req, res) => {
    const input = questionSchema.safeParse(req.body)
    if (!input.success) return res.status(400).json({ error: 'Escribe una consulta de entre 1 y 2000 caracteres.' })
    try {
      const result = await assistant(input.data.question)
      return res.json(result.kind === 'ticket' ? { ...result, approvalId: randomUUID() } : result)
    } catch (error) {
      console.error('Error procesando la consulta:', error instanceof Error ? error.message.split('\n')[0] : 'Error')
      return res.status(503).json({ error: 'No se pudo responder. Comprueba Ollama y vuelve a intentarlo.' })
    }
  })

  app.get('/api/tickets', (_req, res) => {
    const rows = db.prepare('SELECT * FROM tickets ORDER BY createdAt DESC, approvalId').all() as TicketRow[]
    res.json(rows.map(readTicket))
  })

  app.post('/api/tickets', (req, res) => {
    const input = approvalSchema.safeParse(req.body)
    if (!input.success) return res.status(400).json({ error: 'Revisa los datos del borrador.' })
    const { approvalId, summary, category, missing } = input.data
    const insert = db.prepare(`
      INSERT INTO tickets (approvalId, summary, category, missing, createdAt)
      VALUES (?, ?, ?, ?, ?) ON CONFLICT(approvalId) DO NOTHING
    `).run(approvalId, summary, category, JSON.stringify(missing), new Date().toISOString())
    const ticket = db.prepare('SELECT * FROM tickets WHERE approvalId = ?').get(approvalId) as TicketRow
    return res.status(insert.changes ? 201 : 200).json(readTicket(ticket))
  })
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Ruta desconocida.' }))
  app.use('/api', ((error, _req, res, _next) => {
    const status = error.status === 413 ? 413 : error.status === 400 ? 400 : 500
    res.status(status).json({ error: status === 500 ? 'Ha ocurrido un error interno.' : 'La solicitud no es válida.' })
  }) as express.ErrorRequestHandler)
  return app
}

function readTicket(row: TicketRow): Ticket {
  return { ...row, missing: JSON.parse(row.missing) }
}
