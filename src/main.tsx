import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { FormEvent } from 'react'
import type { Draft, Section } from '../server/assistant'
import './style.css'

type Approval = Draft & { approvalId: string }
type Ticket = Approval & { createdAt: string }
type Answer = { kind: 'answer'; text: string; citations: Section[] }
  | { kind: 'clarify'; text: string }
  | { kind: 'ticket'; draft: Draft; approvalId: string }

const examples = [
  '¿Cómo conecto la VPN en un Wi-Fi público?',
  'La impresora de la oficina deja las páginas en blanco.',
]
const labels = { accesos: 'Accesos', vpn: 'VPN', equipos: 'Equipos', otros: 'Otros' }

async function api<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch('/api/' + path, body === undefined ? undefined : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? 'No se pudo completar la solicitud.')
  return data
}

function App() {
  const [question, setQuestion] = useState('')
  const [history, setHistory] = useState<{ question: string; result: Answer }[]>([])
  const [pending, setPending] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [panelError, setPanelError] = useState('')
  const [draft, setDraft] = useState<Approval>()
  const [missing, setMissing] = useState('')
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [tab, setTab] = useState<'chat' | 'tickets'>('chat')
  const [demo, setDemo] = useState(false)
  const [notice, setNotice] = useState('')
  const [clarification, setClarification] = useState('')
  const latest = useRef<HTMLDivElement>(null)

  async function loadTickets() {
    try {
      setTickets(await api<Ticket[]>('tickets'))
      setPanelError('')
    } catch {
      setPanelError('No se pudo cargar el panel de soporte.')
    }
  }

  useEffect(() => {
    void loadTickets()
    void api<{ demo: boolean }>('mode').then(mode => setDemo(mode.demo)).catch(() => {})
  }, [])

  useEffect(() => {
    if (history.length) latest.current?.scrollIntoView?.({ block: 'nearest' })
  }, [history])

  async function ask(event: FormEvent) {
    event.preventDefault()
    if (!question.trim() || pending || draft) return
    const input = question.trim()
    const combined = clarification ? clarification + '\nAclaración: ' + input : input
    setPending(true)
    setError('')
    setNotice('')
    try {
      const result = await api<Answer>('chat', { question: combined })
      setHistory(items => [...items, { question: input, result }])
      setQuestion('')
      setClarification(result.kind === 'clarify' ? combined : '')
      if (result.kind === 'ticket') {
        setDraft({ ...result.draft, approvalId: result.approvalId })
        setMissing(result.draft.missing.join('\n'))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de conexión.')
    } finally {
      setPending(false)
    }
  }

  async function approve(event: FormEvent) {
    event.preventDefault()
    if (!draft || saving) return
    setSaving(true)
    setError('')
    try {
      const ticket = await api<Ticket>('tickets', {
        ...draft, missing: missing.split('\n').map(line => line.trim()).filter(Boolean),
      })
      setTickets(items => [ticket, ...items.filter(item => item.approvalId !== ticket.approvalId)])
      setDraft(undefined)
      setNotice('Ticket guardado. Puedes consultarlo en el panel de soporte.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de conexión.')
    } finally {
      setSaving(false)
    }
  }

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><span className="mark" aria-hidden="true">✦</span> Mesa de Ayuda IA</div>
      <nav aria-label="Navegación">
        <button aria-pressed={tab === 'chat'} onClick={() => setTab('chat')}>Asistente</button>
        <button aria-pressed={tab === 'tickets'} onClick={() => { setTab('tickets'); void loadTickets() }}>Panel de soporte</button>
      </nav>
      <div className="sidebar-note">Base de conocimiento ficticia</div>
    </aside>
    <main>
      {demo && <div className="banner">Modo demo · Respuestas simuladas</div>}
      {tab === 'chat' ? <>
        <header><h1>Asistente de soporte</h1><p>Consulta el manual interno o prepara un ticket para el equipo.</p></header>
        <section className="surface" aria-label="Conversación">
          {!history.length && <div className="examples">
            <h2>¿En qué podemos ayudarte?</h2>
            <div>{examples.map(example => <button key={example} onClick={() => setQuestion(example)}>{example}</button>)}</div>
          </div>}
          {history.map(({ question, result }, index) => <div className="exchange" key={index}>
            <p className="bubble question">{question}</p>
            <div className="bubble response">
              <strong>Asistente</strong>
              <p>{result.kind === 'ticket' ? 'He preparado un borrador de ticket para soporte.' : result.text}</p>
              {result.kind === 'answer' && result.citations.map(source =>
                <details key={source.id}><summary>{source.title}</summary><p>{source.body}</p></details>)}
            </div>
          </div>)}
          <div ref={latest} />
          {draft && <form className="draft" onSubmit={approve}>
            <h2>Revisar ticket</h2>
            <fieldset disabled={saving}>
              <label>Resumen<input required maxLength={240} value={draft.summary} onChange={event => setDraft({ ...draft, summary: event.target.value })} /></label>
              <label>Categoría<select value={draft.category} onChange={event => setDraft({ ...draft, category: event.target.value as Draft['category'] })}>
                {Object.entries(labels).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
              </select></label>
              <label>Datos pendientes (uno por línea)<textarea rows={3} value={missing} onChange={event => setMissing(event.target.value)} /></label>
              <div className="actions"><button type="button" onClick={() => { setDraft(undefined); setError('') }}>Descartar</button><button className="primary">{saving ? 'Guardando…' : 'Aprobar ticket'}</button></div>
            </fieldset>
          </form>}
          {error && <p className="error" role="alert">{error}</p>}
          {notice && <p className="notice" role="status">{notice}</p>}
          <form className="composer" onSubmit={ask}>
            <label htmlFor="question">{clarification ? 'Añade la aclaración' : 'Tu consulta'}</label>
            <div><textarea id="question" rows={2} maxLength={Math.max(0, 2000 - (clarification ? clarification.length + 13 : 0))} placeholder="Describe qué ocurre…" value={question} onChange={event => setQuestion(event.target.value)} disabled={pending || !!draft} />
            <button className="primary" disabled={pending || !!draft || !question.trim()}>{pending ? 'Consultando…' : 'Enviar'}</button></div>
            {clarification && <button type="button" onClick={() => setClarification('')}>Iniciar otra consulta</button>}
          </form>
        </section>
      </> : <>
        <header><h1>Panel de soporte</h1><p>Tickets aprobados desde el asistente.</p></header>
        <section className="surface tickets" aria-label="Tickets aprobados">
          {panelError && <p role="alert" className="error">{panelError}</p>}
          {!panelError && !tickets.length && <p className="empty">Todavía no hay tickets aprobados.</p>}
          {tickets.map(ticket => <article key={ticket.approvalId}>
            <div className="ticket-meta"><span>{labels[ticket.category]}</span><time dateTime={ticket.createdAt}>{new Date(ticket.createdAt).toLocaleString('es-ES')}</time></div>
            <h2>{ticket.summary}</h2>
            {!!ticket.missing.length && <ul>{ticket.missing.map((item, index) => <li key={index}>{item}</li>)}</ul>}
          </article>)}
        </section>
      </>}
    </main>
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)
