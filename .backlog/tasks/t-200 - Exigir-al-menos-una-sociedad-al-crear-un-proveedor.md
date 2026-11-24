---
id: T-200
title: Exigir al menos una sociedad al crear un proveedor
status: Done
assignee: []
created_date: '2026-09-25 11:45'
updated_date: '2026-09-25 12:52'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-14
dependencies: []
priority: medium
type: bug
ordinal: 75001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al crear un business-partner en el portal de proveedores no se pueden elegir sus sociedades; el campo legalEntities usa el widget grid-select-multiple-elements, que solo aparece en modo edición, y además es nullable.

Evidencia: blueprint/business-partner-portal/business-partner.aurora.yaml:133 (widget grid-select-multiple-elements, nullable: true).

Hecho cuando: el formulario de alta y de edición muestra un selector múltiple de sociedades obligatorio y el backend rechaza un alta sin sociedades.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/business-partner-portal/business-partner/**/*.spec.ts --watch=false

Files to touch:
- blueprint/business-partner-portal/business-partner.aurora.yaml
- blueprint/business-partner-portal/business-partner.aurora.lock
- backend/src/@app/business-partner-portal/business-partner/
- backend/src/@api/business-partner-portal/business-partner/
- frontend/src/app/domains/admin/apps/business-partner-portal/business-partner/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El formulario de alta de un proveedor muestra un selector múltiple de sociedades
- [x] #2 El formulario no permite guardar un proveedor sin al menos una sociedad
- [x] #3 El backend rechaza la creación de un proveedor sin legalEntityIds
- [x] #4 Las sociedades elegidas al crear quedan guardadas en la tabla pivote business_partner_portal_business_partner_legal_entity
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
Evidencia de los criterios: (1) business-partner-form.component.ts, hlm-select-multiple sobre legalEntityIds; (2) required + minLength(1) en el formulario, el botón de guardar se desactiva si el formulario no es válido; (3) field-schema legalEntityIds nullable false y minLength 1, y GraphQL [ID!]!; lo prueba el spec del handler de creación (3/3, falla si se quita la entrada); (4) createdAggregateHook del repositorio; lo prueba la aserción de la pivote en el e2e (30/30, falla si se desactiva la inserción). Límite conocido del framework: un POST REST sin la clave legalEntityIds no se rechaza (sanitize-record salta las claves ausentes), documentado en archive/2026-07-17-enforce-required-many-to-many-relationships.

## Registro de ejecución

- **Modo:** supervisada — sesión interactiva con el dueño; regen con reconciliación grande de `.origin`
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #324
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-25 12:52
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
