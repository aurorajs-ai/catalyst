---
id: T-334
title: Decidir el marcador de vídeo de «Editar una clave-valor»
status: Done
assignee: []
created_date: '2026-10-29T10:56:00Z'
updated_date: '2026-10-29T11:26:00Z'
labels:
  - tier:minor
  - lane:local
  - path:direct
  - mode:supervised
  - bc:tools
milestone: m-30
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/567
priority: low
type: docs
ordinal: 206001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el capítulo piloto de key-value tiene un marcador de vídeo en la sección «Editar una clave-valor». Editar repite casi todos los pasos de «Crear», que ya tiene su propio vídeo, así que un segundo vídeo puede no aportar nada.

Evidencia: blueprint/tools/manual/es/key-value.md:76 (<!-- video: editar-una-clave-valor -->). En la revisión del piloto de T-325 se propuso quitarlo, pero el dueño no lo confirmó.

Hecho cuando: el dueño decide si se conserva o se quita el marcador, y el capítulo refleja esa decisión.

Test command: pnpm test:manual

Files to touch:
- blueprint/tools/manual/es/key-value.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El dueño decide si se conserva o se quita el marcador de vídeo de la sección «Editar una clave-valor»
- [x] #2 blueprint/tools/manual/es/key-value.md refleja esa decisión y pnpm test:manual pasa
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
Decisión del dueño (2026-10-29): quitar el marcador. Evidencia: commit en task/T-334 elimina la línea 76 de blueprint/tools/manual/es/key-value.md y su espejo; pnpm test:manual 21/21 en verde; Prettier no aplica a blueprint/ y el diff no toca barrels; PR #569.

## Registro de ejecución

- **Modo:** supervisada — el primer criterio exige una decisión del dueño
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: humano
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #569
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-29T11:26:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
