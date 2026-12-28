---
id: T-245
title: 'Edición de eventos: duración y peso recalculados en cascada hasta la campaña'
status: Done
assignee: []
created_date: '2026-10-06 23:50'
updated_date: '2026-10-08 07:53'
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
- blueprint/production-planning/production-order-position-event.aurora.yaml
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
- [x] #1 Al guardar un evento DONE, el backend recalcula totalDuration desde startAt y endAt e ignora cualquier duración enviada por el cliente
- [x] #2 Las diferencias de duración y de peso (por cubo según el proceso) se aplican al lote y a la campaña en la misma transacción, con suma atómica y COALESCE
- [x] #3 Un cambio de proceso mueve el peso del cubo anterior al nuevo en lote y campaña
- [x] #4 Editar un evento IN_PROGRESS no toca acumulados; enviar endAt en un IN_PROGRESS o endAt anterior a startAt devuelve 400
- [x] #5 status y totalDuration del evento son readOnly en el YAML
- [x] #6 La pantalla de edición muestra el estado en la cabecera, la duración en 00:00:00 de solo lectura con cálculo previo y el peso en Kg con el ancho de la campaña
- [x] #7 finish-production guarda endAt como instante ISO con Z, y una migración de datos repara end_at de los eventos DONE desplazados
- [x] #8 Reglas de negocio nuevas para la edición de eventos declaradas en la propuesta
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
Evidencia de los criterios de aceptación (rama task/T-245):

- #1 `production-planning-update-production-order-position-event-by-id.handler.ts:179`: el backend calcula `totalDuration` desde los dates resultantes. `totalDuration` es `readOnly` y `@ApplySchema` lo rechaza. Spec del handler: «recomputes the duration from the resulting dates…», «recomputes from a stored endAt…», «rounds the duration…».
- #2 `handler.ts:140` usa `db.transaction`, la lectura con bloqueo y los incrementos dentro de `tx`. Los repositorios de position (`:127`) y header (`:51`) hacen `SET col = COALESCE(col, 0) + :delta`. e2e `production-order-accumulator-increment.e2e-spec.ts` (COALESCE, rollback, FOR UPDATE) y spec «runs the locked read… on the transaction», «combines duration and weight deltas in ONE map».
- #3 `handler.ts:64-76` (cubo por proceso). Spec «moves the weight between buckets when the process changes» y e2e `production-order-position-event-edit-cascade.e2e-spec.ts` «moves duration and weight between buckets on lot and campaign».
- #4 `handler.ts:92-104`. Spec «touches no accumulator…», «rejects an endAt on an IN_PROGRESS event», «rejects an endAt earlier than startAt…». El e2e da 400 sin cambios en el lote y la campaña.
- #5 `blueprint/production-planning/production-order-position-event.aurora.yaml:70,180` (`readOnly: true`). Además, `productionOrderPositionId` es `createOnly` (`:35`) porque la cascada aplica las diferencias al lote guardado. El e2e confirma que mover un evento de lote da 400 BAD_USER_INPUT.
- #6 La pantalla de detalle muestra el `StatusBadge` en la cabecera. El formulario muestra la duración como texto `HH:MM:SS` de solo lectura con la previsualización (`data-testid="total-duration"`) y el peso con `auKilogramsInput` y el sufijo Kg. Aclaración: el ancho del peso es `widget.span: 4` en el YAML, por decisión del propietario. La campaña usa `md:col-span-3`, así que «el ancho de la campaña» no se aplica literalmente. La spec y el diseño ya lo reflejan.
- #7 El handler de `finish-production` (`:104`) guarda `endAt.toISOString()`. La migración `backend/src/database/migrations/drizzle/20261008065726_repair-production-event-end-at-offset/migration.sql` (regenerada sobre la cadena de snapshots de main tras el merge) está aplicada en dev, y la diferencia entre `end_at - start_at` y `total_duration` es como máximo 1 s en los 6 eventos DONE.
- #8 `openspec/changes/archive/2026-10-08-event-edit-cascade-recompute/proposal.md:69-73` declara 4 reglas nuevas, promovidas como BR-PROD-HEADER-009, BR-PROD-POSITION-010, BR-PROD-EVENT-003 y BR-PROD-EVENT-004 (activas).

Verificación: 7.1 tests (backend 118/118, frontend 315/315, e2e 18/18), 7.2 conformidad con la spec, 7.3 security review (hallazgo MEDIUM corregido con createOnly), 7.4 judgment-day con 2 jueces (1 WARNING real verificado y corregido en 4d0e8f0e2; nueva revisión limpia). Revisión tras el merge de main: tipos del frontend regenerados (d101ee2ab).

## Registro de ejecución

- **Modo:** supervisada — tier complex con decisiones de diseño y de maquetación del propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #417
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-07 23:55
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-245/, y con updated_date de hace 24.1h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-10-08 06:41
---
Sesión interactiva viva (worktree .claude/worktrees/T-245): vuelve a In Progress. Quedan el archivo de OpenSpec, la promoción de las reglas de negocio, el espejo del packager y el PR.
---

created: 2026-10-08 07:53
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
