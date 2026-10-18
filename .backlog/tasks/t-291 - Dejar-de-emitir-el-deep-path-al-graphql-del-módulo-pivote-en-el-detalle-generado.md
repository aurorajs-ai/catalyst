---
id: T-291
title: >-
  Dejar de emitir el deep-path al graphql del módulo pivote en el detalle
  generado
status: In Progress
assignee: []
created_date: '2026-10-18 20:10'
updated_date: '2026-10-18 21:06'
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
- [ ] #1 La decisión (barrel del módulo pivote en el generador, o excepción en la regla) queda registrada con su evidencia
- [ ] #2 Un test del generador falla si la plantilla vuelve a emitir el deep-path elegido como incorrecto
- [ ] #3 pnpm hr:lint-barrels ya no lista los 5 detalles generados afectados tras regenerarlos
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
Decisión (2026-10-18, aprobada por el usuario): opción A — el generador emite el sub-barrel data-access/index.ts del módulo pivote y el detalle importa desde ../../<pivot>/data-access. Evidencia: pivot.ts excluía data-access/index.ts porque re-exporta <pivot>.resolvers, que el pivote no emite (TS2307); el barrel pasa a condicionar cada export con isAllowFile, como features/index.ts.eta. HR-BARRELS-005 caso 4 prescribe añadir el barrel; lint-barrels.ts:447-449 acepta un specifier que resuelve a index.ts. Opción B (excepción en la regla) descartada: tapa un defecto del generador (regla de oro 2) y obligaría a derogar la regla. El deep-path de partner-extraction-field-form-embed.component.ts:29 y su spec es código escrito a mano y se corrige a mano.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-18 21:01
---
Dependencia de T-255 retirada: solo existía por el directorio entero de plantillas que T-255 declara. T-255 no tiene diff; su alcance concreto (columns.ts.eta, ColumnDefinition, build-filter-where.ts, filtros por URL) no comparte motivo con el import del graphql del pivote (detail.component.ts.eta:342-345).
---
<!-- COMMENTS:END -->
