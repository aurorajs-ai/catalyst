---
id: T-251
title: Pulir la interfaz del panel del motor de reglas
status: To Do
assignee: []
created_date: '2026-10-08T12:12:00Z'
updated_date: '2026-12-28T11:41:14Z'
field_updated_at:
  labels: '2026-12-28T11:41:14.327Z'
labels:
  - tier:medium
  - path:direct
  - mode:supervised
  - bc:rules-engine
milestone: m-17
dependencies:
  - T-293
  - T-298
  - T-299
references:
  - openspec/changes/add-rules-engine-decision-tables
priority: medium
type: enhancement
ordinal: 121001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el panel de reglas (listado y detalle, T-139) funciona, pero algunos conceptos cuestan de entender a primera vista y el acabado visual es mejorable.
Evidencia: pasada visual del propietario en T-139 (2026-10-08): dudas sobre cómo se combinan las condiciones, qué son los valores permitidos y de dónde sale el valor de un campo; pidió ayudas «i» con tooltip y aplazó el pulido a esta tarea.
Hecho cuando: el panel explica sus conceptos con tooltips y pasa una revisión visual con layout-design-system y Spartan aprobada por el propietario.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/automation/rules-engine-definition/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/automation/rules-engine-definition/
- frontend/public/i18n/automation/en.json
- frontend/public/i18n/automation/es.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Las etiquetas del detalle llevan un icono «i» con tooltip (Helm): nombre, condiciones, campo, operador, valores permitidos, acciones, reglas (filas) y activa; los textos los aprueba el propietario antes de implementarlos
- [ ] #2 El texto del tooltip del nombre es «Elige un nombre para identificar la regla que vas a crear.»
- [ ] #3 El listado y el detalle pasan una revisión con layout-design-system y Spartan (espaciado, jerarquía, estados vacíos y de carga), y el propietario la confirma en las notas
- [ ] #4 Todos los textos nuevos están en en y es en el scope automation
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
created: 2026-10-19 10:35
---
Depende de T-293: T-293 cambia el editor de la tabla de decisión (valores de lista para IN / NOT_IN) en frontend/src/app/domains/admin/apps/automation/, el mismo directorio que esta tarea pule. Pulir antes obligaría a pulir dos veces.
---
<!-- COMMENTS:END -->
