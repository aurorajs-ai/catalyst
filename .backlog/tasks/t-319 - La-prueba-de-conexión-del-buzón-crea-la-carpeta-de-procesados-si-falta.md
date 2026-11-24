---
id: T-319
title: La prueba de conexión del buzón crea la carpeta de procesados si falta
status: Done
assignee: []
created_date: '2026-10-28 08:48'
updated_date: '2026-10-28 09:34'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/552'
priority: medium
type: feature
ordinal: 194001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en la sociedad, «Probar conexión del buzón» falla con FOLDER_NOT_FOUND cuando el buzón no tiene la carpeta Inbox/Processed, y el administrador tiene que crearla a mano en el proveedor de correo.

Evidencia: business-partner-portal-test-mailbox-connection-legal-entity.handler.ts comprueba [Inbox, Inbox/Processed] con MailboxReaderService.testConnection y no escribe nada; el puerto no sabe crear carpetas. CONTEXT.md: «Inbox/Processed debe existir en el buzón».

Hecho cuando: la prueba crea Inbox/Processed si falta (IMAP, Google y Microsoft 365), responde success con la lista de carpetas creadas y la pantalla lo indica. Si falta Inbox, la prueba sigue fallando.

Test command: pnpm --filter aurora-back test src/@aurora/modules/mailbox/ src/@app/business-partner-portal/legal-entity/application/test-mailbox-connection/

Files to touch:
- backend/src/@aurora/modules/mailbox/
- backend/src/@config/mailbox/
- backend/src/@app/business-partner-portal/legal-entity/application/test-mailbox-connection/
- backend/src/@api/business-partner-portal/legal-entity/
- backend/src/@api/graphql.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/
- frontend/src/app/aurora.types.ts
- frontend/public/i18n/business-partner-portal/
- blueprint/business-partner-portal/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El puerto MailboxReaderService puede crear una carpeta por ruta, con implementación en IMAP (Google hereda) y Microsoft 365, cubierta por tests
- [x] #2 La prueba de conexión crea Inbox/Processed cuando falta y devuelve success: true con createdFolders: ["Inbox/Processed"]
- [x] #3 Si Inbox no existe, la prueba falla con FOLDER_NOT_FOUND y no crea nada
- [x] #4 Con la carpeta ya presente, la prueba no crea nada y createdFolders va vacío
- [x] #5 La pantalla de la sociedad muestra un aviso traducido que nombra la carpeta creada
- [x] #6 El comentario del handler y CONTEXT.md describen el nuevo comportamiento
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
Evidencia de los criterios: juez ciego con veredicto de conformidad 6/6 (port mailbox-reader.service.ts, imap/microsoft-365 ensureFolder, handler test-mailbox-connection, legal-entity-detail.component.ts + i18n, CONTEXT.md). Microsoft 365 informa un Inbox inexistente como MAILBOX_UNREACHABLE (mapeo previo, sin cambios).

## Registro de ejecución

- **Modo:** supervisada — sesión interactiva con el desarrollador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #552
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-28 09:34
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
