---
id: T-204
title: >-
  El panel del operador recibe por websocket todos los cambios de sus lotes y se
  recupera tras caducar el token
status: In Progress
assignee: []
created_date: '2026-09-26 06:32'
updated_date: '2026-09-26 20:50'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:production-planning'
milestone: m-24
dependencies: []
references:
  - T-202
  - T-203
priority: high
type: bug
ordinal: 79001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Surgida de la revisión de websockets pedida durante T-202/T-203. El transporte es coherente (namespace /production-dashboard, eventos positions:initial/positions:refresh, sala account:<id>), pero los avisos de cambio están incompletos y el cliente no se recupera. Verificado contra el código por el orquestador:

- F1: asignar o quitar un operario en el planificador no avisa a nadie. Solo hay @OnEvent para productionOrderPosition.created/.updated (production-planning-position-live-push.subscriber.ts:38-46); productionPlanning.accountProductionOrderPosition.created/.deleted se emiten y nadie los escucha. Primer paso: medirlo en el navegador (asignar un operario y ver que su panel no cambia).
- F3: provisionar una cabecera (PENDING → PROVISIONED) no emite nada (provision handler), y es lo que mete los lotes en el conjunto vivo.
- F4: borrar un lote emite productionOrderPosition.deleted y nadie lo escucha; las cuentas hay que capturarlas ANTES del borrado.
- F5: el cliente crea auth: { token } fijo al conectar (production-dashboard-socket.service.ts:41-47); tras una reconexión con el token caducado el servidor hace disconnect(true) y socket.io-client no reintenta: el panel queda muerto con la lista congelada.
- F6: handleConnection es async sin try/catch (gateway.ts:95-110) y no hay manejador de unhandledRejection: un fallo de la consulta inicial puede tumbar el proceso.

Reportados por la revisión y pendientes de verificar: F2 (las cuentas quitadas vía accountIds en el formulario del lote no reciben aviso), F7 (cerrar, finalizar y borrar evento emiten ANTES de actualizar la cabecera), F8 (editar o borrar una cabecera no avisa).

Toca manejo de token/sesión en el socket: pasa por /security-review.

Test command: pnpm --filter aurora-back test src/@api/production-planning/production-dashboard/

Files to touch:
- backend/src/@api/production-planning/production-dashboard/
- backend/src/@app/production-planning/production-order-header/application/provision/
- backend/src/@app/production-planning/production-order-position/application/delete/
- frontend/src/app/domains/admin/apps/production-planning/production-dashboard/data-access/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Asignar o quitar un operario de un lote actualiza el panel de ese operario sin recargar (F1, y F2 si se confirma)
- [ ] #2 Provisionar una cabecera muestra sus lotes en el panel de los operarios asignados sin recargar (F3)
- [ ] #3 Borrar un lote lo quita del panel de los operarios que lo tenían asignado (F4)
- [ ] #4 Tras una reconexión con el token caducado el panel vuelve a conectarse con el token vigente (F5)
- [ ] #5 Un fallo de la consulta inicial al conectar no tumba el proceso y queda registrado (F6)
- [ ] #6 F2, F7 y F8 están verificados o descartados con evidencia
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
