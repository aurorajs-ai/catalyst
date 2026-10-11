---
id: T-149
title: Subir facturas a mano con arrastre múltiple indicando la sociedad
status: Done
assignee: []
created_date: '2026-09-18 20:46'
updated_date: '2026-10-11 10:33'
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
- [x] #1 El diálogo acepta varios ficheros PDF, JPG y PNG por arrastre y rechaza otros formatos con mensaje
- [x] #2 La sociedad receptora es obligatoria y se aplica a todos los ficheros de la carga
- [x] #3 Un fichero que falla no impide subir los demás, y el diálogo muestra el resultado por fichero
- [x] #4 Revisión visual del diálogo hecha por una persona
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
Evidencia de los criterios de aceptación (rama task/T-149):
- AC1: supplier-document-upload.helpers.ts filtra por mimetype (PDF, JPEG, PNG); el diálogo nombra los rechazados en un aviso role=alert. Tests: helpers.spec y dialog.spec («rejects formats other than PDF/JPG/PNG…»).
- AC2: au-search-select obligatorio; legalEntityId viaja en cada mutación, sin tenantId ni businessPartnerId; se preselecciona si solo hay una sociedad. Backend: el handler exige legalEntityId, canal MANUAL. Tests: dialog.spec y handler spec.
- AC3: una mutación por fichero con ProgressUploaderService.uploadFiles; un fallo no detiene el resto. Por decisión del propietario, el resultado por fichero se ve en el panel compartido au-progress-uploader (un solo panel para toda la carga), no en el diálogo. Tests: dialog.spec («starts one upload per file…») y progress-uploader.service.spec.
- AC4: revisión visual hecha por el propietario el 2026-10-11, incluida la carga de 10 ficheros con nombres largos (contenido dentro del diálogo, lista con desplazamiento).
Verificación: frontend 4 ficheros / 26 tests en verde; backend supplier-document 18 ficheros / 226 tests en verde; Prettier y hr:lint-barrels sin violaciones.

PR: https://github.com/avvale/aurora-catalyst/pull/436

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #436
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-11 10:33
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
