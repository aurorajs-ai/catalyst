---
id: T-188
title: Las pantallas de alta y edición con un campo createOnly quedan en blanco
status: In Progress
assignee: []
created_date: '2026-09-24 16:06'
updated_date: '2026-09-24 17:38'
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
- [ ] #1 La regla createOnly que emite la plantilla del formulario (y la variante embed) no lanza NG0950 cuando se evalúa antes de asignar los inputs
- [ ] #2 Un test del generador falla con la plantilla actual y pasa con el arreglo
- [ ] #3 /tools/custom-field-definition/new y /tools/custom-field-definition/edit/:id muestran el formulario sin errores en consola
- [ ] #4 En edición, el campo type sigue desactivado; en alta, sigue editable
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-24 17:07
---
error_max_turns
Rama: task/T-188
Log: .backlog/.dispatch/T-188/intento-1/run.log
Rutas de la lista blanda tocadas por el intento (requieren lectura humana): packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta, packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta, packages/cli/test/codegen/frontend/create-only-field-form.test.ts, packages/cli/test/codegen/frontend/custom-field-value-form.test.ts, packages/cli/test/helpers/typecheck-rendered-frontend.ts, packages/cli/test/codegen/frontend/__fixtures__/cliter/iam/create-only-table-i18n.aurora.yaml
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---
<!-- COMMENTS:END -->
