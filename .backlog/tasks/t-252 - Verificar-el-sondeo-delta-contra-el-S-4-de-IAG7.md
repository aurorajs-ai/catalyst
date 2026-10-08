---
id: T-252
title: Verificar el sondeo delta contra el S/4 de IAG7
status: In Progress
assignee: []
created_date: '2026-10-08 13:59'
updated_date: '2026-10-08 14:01'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:sap-integration'
milestone: m-19
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/419'
priority: high
type: chore
ordinal: 122001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el sondeo delta de T-156 (PR #419) nunca se ha probado contra un SAP real. Los nombres de los campos de fecha y hora, su tipo OData (Edm.DateTime frente a Edm.DateTimeOffset, Edm.Time) y el solape de 600 s salen del diseño, no de medir el S/4 de IAG7. T-156 quedó en Done al mergear sus PR, con sus criterios 4 y 9 sin marcar; esta tarea los recoge.
Evidencia: T-156, criterios 4 y 9; tareas 12.4 y 12.5 de openspec/changes/archive/2026-10-08-add-sap-odata-delta-pull/tasks.md.
Bloqueo: necesita acceso al S/4 de IAG7 (SAP_CONNECTION_BASE_URL y credenciales).
Hecho cuando: una fuente BusinessPartner extrae contra el SAP real de IAG7 y la evidencia queda en la tarea.

Test command: pnpm --filter aurora-back test sap-integration
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La granularidad de fecha y hora de los campos de creación y de cambio se verifica contra el $metadata del S/4 de IAG7, y el solape configurado evita perder cambios
- [ ] #2 Una fuente BusinessPartner extrae contra el SAP real de IAG7: las dos pasadas guardan filas PENDING y las marcas avanzan, con la evidencia en la tarea
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
