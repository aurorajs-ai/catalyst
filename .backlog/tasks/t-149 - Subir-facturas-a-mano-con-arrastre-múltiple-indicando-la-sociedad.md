---
id: T-149
title: Subir facturas a mano con arrastre múltiple indicando la sociedad
status: In Progress
assignee: []
created_date: '2026-09-18 20:46'
updated_date: '2026-10-11 08:18'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies:
  - T-128
  - T-129
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 27001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F2) ofrece la carga manual como canal alternativo al correo: una o varias facturas por arrastre, indicando la sociedad receptora.
Evidencia: PRD IAG7 F2; supplier-document-upload-dialog.component.ts ya sube un fichero con la additionalApi upload-files.
Hecho cuando: un usuario de back-office arrastra varios ficheros, elige la sociedad y cada fichero crea un documento recibido con canal manual.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/
- backend/src/@app/business-partner-portal/supplier-document/
- backend/src/@api/business-partner-portal/supplier-document/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El diálogo acepta varios ficheros PDF, JPG y PNG por arrastre y rechaza otros formatos con mensaje
- [ ] #2 La sociedad receptora es obligatoria y se aplica a todos los ficheros de la carga
- [ ] #3 Un fichero que falla no impide subir los demás, y el diálogo muestra el resultado por fichero
- [ ] #4 Revisión visual del diálogo hecha por una persona
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
