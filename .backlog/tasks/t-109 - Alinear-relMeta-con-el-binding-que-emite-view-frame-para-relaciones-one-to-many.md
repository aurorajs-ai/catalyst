---
id: T-109
title: >-
  Alinear relMeta con el binding que emite view-frame para relaciones
  one-to-many
status: In Progress
assignee: []
created_date: '2026-09-16 10:38'
updated_date: '2026-09-17 18:26'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:cli'
  - 'mode:headless'
milestone: m-11
dependencies:
  - T-110
references:
  - T-102
priority: low
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el shell del detalle puede enlazar un input que el formulario no declara. El componente generado no compilaría, con NG8002.

Evidencia: tras T-102, `relationalFields` pasa por `isFormFieldRenderable`, que llama a `isAllowProperty` sin opciones, y `property-mappers.ts:476` devuelve `allowOneToManyRelationShip`, falso por defecto. Una relación one-to-many con widget se cae entonces de `relMeta` y el formulario deja de declarar su input `<rel>Options`. `partials/form/view-frame.eta:41` construye `ccRelMeta` directamente sobre `aggregateProperties`, sin ese filtro — solo excluye `grid-select-multiple-elements` —, así que el shell sigue emitiendo `[<rel>Options]="<rel>Options()"` sobre `<au-x-form>`. Hoy no se alcanza: en `cliter/` toda relación one-to-many con widget usa `grid-elements-manager`, que ambos lados excluyen. Latente, medido durante la revisión de T-102.

Hecho cuando: los dos lados deciden con el mismo criterio, y un test del generador impide que vuelvan a separarse.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/partials/form/view-frame.eta
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta
- packages/cli/test/codegen/frontend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El shell del detalle no emite un binding de opciones que el formulario no declara, para ninguna forma de relacion
- [ ] #2 Un test del generador cubre una relacion one-to-many con widget y falla si los dos lados vuelven a separarse
- [ ] #3 Ningun modulo existente cambia su salida generada
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
