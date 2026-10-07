---
id: T-245
title: 'Edición de eventos: duración y peso recalculados en cascada hasta la campaña'
status: Blocked
assignee: []
created_date: '2026-10-06 23:50'
updated_date: '2026-10-07 23:55'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:production-planning'
dependencies: []
references:
  - T-244
priority: medium
type: feature
ordinal: 116001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al editar un evento finalizado, su duración y su peso no se propagan al lote ni a la campaña, cuyos acumulados alimentan los informes; la pantalla deja editar estado y duración, y finish-production guarda end_at sin zona (2 h de desvío medido).
Evidencia: updateById generado sin cascada (application/update/); finish-production formatea endAt sin Z (handler:101-103); db:query: 6/6 eventos DONE con end_at - start_at - total_duration = 7200 s.
Hecho cuando: editar un evento recalcula en el backend su duración y aplica las diferencias de duración y peso al lote y a la campaña en una transacción; la pantalla muestra estado en cabecera, duración 00:00:00 de solo lectura y peso en Kg; end_at se guarda y se repara en UTC.

Test command: pnpm --filter aurora-back test src/@app/production-planning/

Files to touch:
- cliter/production-planning/production-order-position-event.aurora.yaml
- backend/src/@app/production-planning/production-order-position-event/
- backend/src/@app/production-planning/production-order-position/infrastructure/
- backend/src/@app/production-planning/production-order-header/infrastructure/
- backend/src/@api/production-planning/production-order-position-event/
- backend/src/database/migrations/
- frontend/src/app/domains/admin/apps/production-planning/production-order-position-event/
- frontend/public/i18n/production-planning/en.json
- frontend/public/i18n/production-planning/es.json
- openspec/changes/event-edit-cascade-recompute/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Al guardar un evento DONE, el backend recalcula totalDuration desde startAt y endAt e ignora cualquier duración enviada por el cliente
- [ ] #2 Las diferencias de duración y de peso (por cubo según el proceso) se aplican al lote y a la campaña en la misma transacción, con suma atómica y COALESCE
- [ ] #3 Un cambio de proceso mueve el peso del cubo anterior al nuevo en lote y campaña
- [ ] #4 Editar un evento IN_PROGRESS no toca acumulados; enviar endAt en un IN_PROGRESS o endAt anterior a startAt devuelve 400
- [ ] #5 status y totalDuration del evento son readOnly en el YAML
- [ ] #6 La pantalla de edición muestra el estado en la cabecera, la duración en 00:00:00 de solo lectura con cálculo previo y el peso en Kg con el ancho de la campaña
- [ ] #7 finish-production guarda endAt como instante ISO con Z, y una migración de datos repara end_at de los eventos DONE desplazados
- [ ] #8 Reglas de negocio nuevas para la edición de eventos declaradas en la propuesta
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
created: 2026-10-07 23:55
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-245/, y con updated_date de hace 24.1h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---
<!-- COMMENTS:END -->
