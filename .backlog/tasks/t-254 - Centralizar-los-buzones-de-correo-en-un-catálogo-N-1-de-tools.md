---
id: T-254
title: 'Centralizar los buzones de correo en un catálogo N:1 de tools'
status: Done
assignee: []
created_date: '2026-10-09 08:53'
updated_date: '2026-10-28 07:54'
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
- blueprint/tools/
- blueprint/business-partner-portal/legal-entity.aurora.yaml
- backend/src/@app/tools/
- backend/src/@config/mailbox/
- backend/src/@app/business-partner-portal/legal-entity/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un catálogo de buzones en tools guarda buzones de entrada (Microsoft 365, IMAP, Google) y de salida (SMTP, Microsoft 365, Google), con las credenciales cifradas
- [x] #2 La pantalla del catálogo prueba la conectividad de un buzón
- [x] #3 Un BC referencia un buzón por id (N:1) y no guarda la conexión
- [x] #4 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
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
Evidencia de los criterios de aceptación (2026-10-28, cambio OpenSpec add-tools-mailbox-catalog):
- AC #1: blueprint/tools/mailbox.aurora.yaml:44-51 (inboundProvider: GOOGLE, IMAP, MICROSOFT_365), :75-82 (outboundProvider: GOOGLE, MICROSOFT_365, SMTP), :55-56 y :86-87 (inboundSecret y outboundSecret de tipo encrypted; ninguna lectura los devuelve). Migración 20261027151534_add-tools-mailbox aplicada en la copia aurora-catalyst-dev_e2e.
- AC #2: handlers backend/src/@app/tools/mailbox/application/test-inbound-connection/ y test-outbound-connection/; pantalla frontend/src/app/domains/admin/apps/tools/mailbox/features/mailbox-detail.component.ts:206-211 y mailbox-list.component.ts:244-255. La prueba de salida envía un correo real y marca VERIFIED.
- AC #3: blueprint/business-partner-portal/legal-entity.aurora.yaml:188-200 (mailboxId many-to-one -> tools/mailbox, index unique, onDelete restrict); las columnas mailboxProvider, mailboxAddress, mailboxCredentials e isConfigurationComplete desaparecen. Medido en la copia _e2e: borrar un buzón vinculado da 23503 y 409 tools.error.mailboxInUse; compartir un buzón da 23505 y 409 Errors.UniqueConstraint (field mailbox_id). Suite backend/test/acceptance/tools/mailbox-catalog.e2e-spec.ts: 14/14.
- AC #4: /security-review en contexto fresco (tarea 12.3): 0 hallazgos. judgment-day (12.4): APPROVED tras corregir un BLOCKER (envío sin html), un CRITICAL (buzón compartido entre sociedades) y avisos; /code-review high: 10 hallazgos, 2 corregidos en el generador y el resto INFO.
- DoD #1: pnpm --filter aurora-back test src/@app/tools/ -> 42 ficheros, 325 tests en verde.
- DoD #2: Prettier en verde sobre el diff (las snapshot.json de drizzle-kit quedan sin formatear, igual que en main). hr:lint-barrels: los 7 hallazgos manuales están fuera del diff; el diff solo añade un hallazgo informativo de fichero generado (import E4 del schema de tools/mailbox), que no cuenta para el código de salida.

PR abierta: https://github.com/avvale/aurora-catalyst/pull/550

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #550
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-27 10:37
---
Criterio de aceptación #4 (migración de datos de buzones de las sociedades) retirado. Medida 2026-10-27: la base compartida tiene 10 sociedades y 0 con buzón configurado; el propietario confirma que ningún entorno tiene buzones configurados. El cambio solo borra las columnas de buzón de la sociedad y añade mailboxId. Diseño cerrado en /opsx:explore; cambio OpenSpec: add-tools-mailbox-catalog. Artefactos aprobados por el propietario en la Architectural Artifact Gate: módulo tools/mailbox, bridge @bridges/tools/mailbox/ y lado de salida en @aurora/modules/mailbox/.
---

created: 2026-10-28 07:54
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
