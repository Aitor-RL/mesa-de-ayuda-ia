# Mesa de Ayuda IA

Asistente de soporte interno en español. Responde citando un manual ficticio, pide aclaraciones cuando falta contexto y prepara tickets editables para que una persona los apruebe.

[Abrir la demo interactiva](https://aitor-rl.github.io/mesa-de-ayuda-ia/). Puedes probar una respuesta con fuente, una aclaración y la aprobación de un ticket. La web usa reglas sobre el manual y conserva los tickets en la memoria del navegador durante la visita. La pestaña **Cómo funciona** explica el flujo con Ollama y enlaza a la evaluación.

[Ver el vídeo de 90 segundos](docs/demo.webm) (modo simulado).

## Probar la demo en Windows

Con [Node.js 22](https://nodejs.org/) (22.13 o posterior):

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd start -- --demo
```

Abre [la aplicación local](http://127.0.0.1:3000). Prueba los ejemplos de VPN e impresora que aparecen en la interfaz. El modo demo usa respuestas simuladas y conserva los tickets en memoria hasta que se reinicia.

## Usar el modelo real

Abre [Ollama para Windows](https://ollama.com/download/windows) y, con el servicio en ejecución, descarga los modelos. Si usas la edición portátil, inicia `ollama serve` en otra terminal.

```powershell
ollama pull qwen2.5:7b
ollama pull bge-m3
npm.cmd ci
npm.cmd run build
npm.cmd start
```

La primera consulta indexa el manual y puede tardar más. Los tickets se guardan en `data/tickets.sqlite`. Puedes cambiar el modelo con `$env:OLLAMA_MODEL = 'otro-modelo'` antes de iniciar la aplicación o la evaluación.

## Arquitectura

```mermaid
flowchart LR
  UI[React] --> API[Express y TypeScript]
  Manual[Manual Markdown] --> Index[Índice en memoria]
  API --> Index
  Index -->|Tres fragmentos| LLM[Ollama]
  LLM -->|Decisión validada| API
  API -->|Aprobación humana| DB[(SQLite)]
```

- `POST /api/chat` recibe una consulta y devuelve una respuesta con fuentes, una aclaración o un borrador de ticket.
- `POST /api/tickets` guarda la versión aprobada. Repetir el mismo identificador devuelve el ticket existente.
- `GET /api/tickets` lista los tickets aprobados del panel.

El backend comprueba que las citas pertenezcan al contexto recuperado. Determinar si una cita respalda toda la respuesta forma parte de la revisión de calidad.

## Pruebas y evaluación

```powershell
npm.cmd test
npm.cmd run --silent evaluate
```

Las pruebas de integración usan un modelo simulado y se ejecutan en GitHub Actions. La evaluación requiere Ollama con ambos modelos descargados. Produce una línea JSON por consulta y un resumen con latencia p50 y p95. Incluye 12 respuestas documentadas, 8 derivaciones y 4 aclaraciones.

La comprobación automática valida el tipo de respuesta, la sección esperada o la categoría del ticket. Para validar la calidad semántica, compara las respuestas con `expected` y los textos citados. El objetivo inicial es 10 respuestas correctas de 12 y 7 derivaciones correctas de 8.

[Resultados de la evaluación](docs/evaluation.md)

## Desarrollo

Ejecuta `npm run api` y `npm run dev` en terminales separadas. Para desarrollar con el modelo simulado, usa `npm run api -- --demo`. Vite reenvía las peticiones de la API al puerto 3000.

La aplicación está diseñada para uso local y datos ficticios. El repositorio incluye el código y el manual de ejemplo. Las dependencias, los modelos y la base de datos local quedan fuera de Git.
