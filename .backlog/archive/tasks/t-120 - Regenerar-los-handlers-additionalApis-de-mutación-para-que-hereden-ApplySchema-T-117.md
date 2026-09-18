---
id: T-120
title: >-
  Regenerar los handlers additionalApis de mutación para que hereden
  @ApplySchema (T-117)
status: To Do
assignee: []
created_date: '2026-09-17 23:04'
updated_date: '2026-09-18 06:02'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:multiple'
milestone: m-12
dependencies: []
references:
  - openspec/changes/emit-apply-schema-in-additional-apis-template/design.md
priority: medium
type: chore
ordinal: 109500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: T-117 añade `@ApplySchema` a la plantilla de handlers `additionalApis`, pero no
regenera ningún módulo existente — 32 handlers de mutación ya generados en disco se quedan sin
validar hasta que alguien los regenere.

Evidencia: inventario completo (48 entradas declaradas, 22 esquemas, 32 con handler en disco) en
`openspec/changes/emit-apply-schema-in-additional-apis-template/design.md`, sección "Pending
regeneration inventory" (D4).

Hecho cuando: cada módulo del inventario se regenera con
`catalyst generate back module --name=<bc>/<mod> --force` y su `.origin` se reconcilia hunk a
hunk (nunca `origin accept` sobre un directorio) — con atención especial a los dos subconjuntos
no mecánicos que el inventario señala: los módulos con `readOnly: true` y
`dashboard/layout/save-my-layout` (payload fuera del argumento 0).

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@app/ (regeneración módulo a módulo — ver el inventario completo en design.md)
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los 9 módulos que declaran readOnly:true (biller/billing-run x3, iam/account, production-planning/production-order-header, production-planning/production-order-position, tools/migration x3, tools/procedure x4) se regeneran revisando el .origin campo a campo antes de aceptar, por el riesgo de colisión con el rechazo readOnly.
- [ ] #2 El handler dashboard/layout/save-my-layout se regenera con atención especial: su payload está en el argumento 1, no en el 0, así que el .origin propuesto sanea account en vez de payload hasta que se re-firme la función.
- [ ] #3 Los handlers ya refinados a mano en business-partner-portal/supplier-document (upload-files, upload-files-tenant, reject, validate, recover) generan un .origin que se reconcilia conservando la lógica de negocio existente.
- [ ] #4 Los 16 módulos sin handler generado (ver inventario) quedan documentados como sin acción hasta su primera generación.
- [ ] #5 Cada módulo regenerado pasa pnpm --filter aurora-back test en verde tras la reconciliación.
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
Archivada el 2026-09-18 por YAGNI, decisión del responsable del tablero. Medido sobre los 32 handlers: 9 son esqueletos vacíos con el TODO de la plantilla, 7 (tools/migration y tools/procedure) no inyectan ningún servicio de escritura, y 13 escriben valores que calcula el servidor, no campos del payload; en esos 29 el decorador no protege nada. En biller/launch-billing-run el decorador rompe el lanzamiento: su payload lleva period y launchedByAccountId, los dos readOnly en el YAML, y el saneado rechaza toda clave readOnly presente. Solo ganan algo los dos handlers upload-files de business-partner-portal/supplier-document (hallazgos 8 y 9 de doc-7, riesgo alto), y ese BC se revisa y ajusta en el rehecho anunciado desde el 2026-09-17. Pendiente que hereda ese trabajo: si esos dos handlers se ajustan a mano y no se regeneran, el decorador no llega solo; hay que añadir @ApplySchema con BusinessPartnerPortalSupplierDocumentFieldSchema en esa revisión. El coste descartado eran 32 regeneraciones con --force y la reconciliación de sus .origin.
<!-- SECTION:NOTES:END -->
