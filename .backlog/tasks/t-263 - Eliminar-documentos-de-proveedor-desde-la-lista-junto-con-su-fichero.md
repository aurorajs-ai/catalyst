---
id: T-263
title: Eliminar documentos de proveedor desde la lista junto con su fichero
status: Done
assignee: []
created_date: '2026-10-12 21:21'
updated_date: '2026-10-13 19:42'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies: []
references:
  - T-259
priority: medium
type: feature
ordinal: 133001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la lista de documentos de proveedor permite rechazar, pero no eliminar. El borrado existe en la API, pero la celda de acciones personalizada nunca lo ofreció. Además, el borrado actual hace un DELETE de la fila y deja el fichero huérfano en el almacenamiento.
Evidencia: supplier-document-list-actions-cell.component.ts solo muestra Editar, Validar, Rechazar y Recuperar (su historial no tiene rastro de onDelete); business-partner-portal-delete-supplier-document-by-id.service.ts no llama a STORAGE_ACCOUNT_FILE_MANAGER. Detectado al probar T-259 (2026-10-12).
Hecho cuando: un usuario con permiso de borrado elimina un documento desde la lista, con confirmación, y su fichero desaparece del almacenamiento.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/supplier-document/application/delete/

Files to touch:
- backend/src/@app/business-partner-portal/supplier-document/application/delete/
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list-actions-cell.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list.component.ts
- frontend/public/i18n/business-partner-portal/en.json
- frontend/public/i18n/business-partner-portal/es.json
- blueprint/business-partner-portal/business-rules/supplier-document.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La lista muestra la acción Eliminar solo a quien tiene el permiso businessPartnerPortal.supplierDocument.delete
- [x] #2 Eliminar pide confirmación antes de borrar y refresca la lista al terminar
- [x] #3 El borrado elimina la fila y después el fichero del almacenamiento, en su lado privado (BR-BPP-SUPPLIER-DOCUMENT-004)
- [x] #4 Si falla el borrado del fichero, el documento queda borrado y el fallo se registra en el log
- [x] #5 Un documento sin fichero se elimina sin intentar borrar nada en el almacenamiento
- [x] #6 Una regla de negocio del catálogo de supplier-document recoge el borrado con sus casos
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
Evidencia de los criterios:
- #1 supplier-document-list-actions-cell.component.ts: canDelete() con hasPermission('businessPartnerPortal.supplierDocument.delete'); la acción solo se pinta dentro de @if (canDelete()).
- #2 supplier-document-list.component.ts: onRequestDelete abre el diálogo de confirmación compartido (PendingConfirmAction modo 'delete'); onConfirmAction llama a list.deleteById, muestra el toast y hace paginated.refetch().
- #3 business-partner-portal-delete-supplier-document-by-id.service.ts: deleteById y después fileManager.deleteFile con filename, relativePathSegments, containerName y la visibility guardada (privada). Tests: orden fila→fichero y descriptor privado.
- #4 mismo servicio: el fallo de deleteFile se captura y va a logger.error sin relanzar. Test: 'keeps the document deleted and logs the failure'.
- #5 mismo servicio: return temprano si file es null. Test: sin llamada al almacenamiento.
- #6 BR-BPP-SUPPLIER-DOCUMENT-019 en blueprint/business-partner-portal/business-rules/supplier-document.md (015-018 ya estaban ocupados); br:validate sin errores ni avisos.
DoD: tests acotados 10/10 en verde; Prettier limpio en back y front; hr:lint-barrels sin avisos en los ficheros del diff (326 avisos previos fuera del diff).
Verificación: judgment-day con dos jueces (frontera de datos cross-BC) APROBADO; /code-review medium con 3 hallazgos verificados y corregidos (diálogo de confirmación unificado, @rule en el frontend, JSDoc dentro de #region); re-juicio limpio.

## Registro de ejecución

- **Modo:** supervisada — tarea mode:supervised trabajada en sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: code-review, humano
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra (aviso de PR roja por deriva del espejo del CLI)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #447
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-13 19:42
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
