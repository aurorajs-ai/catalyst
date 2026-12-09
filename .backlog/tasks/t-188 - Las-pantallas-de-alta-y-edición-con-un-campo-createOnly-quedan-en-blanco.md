---
id: T-188
title: Las pantallas de alta y edición con un campo createOnly quedan en blanco
status: Done
assignee: []
created_date: '2026-09-24 16:06'
updated_date: '2026-09-24 18:34'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:tools'
milestone: m-23
dependencies: []
references:
  - T-187
priority: high
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: /tools/custom-field-definition/new y /edit/:id se quedan en blanco. La regla createOnly del formulario generado lee el input requerido `mode` antes de que Angular se lo asigne, porque el botón de guardar del detalle consulta `form.signalForm().invalid()` antes que el formulario en la plantilla. Afecta a cualquier módulo que declare un campo createOnly.
Evidencia: consola del navegador en T-187 (2026-09-24): `NG0950: Input "mode" is required but no value is available yet` en `CustomFieldDefinitionFormComponent`, desde `disabled(path.type, { when: () => (this.transportMode() ?? this.mode()) === 'edit' })`.
Hecho cuando: la plantilla del generador emite una regla createOnly que no lee un input sin valor, y las dos rutas de custom-field-definition muestran el formulario.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta
- packages/cli/test/codegen/frontend/create-only-field-form.test.ts
- packages/cli/test/codegen/frontend/__fixtures__/snapshots/
- frontend/src/app/domains/admin/apps/tools/custom-field-definition/features/custom-field-definition-form.component.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La regla createOnly que emite la plantilla del formulario (y la variante embed) no lanza NG0950 cuando se evalúa antes de asignar los inputs
- [x] #2 Un test del generador falla con la plantilla actual y pasa con el arreglo
- [x] #3 /tools/custom-field-definition/new y /tools/custom-field-definition/edit/:id muestran el formulario sin errores en consola
- [x] #4 En edición, el campo type sigue desactivado; en alta, sigue editable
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
Cerrado a mano tras error_max_turns del intento 1 (rama task/T-188, commit be66ddc91, PR #311). Limpieza sobre el intento: fuera .catalyst-dev-mode, comentarios reducidos al porque, fuera el fixture create-only-table-i18n y su test (protegían una versión intermedia descartada que nunca llegó a main).

AC1 y AC3: medido en el navegador contra el backend local. Con main, /new en blanco y NG0950 dos veces. Con el arreglo, /new y /edit/64380c22-0d7d-4382-bd2f-d68db92921de muestran el formulario con 0 errores en consola.

AC2: pnpm --dir packages/cli test -- --grep "createOnly|custom-field capture" da 6 fallos con las plantillas de main y 156 en verde con el arreglo.

AC4: un MutationObserver registró disabled de Tipo desde su entrada en el DOM. En edición el primer valor es true y nunca cambia; en alta Tipo es editable.

Alternativa medida y descartada: leer la validez desde el shell con viewChild() sigue dando NG0950, porque el botón va antes que el formulario en la plantilla.

DoD: suite completa 3417 en verde, 0 fallos. Prettier correcto en el fichero del frontend; packages/cli queda fuera de PRETTIER_WORKSPACES. hr:lint-barrels sin violaciones.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Blocked (error_max_turns)
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-188/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-24 17:07
---
error_max_turns
Rama: task/T-188
Log: .backlog/.dispatch/T-188/intento-1/run.log
Rutas de la lista blanda tocadas por el intento (requieren lectura humana): packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta, packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta, packages/cli/test/codegen/frontend/create-only-field-form.test.ts, packages/cli/test/codegen/frontend/custom-field-value-form.test.ts, packages/cli/test/helpers/typecheck-rendered-frontend.ts, packages/cli/test/codegen/frontend/__fixtures__/blueprint/iam/create-only-table-i18n.aurora.yaml
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-24 18:34
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
