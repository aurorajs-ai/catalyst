---
id: T-316
title: >-
  Indicador de campos personalizados por línea de factura, sin menú de tres
  puntos
status: Done
assignee: []
created_date: '2026-10-26 09:15'
updated_date: '2026-10-26 09:41'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies:
  - T-315
priority: medium
type: enhancement
ordinal: 191001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: para saber si una línea de la factura de compra tiene datos en sus campos personalizados hay que abrir el menú «⋮» línea a línea y desplegarlos.

Evidencia: petición del dueño en sesión (2026-10-26) al revisar la factura 2026/000001; hoy la rejilla solo los muestra con «Mostrar campos personalizados» del menú (frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.ts).

Hecho cuando: cada línea con campos personalizados muestra un icono con un badge del número de campos con valor, que despliega los campos al pulsarlo; el menú «⋮» desaparece y en edición borrar la línea es un botón de papelera.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.ts
- frontend/public/i18n/business-partner-portal/es.json
- frontend/public/i18n/business-partner-portal/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La rejilla de líneas tiene una columna estrecha sin título que solo aparece cuando la línea tiene campos personalizados definidos
- [x] #2 Cada línea muestra un icono con un badge del número de sus campos personalizados con valor; con 0 no se muestra número
- [x] #3 Al pulsar el icono se despliegan y se pliegan los campos personalizados de esa línea, como hoy
- [x] #4 El menú «⋮» de las líneas desaparece; en edición, un botón con icono de papelera borra la línea
- [x] #5 El icono y la papelera tienen aria-label traducido en es.json y en.json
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
Evidencia de los criterios: purchase-invoice-lines-grid.component.ts (cabecera con icono y tooltip; toggle con badge y aria-expanded; botón line-delete en edición; columnCount) y su spec (conteo, despliegue, ausencia sin definiciones, etiquetas traducidas, colspan); es.json/en.json (LineCustomFields, LineCustomFieldsFilled, DeleteLine).

## Registro de ejecución

- **Modo:** supervisada — sesión interactiva con el dueño
- **Resultado del intento 1:** PR abierta
- **Rondas de corrección:** 1 — revisor: juez ciego + /code-review medium (regla de vacío duplicada, icono sin texto visible, tests tautológicos, JSDoc largo)
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: decisión (despliegue, menú, vía directa) y diseño (icono en cabecera)
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-26 09:41
---
PR mergeado: tarea completada.
---

created: 2026-10-26 09:41
---
rama task/T-316 NO borrada: conserva commits que no están en origin/main (posible push de rescate sobre una PR ya mergeada — T-6.3). Revísala a mano antes de borrarla.
---
<!-- COMMENTS:END -->
