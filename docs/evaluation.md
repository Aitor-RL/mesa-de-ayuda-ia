# Evaluación del asistente

Se usaron [24 consultas en español](../scripts/cases.json) y el mismo manual ficticio para todos los modelos. El programa comprueba el tipo de respuesta y, cuando corresponde, la sección citada o la categoría del ticket. La revisión manual compara las respuestas con la información que se pedía y con el fragmento citado.

## Qwen 2.5 7B

| Comprobación | Resultado |
| --- | ---: |
| Respuestas con la sección esperada | 11/12 |
| Respuestas correctas y respaldadas, tras revisión manual | 10/12 |
| Derivación con la categoría esperada | 6/8 |
| Aclaraciones ante consultas ambiguas | 2/4 |
| Latencia p50 / p95 | 2,54 s / 6,35 s |

Se alcanzó el objetivo de respuestas respaldadas. Faltó una derivación para llegar a 7 de 8.

En las 12 consultas documentadas, `bge-m3` colocó la sección esperada en primer lugar. El modelo citó la sección correcta del Wi-Fi público en una consulta sobre un portal que no aparecía, pero omitió el paso de olvidar la red y reconectar. También atribuyó un significado a un código de error que el manual no define y pidió más detalles sobre una incidencia de correo que debía derivar.

La latencia se midió en una ejecución local de 24 casos con Ollama 0.40.19 y una RTX 3060. El [registro JSONL](evaluation-qwen-7b.jsonl) recoge la consulta, la respuesta y la duración de cada caso.

## Reproducir

Con ambos modelos descargados y Ollama en ejecución:

```powershell
npm.cmd run --silent evaluate
```

El comando señala con código 1 que no se alcanzó alguno de los umbrales automáticos. La revisión semántica se hace sobre las respuestas del registro.
