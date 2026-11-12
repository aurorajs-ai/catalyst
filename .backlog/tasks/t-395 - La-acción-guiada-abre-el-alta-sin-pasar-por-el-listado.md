---
id: T-395
title: La acción guiada abre el alta sin pasar por el listado
status: Done
assignee: []
created_date: '2026-11-12T20:18:00Z'
updated_date: '2026-11-12T20:45:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:tools
dependencies: []
priority: low
type: enhancement
ordinal: 267001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al ejecutar una acción guiada create (p. ej. «crear una cuenta de servicio» desde el asistente), la pantalla parpadea: el runner navega al listado, espera el botón «Crear» y hace clic, que navega a <ruta>/new.

Evidencia: guided-action-runner.service.ts run() + openCreation(); medido por el usuario en /iam/account tras T-394.

Hecho cuando: en un módulo con detalle en página propia la acción navega directamente a <ruta>/new y aplica el prefill; en modo diálogo sigue abriendo el diálogo sobre el listado.

Test command: pnpm test:manual

Files to touch:
- scripts/manual/compile.ts
- frontend/src/@aurora/modules/guided-action/guided-action-runner.service.ts
- frontend/src/@aurora/modules/guided-action/README.md
- backend/src/@aurora/modules/manual/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La acción create compilada declara si el alta se abre en página propia o en diálogo, leído del YAML del módulo (front.detailMode)
- [x] #2 En página propia, el runner navega directamente a <ruta>/new sin renderizar el listado y aplica el prefill
- [x] #3 En diálogo, el comportamiento actual no cambia (navega al listado y pulsa el control de crear)
- [x] #4 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
Evidencia de los criterios:
- AC1: scripts/manual/compile.ts computeDetailMode (front.detailMode; ausente = view, como schema-loader.ts:736); tests en compile.test.ts.
- AC2: guided-action-runner.service.ts run() navega a <ruta>/new con detailMode view y aplica el prefill; specs del describe «detail mode».
- AC3: dialog o null mantienen listado + clic (specs dialog y null).
- AC4: procesos de tools — sin cambios (processes:validate OK, ningún recorrido cambia); reglas de tools — sin cambios (BR-TOOLS-ASSISTANT-USAGE-004 se cumple y está citada en run()).

## Registro de ejecución

- **Modo:** supervisada — sesión interactiva; cambio del framework (@aurora, manual del backend, compilador)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #703
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-12T20:45:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
