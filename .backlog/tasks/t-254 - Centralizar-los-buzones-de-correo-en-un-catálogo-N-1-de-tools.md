---
id: T-254
title: 'Centralizar los buzones de correo en un catálogo N:1 de tools'
status: In Progress
assignee: []
created_date: '2026-10-09 08:53'
updated_date: '2026-10-27 14:35'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:tools'
milestone: m-27
dependencies:
  - T-253
references:
  - T-253
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 124001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cada BC que usa buzones guarda su propia conexión. La sociedad del portal guarda proveedor, dirección y credenciales del buzón en sus columnas, y el SMTP de salida es una configuración global por variables de entorno. Cuando el sistema de distribución logística migre a Aurora Catalyst, nadie podrá cambiar un buzón ni probar su conectividad en un solo sitio.
Evidencia: decidido en /opsx:explore de T-253 (2026-10-09). El segundo consumidor es real: el sistema de distribución logística usa buzones y va a migrar a Aurora Catalyst. SMTP global en backend/src/@aurora/modules/mailer/mailer-smtp-transport.service.ts:16-22.
Hecho cuando: un catálogo de buzones en el BC tools guarda buzones de entrada (Microsoft 365, IMAP) y de salida (SMTP), prueba su conectividad desde su pantalla, y cualquier BC referencia un buzón por id (N:1) en lugar de guardar la conexión.

Empezar al iniciar la migración de distribución logística: entonces se mide qué necesita (entrada, salida o ambas, buzones compartidos). El puerto MailboxReaderService y sus adaptadores no cambian: el catálogo solo decide de dónde sale el MailboxConnection. Incluye migrar los campos de buzón de la sociedad a filas del catálogo.

Va supervisada: crea un módulo nuevo en tools y un puerto entre BC, artefactos arquitectónicos que necesitan la aprobación del propietario.
Artefactos nuevos permitidos: ninguno sin pasar la Architectural Artifact Gate en /opsx:explore.

Test command: pnpm --filter aurora-back test src/@app/tools/

Files to touch:
- cliter/tools/
- cliter/business-partner-portal/legal-entity.aurora.yaml
- backend/src/@app/tools/
- backend/src/@config/mailbox/
- backend/src/@app/business-partner-portal/legal-entity/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un catálogo de buzones en tools guarda buzones de entrada (Microsoft 365, IMAP, Google) y de salida (SMTP, Microsoft 365, Google), con las credenciales cifradas
- [ ] #2 La pantalla del catálogo prueba la conectividad de un buzón
- [ ] #3 Un BC referencia un buzón por id (N:1) y no guarda la conexión
- [ ] #4 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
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
created: 2026-10-27 10:37
---
Criterio de aceptación #4 (migración de datos de buzones de las sociedades) retirado. Medida 2026-10-27: la base compartida tiene 10 sociedades y 0 con buzón configurado; el propietario confirma que ningún entorno tiene buzones configurados. El cambio solo borra las columnas de buzón de la sociedad y añade mailboxId. Diseño cerrado en /opsx:explore; cambio OpenSpec: add-tools-mailbox-catalog. Artefactos aprobados por el propietario en la Architectural Artifact Gate: módulo tools/mailbox, bridge @bridges/tools/mailbox/ y lado de salida en @aurora/modules/mailbox/.
---
<!-- COMMENTS:END -->
