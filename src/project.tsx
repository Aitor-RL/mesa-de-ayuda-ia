import { useEffect, useRef } from 'react'
import { after, before, comparisons, highlights } from './evaluations'
import type { Run } from './evaluations'
import './project.css'

const repo = 'https://github.com/Aitor-RL/mesa-de-ayuda-ia'
const kinds = { answer: 'Respuesta', clarify: 'Aclaración', ticket: 'Borrador de ticket' }

function Score({ label, rows }: { label: string; rows: Run[] }) {
  return <div className="score">
    <div>{label} <strong>{rows.filter(row => row.pass).length}/{rows.length}</strong></div>
    <div className="blocks" aria-hidden="true">{rows.map(row =>
      <i key={row.test.question} className={row.pass ? 'passed' : ''} />)}</div>
  </div>
}

function Output({ version, run }: { version: string; run: Run }) {
  const { result, elapsedMs, pass } = run
  return <section className="run">
    <div className="run-heading">
      <h3>{version}</h3>
      <span className={pass ? 'pass' : 'fail'}>{pass ? '✓ Acierto' : '× Fallo'}</span>
    </div>
    <div className="run-meta">{kinds[result.kind]} · {elapsedMs.toLocaleString('es-ES')} ms</div>
    {result.kind === 'ticket' ? <>
      <p>{result.draft.summary}</p>
      <small>Categoría · {result.draft.category.toUpperCase()}</small>
    </> : <>
      <p>{result.text}</p>
      {result.kind === 'answer' && <small>Fuente · {result.citations.map(item => item.title).join(', ')}</small>}
    </>}
  </section>
}

type Props = {
  selected: number
  onSelect: (index: number) => void
  onTry: (question: string) => void
  blocked: boolean
  demo: boolean
}

export function Project({ selected, onSelect, onTry, blocked, demo }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { original, current } = comparisons[selected]
  const highlight = highlights.find(item => item.index === selected)
  const { question, expected, category, kind } = current.test
  useEffect(() => { window.scrollTo(0, 0) }, [])

  return <div className="project">
    <header className="hero project-intro">
      <div>
        <div className="byline">Aitor Rodríguez · Desarrollo con Codex</div>
        <h1>Mesa de Ayuda IA<span>.</span></h1>
        <p>Un asistente de soporte que cita el manual, pide contexto y prepara tickets para que una persona los revise.</p>
      </div>
      <section className="scores" aria-label="Resultados automáticos">
        <h2>Aciertos en pruebas automáticas</h2>
        <Score label="Qwen 2.5" rows={before} />
        <Score label="Qwen 2.5 + reglas" rows={after} />
      </section>
    </header>
    <section className="surface comparison" aria-labelledby="compare-title">
      <div className="compare-heading">
        <h2 id="compare-title">Una consulta, dos versiones</h2>
        <button className="browse" onClick={() => dialog.current?.showModal()}>Ver los {comparisons.length} casos ↗</button>
      </div>
      <p className="subtitle">Resultados guardados de dos evaluaciones locales con Ollama.</p>
      <div className="presets" role="group" aria-label="Casos destacados">
        {highlights.map(item => <button key={item.label} aria-pressed={selected === item.index}
          onClick={() => onSelect(item.index)}>{item.label}</button>)}
      </div>
      <div aria-live="polite">
        <div className="prompt">
          <span aria-hidden="true">?</span><p>{question}</p>
          <button className="primary" onClick={() => onTry(question)}>{blocked ? 'Volver al asistente' : demo ? 'Probar en la demo' : 'Probar en local'} →</button>
        </div>
        <div className="outputs">
          <Output version="Antes" run={original} />
          <Output version="Ahora" run={current} />
        </div>
        <div className="interpretation">
          <p>{highlight?.note ?? ('Resultado esperado · ' + (expected ?? (category ? 'Ticket de ' + category : kinds[kind])))}</p>
        </div>
      </div>
      <p className="footnote">{blocked ? 'Termina o descarta la consulta en curso antes de probar otro caso.' : demo
        ? 'La demo usa reglas en el navegador. Sus respuestas pueden variar respecto a los registros de Ollama.'
        : 'Al probar el caso se enviará la consulta a tu servidor local.'}</p>
    </section>
    <section className="surface process">
      <h2>Cómo lo construí con Codex</h2>
      <div>
        <section><h3>01 · Implementación</h3>
          <p>Usé Codex para desarrollar la interfaz en React y la API en TypeScript con Express. Cada ticket requiere aprobación antes de guardarse en SQLite.</p></section>
        <section><h3>02 · Un fallo que cambió el diseño</h3>
          <p>La evaluación reveló diagnósticos inventados. Con Codex limité la tarea del modelo a elegir una sección o una acción. La aplicación muestra el texto original.</p></section>
        <section><h3>03 · Verificación</h3>
          <p>Repetí las mismas consultas y añadí pruebas con Vitest. El marcador comprueba la acción y, según el caso, la fuente o la categoría. La calidad del texto se revisa aparte.</p></section>
      </div>
      <footer>
        <a href={repo + '/blob/main/docs/evaluation.md'}>Evaluación y registros ↗</a>
        <a href={repo + '/commit/5e83eb334d6eba08847370f413b49e335e7f2f99'}>Ver cambios en el código ↗</a>
        <a href={repo + '/actions'}>Pruebas en GitHub ↗</a>
      </footer>
    </section>
    <dialog ref={dialog} aria-labelledby="cases-title">
      <header><h2 id="cases-title">Casos de desarrollo</h2><button onClick={() => dialog.current?.close()}>Cerrar</button></header>
      {comparisons.map(({ current: row }, index) =>
        <button className="case-row" key={row.test.question} aria-pressed={selected === index}
          onClick={() => { onSelect(index); dialog.current?.close() }}>
          <span>{String(index + 1).padStart(2, '0')}</span>{row.test.question}
        </button>)}
    </dialog>
  </div>
}
