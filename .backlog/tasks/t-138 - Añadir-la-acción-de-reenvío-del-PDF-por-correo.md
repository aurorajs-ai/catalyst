---
id: T-138
title: Añadir la acción de reenvío del PDF por correo
status: In Progress
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-10 21:01'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-17
dependencies:
  - T-134
  - T-128
  - T-135
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 16001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la acción más usada del PRD IAG7 (F8) reenvía el PDF de la factura a uno o varios buzones configurados en la regla.
Evidencia: PRD IAG7 F8, ejemplos de reglas; sección 5.2, pieza de 4 h sobre Mailer.
Hecho cuando: la acción envía el fichero original como adjunto a los destinos de la regla y devuelve a qué buzones se envió.

Test command: pnpm --filter aurora-back test business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El adjunto es el fichero original del documento recibido, leído del Storage sin exponer una URL pública
- [ ] #2 El resultado de la acción lista los buzones de destino para la trazabilidad
- [ ] #3 Re-evaluar la factura reenvía de nuevo el correo, como exige el PRD
- [ ] #4 Los destinos se resuelven de dos formas: buzones fijos de la regla, o los buzones asociados en la tabla de códigos al valor de un campo de la factura (regla de reparto por código)
- [ ] #5 El PDF se reenvía sin transformación y un código sin buzones asociados no produce envío y queda en la traza
- [ ] #6 La acción está inscrita en la declaración de entidad de la factura que crea T-135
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
created: 2026-10-02 11:33
---
Depende de T-135 por el mismo motivo que T-137: la acción se declara dentro de registerEntity de la factura.
---
<!-- COMMENTS:END -->
