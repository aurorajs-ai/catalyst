---
id: T-291
title: >-
  Dejar de emitir el deep-path al graphql del módulo pivote en el detalle
  generado
status: To Do
assignee: []
created_date: '2026-10-18 20:10'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:cli'
dependencies:
  - T-255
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
