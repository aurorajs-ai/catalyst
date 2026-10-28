---
id: T-319
title: La prueba de conexión del buzón crea la carpeta de procesados si falta
status: In Progress
assignee: []
created_date: '2026-10-28 08:48'
updated_date: '2026-10-28 08:48'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies: []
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
- cliter/business-partner-portal/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El puerto MailboxReaderService puede crear una carpeta por ruta, con implementación en IMAP (Google hereda) y Microsoft 365, cubierta por tests
- [ ] #2 La prueba de conexión crea Inbox/Processed cuando falta y devuelve success: true con createdFolders: ["Inbox/Processed"]
- [ ] #3 Si Inbox no existe, la prueba falla con FOLDER_NOT_FOUND y no crea nada
- [ ] #4 Con la carpeta ya presente, la prueba no crea nada y createdFolders va vacío
- [ ] #5 La pantalla de la sociedad muestra un aviso traducido que nombra la carpeta creada
- [ ] #6 El comentario del handler y CONTEXT.md describen el nuevo comportamiento
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
