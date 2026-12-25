# Mesa de Ayuda IA

Asistente de soporte interno en español. Responde citando un manual ficticio, pide aclaraciones cuando falta contexto y prepara tickets editables para que una persona los apruebe.

**[Comparar las dos versiones](https://aitor-rl.github.io/mesa-de-ayuda-ia/#proyecto)** · [Probar el asistente](https://aitor-rl.github.io/mesa-de-ayuda-ia/) · [Evaluación con Ollama](docs/evaluation.md)

## Del diagnóstico inventado al ticket revisable

¿Qué significa el error X912 de la VPN? El manual no lo explica. En la primera evaluación, Qwen improvisó un diagnóstico. En la segunda, el asistente conservó la consulta y preparó un ticket para soporte.

Usé **Codex** como agente de programación para desarrollar la interfaz y la API, comparar los fallos de dos versiones y añadir pruebas de regresión. El [cambio de diseño](https://github.com/Aitor-RL/mesa-de-ayuda-ia/commit/5e83eb334d6eba08847370f413b49e335e7f2f99) combina reglas con una decisión estructurada del modelo. Si hay una respuesta documentada, se muestra el texto del manual.

La versión inicial superó **19 de 24 comprobaciones automáticas** y la actual, **23 de 24**. El comparador usa los registros originales de las dos ejecuciones locales. En el caso del Wi-Fi, ambas citaron la fuente correcta, pero la primera omitió el paso necesario. La comparación permite revisar ese matiz y probar cada pregunta en la demo con reglas.

![Mesa de Ayuda IA con ejemplos de VPN, impresora y petición de aclaración](docs/demo.png)

## Probar el flujo en un minuto

1. Elige **Consulta con fuente** y pulsa **Enviar**. Abre la cita para comparar la respuesta con el manual.
2. Si el problema continúa, pulsa **Crear borrador**. Revisa el resumen, la categoría y los datos pendientes.
3. Aprueba el ticket y abre el **Panel de soporte**. También puedes descartarlo sin guardar nada.

La demo pública usa reglas para consultar las seis secciones del manual. Los tickets se pierden al recargar la página. Para probar Qwen y conservar los tickets en SQLite, ejecuta la versión local. Usa solo datos ficticios. También puedes [ver el vídeo de la primera versión](docs/demo.webm).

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
  Index -->|Tres fragmentos| Rules[Reglas de soporte]
  Rules -->|Casos definidos| API
  Rules -->|Otras consultas| LLM[Qwen con Ollama]
  LLM -->|Decisión validada| API
  API -->|Aprobación humana| DB[(SQLite)]
```

- `POST /api/chat` recibe una consulta y devuelve una respuesta con fuentes, una aclaración o un borrador de ticket.
- `POST /api/tickets` guarda la versión aprobada. Repetir el mismo identificador devuelve el ticket existente.
- `GET /api/tickets` lista los tickets aprobados del panel.

El modelo selecciona una sección del manual, una aclaración o una categoría de ticket. La API valida la decisión con Zod y muestra el texto original de la sección. El resumen del borrador conserva hasta 240 caracteres de la consulta y se puede editar antes de aprobarlo.

## Pruebas y evaluación

```powershell
npm.cmd test
npm.cmd run --silent evaluate
```

Las pruebas de integración usan un modelo simulado y se ejecutan en GitHub Actions. La evaluación requiere Ollama con ambos modelos descargados. Produce una línea JSON por consulta y un resumen con latencia p50 y p95. Incluye 12 respuestas documentadas, 8 derivaciones y 4 aclaraciones.

El sistema local acertó 23 de los 24 casos de desarrollo. La [evaluación](docs/evaluation.md) incluye el registro completo, el caso pendiente y las limitaciones de la medición.

## Publicar en GitHub Pages

Al subir cambios a `main`, [GitHub Actions](.github/workflows/pages.yml) ejecuta las pruebas y compila la demo estática. Solo publica el contenido de `dist-demo/`. Para revisar la misma compilación en local, ejecuta `npm.cmd run build:demo` y después `npx.cmd vite preview --outDir dist-demo`.

## Desarrollo

Ejecuta `npm run api` y `npm run dev` en terminales separadas. Para desarrollar con el modelo simulado, usa `npm run api -- --demo`. Vite reenvía las peticiones de la API al puerto 3000.

La aplicación está diseñada para uso local y datos ficticios. El repositorio incluye el código y el manual de ejemplo. Las dependencias, los modelos y la base de datos local quedan fuera de Git.
