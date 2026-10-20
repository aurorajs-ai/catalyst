---
id: T-257
title: >-
  Permitir asunto y cuerpo propios en el reenvío del PDF y repartir por código
  con una regla por código
status: In Progress
assignee: []
created_date: '2026-10-11 08:13'
updated_date: '2026-10-20 17:17'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-20
dependencies:
  - T-138
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 127001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: FORWARD_PDF (T-138) envía el PDF con un asunto y un cuerpo fijos en inglés (business-partner-portal-purchase-invoice-header-pdf-forwarder.service.ts:75-76). Una regla no puede cambiar ese texto, y el correo llega a buzones de clientes que no esperan inglés.
Evidencia: la acción solo declara el parámetro recipients (business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:217-227); el motor ya admite parámetros TEXT (automation-rules-engine-declaration.validator.ts:13).
Hecho cuando: una regla FORWARD_PDF puede llevar un asunto y un cuerpo propios, y sin ellos el correo sale con el texto actual.

Decisión de la exploración (2026-10-20, propietario): el reparto por código de IAG7 no necesita código. T-167 está archivada y el código de reparto es el campo personalizado agencyCode de la cabecera (CF_agencyCode en el motor, doc-12). Cada código se configura como una regla «CF_agencyCode EQUALS <código> → FORWARD_PDF <buzones>», cargada en T-169. No hay tabla código → buzones (T-246 retiró la anterior del motor) ni acción nueva. Un código sin regla no deja una fila propia en la traza: la ausencia de RULE_ACTION FORWARD_PDF y el agencyCode de la factura ya lo muestran (el recorder no escribe las reglas que no coinciden, business-partner-portal-purchase-invoice-trace-rules-engine-recorder.service.ts:14).

Test command: pnpm --filter aurora-back test business-partner-portal-purchase-invoice-header

Files to touch:
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 FORWARD_PDF declara dos parámetros optativos de tipo TEXT, subject y body, sin variables en el texto
- [ ] #2 Con subject o body informados, el correo usa ese texto; sin ellos, usa el asunto y el cuerpo actuales, con tests que lo prueban
- [ ] #3 El PDF se adjunta sin transformación y un fallo de envío sigue trazado como PDF_FORWARD_FAILED
- [ ] #4 T-169 configura el reparto por código con una regla FORWARD_PDF por código y su criterio de la tabla de códigos queda corregido
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
