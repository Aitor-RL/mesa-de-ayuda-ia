const source = 'https://github.com/Aitor-RL/mesa-de-ayuda-ia'
const stages = [
  { title: 'Recuperar contexto', detail: 'bge-m3 convierte las secciones del manual y la consulta en vectores. La API elige las tres secciones más similares.' },
  { title: 'Clasificar la consulta', detail: 'Las reglas detectan mensajes ambiguos y algunas incidencias que requieren soporte. Para el resto, Qwen 2.5 7B elige una sección, pide una aclaración o propone una categoría de ticket.' },
  { title: 'Validar y revisar', detail: 'Zod valida la decisión. La respuesta muestra el texto del manual y el borrador parte de tu consulta. Solo se guarda en SQLite si lo apruebas.' },
]

export function Architecture() {
  return <>
    <header className="hero">
      <h1>Cómo funciona<span>.</span></h1>
      <p>Del manual de soporte a una respuesta verificable o un ticket revisado por una persona.</p>
    </header>
    <div className="architecture-grid">
      <section className="surface architecture-flow" aria-label="Flujo de la versión con IA">
        <h2>Flujo con IA local</h2>
        <ol>{stages.map(stage => <li key={stage.title}><div><h3>{stage.title}</h3><p>{stage.detail}</p></div></li>)}</ol>
      </section>
      <div className="architecture-aside">
        <section className="surface info">
          <h2>Demo pública</h2>
          <p>Las respuestas de ejemplo salen del mismo manual mediante reglas. El navegador simula el flujo y guarda los tickets en memoria hasta que recargas.</p>
          <h2>Versión con Ollama</h2>
          <p>La interfaz React se conecta a una API Express en TypeScript. El modelo y la base de datos se ejecutan en tu equipo.</p>
          <a href={source}>Ver código e instalación</a>
        </section>
        <section className="surface info">
          <h2>Evaluación local con reglas y Ollama</h2>
          <dl className="metrics"><div><dt>Respuestas con fuente</dt><dd>12/12</dd></div><div><dt>Derivaciones correctas</dt><dd>7/8</dd></div><div><dt>Aclaraciones</dt><dd>4/4</dd></div></dl>
          <a href={source + '/blob/main/docs/evaluation.md'}>Consultar la evaluación</a>
        </section>
      </div>
    </div>
  </>
}
