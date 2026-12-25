# Evaluación del asistente

Se usaron [24 consultas en español](../scripts/cases.json) y el mismo manual ficticio para todos los modelos. El programa comprueba el tipo de respuesta y, cuando corresponde, la sección citada o la categoría del ticket. La revisión manual compara las respuestas con la información que se pedía y con el fragmento citado.

## Versión actual con reglas y Qwen 2.5 7B

| Comprobación | Resultado |
| --- | ---: |
| Respuestas con la sección esperada | 12/12 |
| Respuestas respaldadas tras revisar el contenido | 12/12 |
| Tickets con la categoría esperada | 7/8 |
| Aclaraciones ante consultas ambiguas | 4/4 |
| Latencia p50 / p95 | 391 ms / 471 ms |

El [registro de la ejecución local](evaluation-hybrid.jsonl) recoge los 24 casos. La primera consulta tardó 4,64 s, incluida la carga inicial. Se usaron Ollama 0.40.19, una RTX 3060 y bge-m3 para recuperar los tres fragmentos más cercanos.

Las reglas resolvieron las cuatro aclaraciones y tres derivaciones. Qwen clasificó las otras 17 consultas. Cuando elige una fuente, se devuelve el fragmento original completo. El único fallo fue el buzón compartido que rechaza adjuntos PDF. El sistema pidió una aclaración aunque ya tenía información para derivar el caso a la categoría Otros.

Estos casos se usaron durante el desarrollo. Los resultados sirven para detectar regresiones y no estiman el rendimiento sobre consultas nuevas. La demo pública funciona con reglas y tiene pruebas independientes del modelo local.

## Primera versión con Qwen 2.5 7B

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

El comando devuelve el código 1 si se obtienen menos de 10 citas esperadas, 7 derivaciones correctas o 3 aclaraciones. Para la revisión manual se compara cada respuesta con el campo `expected` y el texto citado.
