import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { FormEvent } from 'react'
import type { Draft } from '../server/assistant'
import { publicDemo, transport } from './transport'
import type { Answer, Approval, Ticket } from './transport'
import { Architecture } from './architecture'
import { Project } from './project'
import { highlights } from './evaluations'
import { Manual } from './manual'
import { prepareTicket } from '../shared/decisions'
import './style.css'

const examples = [
  { title: 'Consulta con fuente', text: '¿Cómo conecto la VPN en un Wi-Fi público?', icon: '▤' },
  { title: 'Derivación a soporte', text: 'La impresora de la oficina deja las páginas en blanco.', icon: '▣' },
  { title: 'Pide aclaración', text: 'No funciona.', icon: '?' },
]
const labels = { accesos: 'Accesos', vpn: 'VPN', equipos: 'Equipos', otros: 'Otros' }
const views = { chat: 'asistente', tickets: 'soporte', project: 'proyecto', about: 'arquitectura' }
type View = keyof typeof views

function currentView(): View {
  return (Object.keys(views) as View[]).find(view => '#' + views[view] === location.hash) ?? 'chat'
}

function App() {
  const [question, setQuestion] = useState('')
  const [history, setHistory] = useState<{ question: string; combined: string; result: Answer }[]>([])
  const [pending, setPending] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [panelError, setPanelError] = useState('')
  const [draft, setDraft] = useState<Approval>()
  const [missing, setMissing] = useState('')
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [tab, setTab] = useState(currentView)
  const [selected, setSelected] = useState(highlights[0].index)
  const [demo, setDemo] = useState(publicDemo)
  const [notice, setNotice] = useState('')
  const [clarification, setClarification] = useState('')
  const [manual, setManual] = useState<string>()
  const remaining = Math.max(0, 2000 - (clarification ? clarification.length + '\nAclaración: '.length : 0))
  const latest = useRef<HTMLDivElement>(null)
  const composer = useRef<HTMLTextAreaElement>(null)

  function navigate(view: View) {
    location.hash = views[view]
    setTab(view)
  }

  async function loadTickets() {
    try {
      setTickets(await transport.list())
      setPanelError('')
    } catch {
      setPanelError('No se pudo cargar el panel de soporte.')
    }
  }

  useEffect(() => {
    void loadTickets()
    void transport.mode().then(mode => setDemo(mode.demo)).catch(() => {})
    function syncTab() { setTab(currentView()) }
    window.addEventListener('hashchange', syncTab)
    return () => window.removeEventListener('hashchange', syncTab)
  }, [])

  useEffect(() => {
    if (history.length) latest.current?.scrollIntoView?.({ block: 'nearest' })
  }, [history, tab])

  function review(approval: Approval) {
    setDraft(approval)
    setMissing(approval.missing.join('\n'))
    setError('')
    setNotice('')
  }

  function escalate(input: string, section = '') {
    const category = section.startsWith('vpn-') ? 'vpn' : section.startsWith('acceso-') ? 'accesos'
      : section.startsWith('equipo-') ? 'equipos' : 'otros'
    review({ ...prepareTicket(input, category).draft, approvalId: crypto.randomUUID() })
  }

  async function ask(input: string, context: string) {
    const combined = context ? context + '\nAclaración: ' + input : input
    if (!input || combined.length > 2000 || pending || draft) return
    setPending(true)
    setError('')
    setNotice('')
    try {
      const result = await transport.ask(combined)
      setHistory(items => [...items, { question: input, combined, result }])
      setQuestion('')
      setClarification(result.kind === 'clarify' ? combined : '')
      if (result.kind === 'ticket') review({ ...result.draft, approvalId: result.approvalId })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de conexión.')
    } finally {
      setPending(false)
    }
  }

  const blocked = pending || !!draft || !!question.trim()
  function tryCase(input: string) {
    navigate('chat')
    if (blocked) return
    setQuestion(input)
    setClarification('')
    void ask(input, '')
  }

  async function approve(event: FormEvent) {
    event.preventDefault()
    if (!draft || saving) return
    setSaving(true)
    setError('')
    try {
      const ticket = await transport.approve({
        ...draft, missing: missing.split('\n').map(line => line.trim()).filter(Boolean),
      })
      setTickets(items => [ticket, ...items.filter(item => item.approvalId !== ticket.approvalId)])
      setDraft(undefined)
      setClarification('')
      setNotice('Ticket guardado.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de conexión.')
    } finally {
      setSaving(false)
    }
  }

  function chooseExample(text: string) {
    setClarification('')
    setQuestion(text)
    setError('')
    setNotice('')
    composer.current?.focus()
  }

  return <div className="shell">
    {manual !== undefined && <Manual selected={manual} onClose={() => setManual(undefined)} />}
    <header className="topbar">
      <button className="brand" onClick={() => navigate('chat')}><span className="mark" aria-hidden="true">✦</span> Mesa de Ayuda IA</button>
      <nav aria-label="Navegación">
        <button aria-pressed={tab === 'chat'} onClick={() => navigate('chat')}>Asistente</button>
        <button aria-pressed={tab === 'tickets'} onClick={() => { navigate('tickets'); void loadTickets() }}>Panel de soporte</button>
        <button aria-pressed={tab === 'project'} onClick={() => navigate('project')}>El proyecto</button>
        <button aria-pressed={tab === 'about'} onClick={() => navigate('about')}>Cómo funciona</button>
      </nav>
      <a className="code-link" href="https://github.com/Aitor-RL/mesa-de-ayuda-ia">GitHub</a>
    </header>
    <main>
      {tab === 'project' ? <Project selected={selected} onSelect={setSelected} onTry={tryCase} blocked={blocked} demo={demo} />
        : tab === 'about' ? <Architecture /> : tab === 'chat' ? <>
        <header className="hero intro">
          {demo && <div className="banner">Demo interactiva · Respuestas simuladas</div>}
          <h1>Soporte interno<span>.</span></h1>
          <p>Consulta el manual de una empresa ficticia. Si necesitas ayuda de soporte, podrás revisar el ticket antes de aprobarlo.</p>
        </header>
        <div className="workspace">
        <aside className="scenarios" aria-label="Ejemplos de consulta">
          <h2>Prueba un caso</h2>
          {examples.map(example => <button className="scenario" key={example.text} disabled={pending || !!draft} onClick={() => chooseExample(example.text)}>
            <span className="scenario-icon" aria-hidden="true">{example.icon}</span>
            <span><strong>{example.title}</strong><small>{example.text}</small></span>
          </button>)}
          <button className="architecture-link" onClick={() => setManual('')}>Consultar el manual ↗</button>
        </aside>
        <section className="surface" aria-label="Conversación">
          <div className="chat-heading"><span className="mark" aria-hidden="true">✦</span><div><h2>Asistente</h2><p>Manual de soporte interno</p></div>
            {!!history.length && <button disabled={pending || !!draft} onClick={() => { setHistory([]); chooseExample('') }}>Nuevo chat</button>}
          </div>
          <div className="conversation" aria-live="polite">
          {!history.length && <div className="welcome"><h2>¿En qué puedo ayudarte?</h2><p>Elige un caso de ejemplo o escribe tu propia consulta.</p></div>}
          {history.map(({ question, combined, result }, index) => <div className="exchange" key={index}>
            <p className="bubble question">{question}</p>
            <div className="bubble response">
              <strong>Asistente</strong>
              <p>{result.kind === 'ticket' ? 'He preparado un borrador de ticket para soporte.' : result.text}</p>
              {result.kind === 'answer' && result.citations.map(source =>
                <button className="source" key={source.id} onClick={() => setManual(source.id)}>{source.title}</button>)}
              {(result.kind === 'answer' || clarification) && index === history.length - 1 && !draft && !notice &&
                <button className="escalate" disabled={pending} onClick={() => escalate(combined, result.kind === 'answer' ? result.citations[0].id : undefined)}>Sigo con el problema · Crear borrador</button>}
            </div>
          </div>)}
          <div ref={latest} />
          </div>
          {draft && <form className="draft" onSubmit={approve}>
            <h2>Revisar ticket</h2>
            <fieldset disabled={saving}>
              <label>Resumen<input autoFocus required maxLength={240} value={draft.summary} onChange={event => setDraft({ ...draft, summary: event.target.value })} /></label>
              <label>Categoría<select value={draft.category} onChange={event => setDraft({ ...draft, category: event.target.value as Draft['category'] })}>
                {Object.entries(labels).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
              </select></label>
              <label>Datos pendientes (uno por línea)<textarea rows={3} value={missing} onChange={event => setMissing(event.target.value)} /></label>
              <div className="actions"><button type="button" onClick={() => { setDraft(undefined); setError('') }}>Descartar</button><button className="primary">{saving ? 'Guardando…' : 'Aprobar ticket'}</button></div>
            </fieldset>
          </form>}
          {error && <p className="error" role="alert">{error}</p>}
          {notice && <p className="notice" role="status">{notice} <button onClick={() => navigate('tickets')}>Ver en el panel</button></p>}
          {!draft && <form className="composer" onSubmit={event => { event.preventDefault(); void ask(question.trim(), clarification) }}>
            <label htmlFor="question">{clarification ? 'Añade la aclaración' : 'Tu consulta'}</label>
            <div><textarea ref={composer} id="question" rows={2} maxLength={remaining} placeholder="Describe qué ocurre…" value={question} onChange={event => setQuestion(event.target.value)} disabled={pending || !remaining}
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }
              }} />
            <button className="primary" disabled={pending || !question.trim() || question.length > remaining}>{pending ? 'Consultando…' : 'Enviar'}</button></div>
            <small>{!remaining ? 'Has alcanzado el límite de la consulta. Inicia otra para continuar.' : 'Usa datos ficticios. Evita contraseñas y códigos de acceso.'}</small>
            {clarification && <button type="button" disabled={pending} onClick={() => setClarification('')}>Iniciar otra consulta</button>}
          </form>}
        </section>
        </div>
      </> : <>
        <header className="hero"><h1>Panel de soporte<span>.</span></h1><p>{publicDemo ? 'Los tickets de la demo se guardan en memoria hasta que recargas la página.' : 'Tickets aprobados desde el asistente.'}</p></header>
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
