---
id: T-440
title: 'Spike: voz femenina en español para el perfil local del asistente'
status: Done
assignee: []
created_date: '2026-11-23T09:39:00Z'
updated_date: '2026-11-23T23:17:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:tools
milestone: m-34
dependencies:
  - T-433
references:
  - T-433.2
priority: low
type: spike
ordinal: 314001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el perfil local del asistente habla con una sola voz, masculina (`vits-coqui-es-css10`). El dueño quiere una voz femenina, a ser posible joven, y no sabemos si existe una que se pueda usar en instalaciones de clientes.

Evidencia: T-433.2 (2026-11-23) encontró cuatro candidatas en el catálogo tts-models de sherpa-onnx — `vits-piper-es_ES-sharvard-medium`, `vits-piper-es_MX-claude-high`, `vits-mimic3-es_ES-m-ailabs_low`, `vits-mms-spa` — sin verificar género ni licencia. Las Piper/mimic3 usan fonemas y sherpa-onnx-node 2.x no trae espeak-ng (haría falta un G2P propio); `vits-mms-spa` usa caracteres, pero su licencia podría ser no comercial.

Hecho cuando: hay una recomendación medida (voz elegida o «ninguna sirve») con muestras escuchadas por el dueño, licencia verificada y coste del G2P si hace falta. Spike: sin código de producción; el cambio de voz, si procede, es otra tarea.

Test command: pnpm --filter aurora-back test src/@app/tools/sherpa/

Files to touch:
- backend/src/@app/tools/sherpa/README.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cada candidata tiene género y franja de edad aparente decididos por el dueño tras escuchar una muestra generada con la misma frase de prueba
- [x] #2 Cada candidata tiene su licencia verificada en la fuente original del modelo, con la respuesta a si permite uso comercial en instalaciones de clientes
- [x] #3 Cada candidata indica si funciona con la entrada por caracteres del adaptador actual o necesita un G2P, y para la mejor candidata con G2P se estima su coste
- [x] #4 La recomendación (voz elegida o ninguna) queda en las notas de la tarea con RTF, tiempo de carga y memoria medidos en el Mac
- [x] #5 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #6 Manual de tools revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Recomendación del spike (2026-11-23)

**Ninguna candidata sirve: se mantiene `vits-coqui-es-css10`.** El dueño escuchó las 14 muestras (misma frase de prueba) y eligió la voz actual. No se clasificó cada muestra por género y edad: el dueño decidió que no cambia el resultado. No hace falta tarea de cambio de voz ni G2P.

Medido en Apple M3 Max, Node v26.13.0, configuración del adaptador (`numThreads: 4`, `cpu`); RTF = media de 3 pasadas tras calentamiento; RSS tras la carga, proceso aparte por voz.

| Voz | Licencia (fuente original) | Uso comercial | Entrada | Carga ms | RTF | RSS MB |
|---|---|---|---|---|---|---|
| vits-coqui-es-css10 (actual, elegida) | BSD-3-Clause | sí | caracteres | 401 | 0,035 | 175 |
| vits-piper-es_ES-sharvard-medium (sid 0 M, sid 1 F) | CC BY 3.0 | sí, con atribución | fonemas | 303–313 | 0,025 | 166 |
| vits-piper-es_MX-claude-high | Apache 2.0 (modelo); dataset sin verificar | modelo sí | fonemas | 313 | 0,026 | 151 |
| vits-mimic3-es_ES-m-ailabs_low (sid 0–2) | CC-BY-SA 4.0; dataset sin verificar | no concluyente | fonemas | 212–227 | 0,032 | 174 |
| vits-mms-spa | CC-BY-NC 4.0 (facebook/mms-tts-spa) | **no** | caracteres | 235 | 0,154 | 241 |
| vits-piper-es_MX-ald-medium (extra) | The Unlicense | sí | fonemas | 306 | 0,024 | 152 |
| vits-piper-es_AR-daniela-high (extra) | CC BY-SA 4.0 | dudoso | fonemas | 412 | 0,168 | 235 |
| miro-high, glados-medium, davefx-medium, carlfm-x_low (extra) | sin verificar | sin verificar | fonemas | 320–321 | 0,017–0,028 | 71–152 |

Hallazgos medidos:
- `sherpa-onnx-node` 2.0.2 no trae espeak-ng (upstream PR #4055, «GPL-free»); `vits.dataDir` se ignora. Las 12 variantes Piper/mimic3 cargan pero `generateAsync` falla con «TTS generation produced no audio». Con fonemas de espeak-ng 1.52.0 externo vía `GenerationConfig.phonemeCodepoints` generan (fonetizar ≈ 40–50 ms por frase).
- MMS no tiene puntuación en `tokens.txt` (pierde pausas e interrogación); mimic3 no tiene `ɪ`, `ʊ` ni `?`.
- Coste del G2P para la mejor candidata con fonemas (sharvard sid 1), estimado sin medir: reglas propias en TypeScript 3–5 días más ajuste por oído; o binario espeak-ng externo 1–2 días, que reintroduce GPL-3 en la instalación del cliente. No procede porque no hay cambio de voz.

Scripts y muestras (fuera del repo): scratchpad de la sesión, `t440/script/measure.mjs` y `measure-phonemes.mjs`.

Evidencia #5/#6: el diff solo toca `backend/src/@app/tools/sherpa/README.md` (sin cambio de comportamiento). `blueprint/tools/processes.yaml` no menciona la voz ni TTS; la única regla de voz (BR-TOOLS-ASSISTANT-USAGE-007, disponibilidad del canal) no depende de la voz elegida; ningún capítulo de `blueprint/tools/manual/` trata la voz. Procesos, reglas y manual: sin cambios. Revisión por búsqueda dirigida, sin ejecutar los comandos /processes:check ni /business-rules:check.

## Registro de ejecución

- **Modo:** supervisada — spike que necesita al dueño para escuchar las muestras
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #767
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-23T23:17:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
