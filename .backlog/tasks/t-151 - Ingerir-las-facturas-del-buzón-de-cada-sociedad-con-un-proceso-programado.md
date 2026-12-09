---
id: T-151
title: Ingerir las facturas del buzón de cada sociedad con un proceso programado
status: Done
assignee: []
created_date: '2026-09-18 20:46'
updated_date: '2026-10-10 07:43'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies:
  - T-128
  - T-129
  - T-132
  - T-146
  - T-150
  - T-253
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 29001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F1) revisa de forma programada el buzón de cada sociedad, convierte cada adjunto en un documento recibido y salta la sociedad cuya configuración falla, avisando.
Evidencia: PRD IAG7 F1 y F13; LacremStockScheduler es el patrón de cron existente.
Hecho cuando: un correo nuevo con un PDF en el buzón de una sociedad produce un documento recibido con canal correo y el correo queda procesado.

Proveedor del buzón (decidido en /opsx:explore de T-253, 2026-10-09): cada sociedad elige su adaptador. La sociedad declara mailboxProvider y el consumidor lo pasa en MailboxConnection.provider; el despachador de @config/mailbox (T-253) resuelve el adaptador. Las credenciales siguen siendo un JSON opaco en mailboxCredentials, con el formato del adaptador elegido.

Test command: pnpm --filter aurora-back test business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
- backend/src/@app/business-partner-portal/legal-entity/
- backend/src/@api/business-partner-portal/legal-entity/
- blueprint/business-partner-portal/legal-entity.aurora.yaml
- blueprint/business-partner-portal/business-rules/legal-entity.md
- frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El intervalo del proceso es configurable y cada sociedad se procesa en su propio job de cola
- [x] #2 Solo los adjuntos PDF, JPG y PNG crean documento; el mismo fichero dos veces se detecta por fileHash
- [x] #3 El correo se marca como procesado solo después de guardar todos sus adjuntos
- [x] #4 Una sociedad con credenciales ausentes o inválidas se salta, queda con configuración incompleta y emite ese aviso, sin parar a las demás
- [x] #5 La ficha de la sociedad prueba la conexión al buzón con una additionalApi declarada en el YAML
- [x] #6 Cada adjunto crea su documento con el servicio de recepción de T-146, que encola la extracción
- [x] #7 La sociedad declara mailboxProvider (MICROSOFT_365 | IMAP) y la conexión lo lleva al puerto; isConfigurationComplete lo exige (BR-BPP-LEGAL-ENTITY-001 actualizada)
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
Evidencia de los criterios (rama task/T-151; revisión de seguridad, dos jueces ciegos, dos re-juicios y /code-review medium):
- AC1: `business-partner-portal-mailbox-ingestion.scheduler.ts` con `@Cron(BPP_MAILBOX_INGESTION_CRON ?? '*/15 * * * *')` y `BPP_MAILBOX_INGESTION_ENABLED`; un job BullMQ por sociedad (jobId `<id>_<minuto>`) en la cola `business-partner-portal-mailbox-ingestion`. Tests: `scheduler.spec.ts`.
- AC2: `mailbox-attachment.function.ts` acepta PDF, JPG y PNG (PDF inline sí, imagen inline no; `application/octet-stream` por extensión); deduplicación global por SHA-256 en `fileHash`. Tests: `mailbox-attachment.function.spec.ts` y `mailbox-ingestion.service.spec.ts`.
- AC3: `ingestMessage` mueve el correo a `Inbox/Processed` solo después de tratar todos sus adjuntos; un fallo deja el correo en `Inbox`. Test: 'does NOT move the mail when a later attachment fails'.
- AC4: credenciales ausentes, rechazadas (`INVALID_CREDENTIALS`) o no descifrables guardan `isConfigurationComplete = false` y avisan con `INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` (variante sin factura); cada sociedad va en su propio job. Tests: bloque 'credentials' de `mailbox-ingestion.service.spec.ts` y `notice-notification.service.spec.ts`.
- AC5: additionalApi `business-partner-portal/legal-entity/test-mailbox-connection` en `legal-entity.aurora.yaml`; handler, REST y GraphQL; botón en `legal-entity-detail.component.ts`. Una prueba con éxito recalcula el indicador. Tests: `test-mailbox-connection` `handler.spec.ts`.
- AC6: cada adjunto crea su documento con `BusinessPartnerPortalSupplierDocumentReceptionService` (canal EMAIL, estado UPLOADED), que encola la extracción. Test: 'creates the document received by EMAIL, UPLOADED...'.
- AC7: campo `mailboxProvider` (MICROSOFT_365 | IMAP) y migración `20261009210745`; `legal-entity-mailbox-connection.function.ts` lo pasa a `MailboxConnection.provider`; la función de completitud lo exige. BR-BPP-LEGAL-ENTITY-001 derogada y sustituida por BR-BPP-LEGAL-ENTITY-003.

Decisiones del propietario: el job escribe `false` cuando el buzón rechaza las credenciales; el indicador vuelve a `true` al guardar la sociedad o con una prueba de conexión con éxito.

Verificación: suite completa del backend verde (5074 tests en la primera ronda); `business-partner-portal/shared` y `legal-entity` 547/547 tras la última corrección; sonda `app.e2e` verde; `br:validate` 0 errores y 0 avisos; `ngc` sin errores.

Riesgo aceptado (seguridad, bajo): con el permiso `legalEntity.update` se puede apuntar el host IMAP a una red interna y sondear puertos con la prueba de conexión.

Requisito de despliegue: la carpeta `Inbox/Processed` debe existir en cada buzón.

PR: https://github.com/avvale/aurora-catalyst/pull/432

## Registro de ejecución

- **Modo:** supervisada — sesión interactiva lanzada con /task por el propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #432
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-10 07:43
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
