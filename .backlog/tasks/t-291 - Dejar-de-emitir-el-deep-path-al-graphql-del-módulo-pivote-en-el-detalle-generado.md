---
id: T-291
title: >-
  Dejar de emitir el deep-path al graphql del módulo pivote en el detalle
  generado
status: Done
assignee: []
created_date: '2026-10-18 20:10'
updated_date: '2026-10-18 22:03'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:cli'
dependencies: []
references:
  - T-235
priority: low
type: chore
ordinal: 163001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la plantilla del detalle del frontend emite un import por deep-path al `graphql` del módulo pivote de una relación many-to-many (`../../<pivot>/data-access/<pivot>.graphql`). El módulo pivote no tiene `index.ts`, así que no existe un barrel por el que importar, y `pnpm hr:lint-barrels` avisa en cada regeneración (HR-BARRELS-005).
Evidencia: medido en T-235 (2026-10-18). `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta:344` lo emite. Hay 5 ficheros generados afectados (automation/state-machine-transition, business-partner-portal/legal-entity, fiscal/tax, iam/role y el form-embed de business-partner-portal/partner-extraction-field) y 1 spec escrito a mano.
Hecho cuando: el generador deja de emitir el deep-path o la regla lo declara como excepción, con la decisión registrada en la tarea.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta
- packages/cli/src/generator/handlers/front.handler.ts
- packages/cli/test/codegen/frontend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La decisión (barrel del módulo pivote en el generador, o excepción en la regla) queda registrada con su evidencia
- [x] #2 Un test del generador falla si la plantilla vuelve a emitir el deep-path elegido como incorrecto
- [x] #3 pnpm hr:lint-barrels ya no lista los 5 detalles generados afectados tras regenerarlos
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
Decisión (2026-10-18, aprobada por el usuario): opción A — el generador emite el sub-barrel data-access/index.ts del módulo pivote y el detalle importa desde ../../<pivot>/data-access. Evidencia: pivot.ts excluía data-access/index.ts porque re-exporta <pivot>.resolvers, que el pivote no emite (TS2307); el barrel pasa a condicionar cada export con isAllowFile, como features/index.ts.eta. HR-BARRELS-005 caso 4 prescribe añadir el barrel; lint-barrels.ts:447-449 acepta un specifier que resuelve a index.ts. Opción B (excepción en la regla) descartada: tapa un defecto del generador (regla de oro 2) y obligaría a derogar la regla. El deep-path de partner-extraction-field-form-embed.component.ts:29 y su spec es código escrito a mano y se corrige a mano.

Ajuste tras la revisión (judgment-day + /code-review medium, 2026-10-18): el barrel data-access/index.ts.eta NO filtra por excludedFiles (iam/account excluye account.resolvers.ts para mantenerlo a mano y el barrel debe seguir re-exportándolo); quita el export de resolvers solo cuando el handler marca el pase del pivote con templateData.isPivot. El pase del pivote excluye también `<pivotBc>/index.ts` (el barrel del BC que antes excluía la entrada `index.ts` por sufijo).

Evidencia de los criterios:
- #1: decisión registrada en estas notas (opción A, sub-barrel data-access del pivote).
- #2: `packages/cli/test/codegen/frontend/cross-module-barrel-imports.test.ts` — [Spec-Detail-Pivot-GraphQL] (mismo BC) y [Spec-Detail-Pivot-GraphQL-CrossBC] (entre BC; comprobado por mutación: volver la rama al deep-path hace fallar el test); `front-handler-pivot-dialog-no-op.test.ts` exige el barrel, que cada export resuelva a un fichero emitido y la ausencia de los barrels de módulo, features y BC.
- #3: `pnpm hr:lint-barrels` pasa de 40 a 34 avisos tras regenerar automation/state-machine-transition, business-partner-portal/legal-entity, fiscal/tax e iam/role; ninguno de los 6 ficheros (4 detalles, form-embed y su spec) aparece. Los 34 restantes son ajenos a la tarea.
- DoD: `pnpm --dir packages/cli test` 4719 passing, ESLint 0 errores; prettier --check limpio en los ficheros del frontend tocados; `tsc -p frontend/tsconfig.app.json --noEmit` limpio; spec del form-embed 7/7; espejo del packager regenerado y `pnpm test:packager` verde.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #478
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-18 21:01
---
Dependencia de T-255 retirada: solo existía por el directorio entero de plantillas que T-255 declara. T-255 no tiene diff; su alcance concreto (columns.ts.eta, ColumnDefinition, build-filter-where.ts, filtros por URL) no comparte motivo con el import del graphql del pivote (detail.component.ts.eta:342-345).
---

created: 2026-10-18 21:53
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/478
---

created: 2026-10-18 22:03
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
