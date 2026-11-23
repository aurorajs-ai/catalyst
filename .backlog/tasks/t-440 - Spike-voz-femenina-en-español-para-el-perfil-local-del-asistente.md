---
id: T-440
title: 'Spike: voz femenina en español para el perfil local del asistente'
status: In Progress
assignee: []
created_date: '2026-11-23T09:39:00Z'
updated_date: '2026-11-23T22:37:00Z'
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
- [ ] #1 Cada candidata tiene género y franja de edad aparente decididos por el dueño tras escuchar una muestra generada con la misma frase de prueba
- [ ] #2 Cada candidata tiene su licencia verificada en la fuente original del modelo, con la respuesta a si permite uso comercial en instalaciones de clientes
- [ ] #3 Cada candidata indica si funciona con la entrada por caracteres del adaptador actual o necesita un G2P, y para la mejor candidata con G2P se estima su coste
- [ ] #4 La recomendación (voz elegida o ninguna) queda en las notas de la tarea con RTF, tiempo de carga y memoria medidos en el Mac
- [ ] #5 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #6 Manual de tools revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
