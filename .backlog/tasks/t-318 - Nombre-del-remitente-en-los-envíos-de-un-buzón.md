---
id: T-318
title: Nombre del remitente en los envíos de un buzón
status: Done
assignee: []
created_date: '2026-10-28 08:06'
updated_date: '2026-10-28 08:44'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:tools'
milestone: m-27
dependencies: []
references:
  - T-254
priority: medium
type: feature
ordinal: 193001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los correos enviados por un buzón del catálogo salen solo con la dirección (facturas@empresa.com), sin un nombre de remitente visible para el destinatario.

Evidencia: tools-mailbox-sender.service.ts envía con `from: mailbox.address`; el campo `name` del buzón es solo una etiqueta para administradores (blueprint/tools/mailbox.aurora.yaml:29). Meter el nombre en el JSON del secreto SMTP se descartó: el secreto no se lee de vuelta y solo cubriría SMTP.

Hecho cuando: el buzón tiene una columna opcional `senderName` y, si tiene valor, los correos salen como «senderName <address>» con cualquier proveedor de salida.

Test command: pnpm --filter aurora-back test src/@app/tools/mailbox/

Files to touch:
- blueprint/tools/mailbox.aurora.yaml
- blueprint/tools/business-rules/mailbox.md
- backend/src/@app/tools/mailbox/
- backend/src/@api/tools/mailbox/
- backend/src/@api/graphql.ts
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/tools/mailbox/
- frontend/src/app/aurora.types.ts
- frontend/public/i18n/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El buzón tiene una columna opcional senderName (varchar) declarada en blueprint/tools/mailbox.aurora.yaml, con su migración generada
- [x] #2 Si senderName tiene valor, el correo sale con el remitente «senderName <address>»; si está vacío, el remitente es solo la dirección
- [x] #3 El llamante del puerto TOOLS_MAILBOX_SENDER sigue sin poder elegir el remitente (BR-TOOLS-MAILBOX-003 sigue vigente)
- [x] #4 El formulario del buzón permite ver y editar el nombre del remitente, con su traducción en en y es
- [x] #5 Tests unitarios del servicio de envío cubren el remitente con nombre y sin nombre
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
Ajuste adyacente aprobado por el dueño en sesión: el menú «Mailboxes» se coloca encima de «CustomFields» en frontend/src/app/domains/admin/apps/tools/tools.navigation.ts. El CLI no reordena entradas existentes (code-writer.ts generateFrontNavigation solo añade si falta la URL).

Ajuste adyacente aprobado por el dueño en sesión: en el formulario del buzón (mailbox-form.component.ts) el campo «Nombre» pasa encima de «Dirección».

Evidencia de los criterios:
- AC1: blueprint/tools/mailbox.aurora.yaml (senderName varchar 128 nullable, detailSort 25); migración 20261028080826_add-tools-mailbox-sender-name (ADD COLUMN sender_name varchar(128)).
- AC2: tools-mailbox-sender.service.ts:97-100 (from = { name, address } con senderName; si no, address).
- AC3: el remitente sale solo del buzón guardado; el adaptador copia campo a campo. BR-TOOLS-MAILBOX-003 derogada y sustituida por BR-TOOLS-MAILBOX-004 (incluye el nombre); citas @rule movidas a BR-004.
- AC4: mailbox-form.component.ts (campo senderName, maxLength 128); i18n tools/en.json Sender name, tools/es.json Nombre del remitente.
- AC5: tools-mailbox-sender.service.spec.ts, tests de remitente con nombre y sin nombre (null y vacío). Tests del buzón: 93/93.
Revisión: judgment-day con dos jueces (3 hallazgos verificados y corregidos, 1 refutado), re-juicio APPROVED; /code-review medium. br:validate 0 errores, 0 avisos.

## Registro de ejecución

- **Modo:** supervisada — lleva una migración y se trabajó en sesión interactiva con el dueño
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #551
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-28 08:44
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
