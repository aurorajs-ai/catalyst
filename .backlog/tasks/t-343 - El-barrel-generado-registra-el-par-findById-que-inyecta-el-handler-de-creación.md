---
id: T-343
title: El barrel generado registra el par findById que inyecta el handler de creación
status: In Progress
assignee: []
created_date: '2026-10-30T16:02:00Z'
updated_date: '2026-10-30T19:12:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:cli
dependencies: []
references:
  - T-320
  - T-221
  - https://github.com/avvale/aurora-catalyst/pull/586
priority: medium
type: bug
ordinal: 214001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un agregado que excluye `findById` solo de la capa `api` genera una aplicación que no arranca. El handler de creación siempre inyecta `FindByIdService`, pero el barrel `@app/<bc>/<module>/index.ts` no registra ni el handler ni el service de `findById`. NestJS no resuelve la dependencia al arrancar.
Evidencia: T-320, `cliter/queue-manager/queue-load-snapshot.aurora.yaml` (excludedOperations: `find` y `findById` con `layers: [api]`). El generador creó `application/find/queue-manager-find-queue-load-snapshot-by-id.{handler,service}.ts` (commit dff766007), pero el barrel generado omitió el par; `find`, con la misma declaración, sí aparece. Arreglo manual en el commit 20be3925f (PR #586). Plantillas: `packages/cli/src/templates/codegen/backend/@app/__module_name__/index.ts.eta:65,121` (condición `isAllowPath`) y `.../application/create/__bounded_context_name__-create-__module_name__.handler.ts.eta:78`. Lógica: `packages/cli/src/generator/utils/path-allowed.ts`.
Hecho cuando: el barrel generado registra el par `findById` siempre que el generador emite sus ficheros, y un test del generador lo comprueba con un YAML que excluye `findById` solo de `api`.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/templates/codegen/backend/@app/__module_name__/index.ts.eta
- packages/cli/src/generator/utils/path-allowed.ts
- packages/cli/src/generator/domain/property-filters.ts
- packages/cli/test/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Con `findById` excluido solo de la capa `api`, el barrel generado importa, exporta y registra el handler y el service de `findById`
- [ ] #2 La condición del barrel para `findById` coincide con la que decide si el generador emite sus ficheros en `@app`
- [ ] #3 Un test del generador falla con la plantilla actual y pasa con la corrección
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
No reproducible en el generador. El CLI actual (sin cambios en packages/cli/src/generator ni en la plantilla del barrel desde dff766007) genera el par findById al excluirlo solo de api. Con un barrel existente, la regeneración sin -f no lo toca y con -f deja la propuesta correcta en index.origin.ts. Los criterios #1-#3 no aplican: no hay defecto en la plantilla. El PR #592 solo quita el comentario falso del barrel.

## Registro de ejecución

- **Modo:** supervisada — sesión interactiva con el humano
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #592
<!-- SECTION:NOTES:END -->
