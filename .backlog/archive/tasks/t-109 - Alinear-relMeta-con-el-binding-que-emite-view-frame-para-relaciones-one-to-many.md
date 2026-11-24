---
id: T-109
title: >-
  Alinear relMeta con el binding que emite view-frame para relaciones
  one-to-many
status: Done
assignee: []
created_date: '2026-09-16 10:38'
updated_date: '2026-09-17 20:32'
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

Evidencia: tras T-102, `relationalFields` pasa por `isFormFieldRenderable`, que llama a `isAllowProperty` sin opciones, y `property-mappers.ts:476` devuelve `allowOneToManyRelationShip`, falso por defecto. Una relación one-to-many con widget se cae entonces de `relMeta` y el formulario deja de declarar su input `<rel>Options`. `partials/form/view-frame.eta:41` construye `ccRelMeta` directamente sobre `aggregateProperties`, sin ese filtro — solo excluye `grid-select-multiple-elements` —, así que el shell sigue emitiendo `[<rel>Options]="<rel>Options()"` sobre `<au-x-form>`. Hoy no se alcanza: en `blueprint/` toda relación one-to-many con widget usa `grid-elements-manager`, que ambos lados excluyen. Latente, medido durante la revisión de T-102.

Hecho cuando: los dos lados deciden con el mismo criterio, y un test del generador impide que vuelvan a separarse.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/partials/form/view-frame.eta
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta
- packages/cli/test/codegen/frontend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El shell del detalle no emite un binding de opciones que el formulario no declara, para ninguna forma de relacion
- [x] #2 Un test del generador cubre una relacion one-to-many con widget y falla si los dos lados vuelven a separarse
- [x] #3 Ningun modulo existente cambia su salida generada
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Alinear view-frame.eta y view-frame-tabbed.eta con isFormFieldRenderable, la misma funcion que usa el formulario. Antes calculaban ccRelMeta filtrando aggregateProperties en crudo por relationship mas RELATIONAL_TYPES, sin pasar por isAllowProperty. Una relacion one-to-many con widget pasaba ese filtro pero el formulario la descartaba, asi que el shell emitia un binding de opciones sobre un input inexistente. Ahora ambos partials calculan emittedFormFields con getFormDetailFieldsProperties mas isFormFieldRenderable, igual que el componente de formulario. Test nuevo view-frame-rel-meta-parity.test.ts recorre todos los widgets relacionales para one-to-many y many-to-one y compara el shell contra el formulario usando isFormFieldRenderable como arbitro independiente.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC1: view-frame.eta y view-frame-tabbed.eta ahora calculan ccRelMeta a partir de getFormDetailFieldsProperties mas isFormFieldRenderable, la misma funcion que usa el formulario en __module_name__-form.component.ts.eta. Verificado con el test nuevo view-frame-rel-meta-parity.test.ts, 16 casos en verde tras pnpm cli:test (2928 passing, 0 failing).

AC2: test/codegen/frontend/view-frame-rel-meta-parity.test.ts recorre todo WidgetType relacional cruzado con relationship one-to-many y many-to-one. Usa isFormFieldRenderable como arbitro independiente y compara la declaracion del input en el formulario contra el binding emitido por ambos partials del shell. Si un lado vuelve a filtrar por su cuenta, el test falla.

AC3: en blueprint toda relacion one-to-many con widget usa grid-elements-manager, que nunca estuvo en RELATIONAL_TYPES ni antes ni despues del cambio, asi que ese caso ya quedaba fuera de ccRelMeta. Para relaciones many-to-one y many-to-many el formulario ya aplicaba getFormDetailFieldsProperties mas isFormFieldRenderable, asi que si algun modulo real hubiera dependido de la diferencia ya estaria roto hoy en el formulario. La suite completa pnpm cli:test se mantiene en 2928 passing, 0 failing, sin ningun test de salida existente alterado.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-109/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-17 18:45
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/246
---

created: 2026-09-17 20:32
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
