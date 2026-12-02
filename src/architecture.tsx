const source = 'https://github.com/Aitor-RL/mesa-de-ayuda-ia'
const stages = [
  { title: 'Recuperar contexto', detail: 'bge-m3 convierte las secciones del manual y la consulta en vectores. La API elige las tres secciones más similares.' },
  { title: 'Decidir con el modelo', detail: 'Qwen 2.5 7B, ejecutado con Ollama, devuelve una respuesta con fuentes, una pregunta de aclaración o un borrador de ticket.' },
  { title: 'Validar y revisar', detail: 'Zod comprueba el JSON y la API valida los identificadores de las fuentes. Los tickets se guardan en SQLite después de la aprobación humana.' },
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
          <h2>Resultados con el modelo real</h2>
          <dl className="metrics"><div><dt>Respuestas con fuente</dt><dd>10/12</dd></div><div><dt>Derivaciones correctas</dt><dd>6/8</dd></div><div><dt>Aclaraciones</dt><dd>2/4</dd></div></dl>
          <a href={source + '/blob/main/docs/evaluation.md'}>Consultar la evaluación</a>
        </section>
      </div>
    </div>
  </>
}
