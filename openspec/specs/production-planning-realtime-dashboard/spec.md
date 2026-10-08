# production-planning-realtime-dashboard Specification

## Purpose
TBD - created by archiving change add-production-planning-bc. Update Purpose after archive.

## Requirements

### Requirement: Infraestructura WebSocket instalada
El backend SHALL incorporar `@nestjs/websockets` y `@nestjs/platform-socket.io`, y el frontend `socket.io-client`, como dependencias del proyecto — primer gateway WebSocket del repo. La instalación no SHALL romper el build de ninguno de los dos stacks.

#### Scenario: Los stacks compilan con las dependencias nuevas
- **WHEN** se instalan las dependencias y se ejecutan los builds de backend y frontend
- **THEN** ambos builds pasan con las nuevas dependencias resueltas

### Requirement: Gateway production-dashboard con autenticación en el handshake
El gateway `production-dashboard` SHALL exponerse en el namespace `/production-dashboard` y validar un JWT RS256 durante el handshake, ANTES de aceptar la conexión. Cuando el token falte o sea inválido, SHALL rechazar la conexión con un error de conexión (`connect_error` en el cliente) cuyo mensaje es exactamente `unauthorized`, de modo que el cliente pueda distinguir el rechazo por credencial de cualquier otra desconexión o fallo de transporte. Con un token válido SHALL extraer el account id del payload y unir el socket a la room `account:<id>`. La verificación del token SHALL resolverse reutilizando el verificador RS256 de `@aurora/modules/authentication` a través de su port (HR-PORTS-001), sin duplicar el patrón manual de lectura de clave del legacy. El gateway SHALL estructurarse con la convención Cliter (subcarpetas, sin `<flow>.module.ts`) y registrarse por barrel-and-spread en el `production-planning.module.ts` generado (HR-FLOWS-001).

#### Scenario: Conexión sin token válido se rechaza
- **WHEN** un cliente abre el socket sin token, o con un JWT que no supera la verificación RS256 (firma inválida o caducado)
- **THEN** la conexión no se acepta y el cliente recibe un `connect_error` con mensaje `unauthorized`

#### Scenario: Una conexión rechazada no consulta el snapshot
- **WHEN** el gateway rechaza una conexión por token ausente o inválido
- **THEN** no se ejecuta ninguna query de positions activas para ese socket ni se emite `positions:initial`

#### Scenario: Conexión válida se une a su room
- **WHEN** un operario conecta con un JWT válido
- **THEN** el socket se une a la room `account:<accountId>` extraído del payload

### Requirement: Snapshot inicial de positions al conectar
El gateway SHALL emitir `positions:initial` al operario recién conectado con sus positions activas (header en `PROVISIONED`/`IN_PROGRESS`/`ON_HOLD`, incluyendo `productionCenter` y `product` del header, filtradas por `accounts.id = accountId`).

#### Scenario: El operario recibe sus positions al conectar
- **WHEN** un operario con positions activas conecta
- **THEN** recibe el evento `positions:initial` con sus positions y las relaciones `productionCenter`/`product` pobladas

### Requirement: Per-account fan-out resilience
The refresh of connected accounts SHALL isolate each account: a failure resolving one connected
account's live positions MUST NOT prevent the remaining connected accounts in the same refresh
from receiving their `positions:refresh`, and the failure MUST be logged with the affected
account id.

#### Scenario: One account's live-positions query rejects
- **WHEN** a refresh runs with several connected accounts and one account's live-positions query
  rejects
- **THEN** every OTHER connected account still receives its `positions:refresh` emission, and the
  rejected account's failure is logged with its account id

### Requirement: Cascade emit ordering in the create-event handler
`ProductionPlanningCreateProductionOrderPositionEventHandler.main` SHALL emit
`productionPlanning.productionOrderPosition.updated` only AFTER the related header's `IN_PROGRESS`
cascade update completes (BR-PROD-HEADER-001), so that the live-push subscriber's refresh
re-query never observes a stale (pre-cascade) header.

#### Scenario: First event on a position
- **WHEN** the first event is created on a position (BR-PROD-POSITION-003 startDate stamp applies)
- **THEN** the header's `IN_PROGRESS` update completes strictly before
  `productionPlanning.productionOrderPosition.updated` is emitted

### Requirement: Audit trail propagation in `provision`
`ProductionPlanningProvisionProductionOrderHeaderHandler.main` SHALL accept the caller's
`HandlerMeta` (timezone + auditing) and thread it into `updateByIdService.main(...)` for the
header status transition (BR-PROD-HEADER-008), matching the pattern the bounded context's other
cascade handlers use for their primary entity update. Both transports (REST controller, GraphQL
resolver) SHALL read `@Timezone()`/`@Auditing()` and forward them to the handler.

#### Scenario: Provisioning a header via either transport
- **WHEN** a caller provisions a PENDING header through the REST controller or the GraphQL
  resolver, supplying a timezone and auditing context
- **THEN** `updateByIdService.main` receives that `HandlerMeta` as its third argument, so the
  persisted header carries the caller's `updatedBy`/timezone-formatted audit trail

### Requirement: Push en vivo a todas las cuentas conectadas
El sistema SHALL refrescar el dashboard de TODAS las cuentas que tengan al menos un socket abierto en el namespace `/production-dashboard` cada vez que ocurra cualquiera de estos eventos de dominio: `productionPlanning.productionOrderPosition.created`, `.updated` y `.deleted`; `productionPlanning.accountProductionOrderPosition.created` y `.deleted` (payload individual o masivo); y `productionPlanning.productionOrderHeader.updated` y `.deleted`. Para cada cuenta conectada, el refresco SHALL recalcular sus positions activas con la MISMA consulta del snapshot inicial y emitir `positions:refresh` a su room `account:<id>` con el array completo resultante. El disparo SHALL ser independiente de la forma del payload del evento (el sistema no deduce del payload qué cuentas están afectadas). Una cuenta sin socket abierto SHALL NOT generar consulta. El `provision` de un `production-order-header` SHALL emitir `productionPlanning.productionOrderHeader.updated` tras persistir su transición de estado (BR-PROD-HEADER-008), y así dispara el refresco. El cableado SHALL mantener el dominio desacoplado del gateway mediante suscripción a los eventos de dominio (HR-PORTS-001). Un fallo del propio refresco SHALL propagarse desde el manejador del evento en lugar de quedar flotando.

#### Scenario: Crear o actualizar un position refresca a los operarios conectados
- **WHEN** se crea o actualiza un `production-order-position` asignado a un operario con el dashboard abierto
- **THEN** ese operario recibe `positions:refresh` con el estado actual del position

#### Scenario: Asignar un operario en el planner le muestra el lote
- **WHEN** un operario con el dashboard abierto es asignado a un position activo desde el planner (alta en el pivot `account-production-order-position`)
- **THEN** ese operario recibe `positions:refresh` y el array incluye el position asignado, sin recargar la página

#### Scenario: Desasignar un operario deja de mostrarle el lote
- **WHEN** un operario con el dashboard abierto es desasignado de un position desde el planner (baja en el pivot)
- **THEN** ese operario recibe `positions:refresh` y el array ya no incluye ese position

#### Scenario: Quitar una cuenta desde el formulario del position
- **WHEN** se actualiza un position eliminando de su lista de cuentas a un operario que tiene el dashboard abierto
- **THEN** ese operario recibe `positions:refresh` y el array ya no incluye ese position

#### Scenario: Aprovisionar un header muestra sus lotes
- **WHEN** se aprovisiona un header `PENDING` cuyos positions están asignados a un operario con el dashboard abierto
- **THEN** se emite `productionPlanning.productionOrderHeader.updated` y ese operario recibe `positions:refresh` con esos positions incluidos

#### Scenario: Borrar un position lo retira del dashboard
- **WHEN** se borra un position asignado a un operario con el dashboard abierto
- **THEN** ese operario recibe `positions:refresh` y el array ya no incluye el position borrado

#### Scenario: Editar un header refresca sus datos embebidos
- **WHEN** se actualiza o se borra un header cuyos positions ve un operario con el dashboard abierto
- **THEN** ese operario recibe `positions:refresh` con el estado, código, producto y centro de producción actuales del header (o sin esos positions si el header dejó de estar en `PROVISIONED`/`IN_PROGRESS`/`ON_HOLD`)

#### Scenario: Una cuenta sin socket abierto no se consulta
- **WHEN** ocurre un evento disparador y un operario asignado al position afectado no tiene ningún socket abierto
- **THEN** no se ejecuta la consulta de positions activas para ese operario

#### Scenario: El fallo del refresco se propaga
- **WHEN** el refresco disparado por un evento rechaza
- **THEN** la promesa del manejador de ese evento rechaza con el mismo error

### Requirement: Cascade emit ordering in the close, finish-production and delete-event handlers
The position `close` flow (BR-PROD-POSITION-005, BR-PROD-HEADER-005), the position-event
`finish-production` flow (BR-PROD-HEADER-003) and the position-event `delete` flow
(BR-PROD-HEADER-002, BR-PROD-POSITION-004) SHALL emit
`productionPlanning.productionOrderPosition.updated` only AFTER their header cascade completes —
or after the flow decides no header update applies — so the refresh never reads a pre-cascade
header. In the `close` and `delete` flows, when the header cascade fails, the event SHALL still
be emitted for the position change that already persisted, and the failure SHALL still propagate
to the caller. The `finish-production` flow runs all its writes in one transaction and SHALL emit
only after that transaction commits: when any write fails, nothing persists, nothing is emitted,
and the failure propagates to the caller. A flow that returns before touching the position emits
nothing.

#### Scenario: Closing the last open position
- **WHEN** the last non-terminal position of a header is closed
- **THEN** the header's `DONE` update completes strictly before
  `productionPlanning.productionOrderPosition.updated` is emitted

#### Scenario: Closing a position with open siblings
- **WHEN** a position is closed while sibling positions remain non-terminal
- **THEN** `productionPlanning.productionOrderPosition.updated` is emitted once, after the sibling
  check, and no header update is issued

#### Scenario: Finishing an event
- **WHEN** an event is finished
- **THEN** the header's accumulation/cascade update completes strictly before
  `productionPlanning.productionOrderPosition.updated` is emitted

#### Scenario: Deleting the last event of a position
- **WHEN** the only live event of a position is deleted and the header reverts to `PENDING`
- **THEN** the header update completes strictly before
  `productionPlanning.productionOrderPosition.updated` is emitted

#### Scenario: The header cascade fails
- **WHEN** the header update of the `close` or `delete` flow rejects after the position update
  persisted
- **THEN** `productionPlanning.productionOrderPosition.updated` is still emitted and the caller
  receives the header error

#### Scenario: A finish-production write fails
- **WHEN** any write of the `finish-production` transaction rejects
- **THEN** the transaction rolls back, `productionPlanning.productionOrderPosition.updated` is not
  emitted, and the caller receives the error

### Requirement: Dashboard client recovers after access-token expiry
The dashboard socket client SHALL read the current access token at EVERY connection attempt,
including automatic reconnections, never a value captured once at startup. When a connection
attempt is rejected as `unauthorized`, the client SHALL hand the failure to the application's
single session-recovery owner once, stamped with the identity generation the attempt was made
under. On a `retry` outcome it SHALL reconnect, carrying the refreshed token; on a `terminate`
outcome it SHALL stop reconnecting and leave sign-out and the user notice to the recovery owner.
If the attempt that follows a `retry` is rejected as `unauthorized` again, the client SHALL stop
reconnecting without starting another recovery. A successful connection resets that guard.
Rejections other than `unauthorized` SHALL keep the existing automatic reconnection and SHALL NOT
start a recovery.

#### Scenario: Reconnection after the token expired
- **WHEN** the dashboard reconnects after a network drop with an expired access token, the server
  rejects it as `unauthorized`, and the recovery owner refreshes the session and answers `retry`
- **THEN** the client reconnects with the refreshed token, receives `positions:initial`, and live
  refreshes resume without a page reload

#### Scenario: Recovery terminates
- **WHEN** a connection attempt is rejected as `unauthorized` and the recovery owner answers
  `terminate`
- **THEN** the client stops reconnecting and makes no further connection attempt or recovery
  request

#### Scenario: Rejected again after a retry
- **WHEN** the recovery owner answered `retry` and the next connection attempt is rejected as
  `unauthorized` again
- **THEN** the client stops reconnecting and does not request a second recovery

#### Scenario: Transport failure does not trigger recovery
- **WHEN** a connection attempt fails for a reason other than `unauthorized` (network down,
  server unreachable)
- **THEN** the client keeps reconnecting automatically and does not contact the recovery owner

### Requirement: Connect resilience when the snapshot query fails
When the live-positions query for the initial snapshot of an authenticated connection fails, the
gateway SHALL log the error with the account id and disconnect that socket; the connection
handler MUST NOT reject, and other sockets MUST NOT be affected.

#### Scenario: Snapshot query rejects on connect
- **WHEN** an operator connects with a valid token and the live-positions query for the
  `positions:initial` snapshot rejects
- **THEN** the error is logged with the account id, that socket is disconnected, no unhandled
  rejection escapes the connection handler, and other connected sockets keep receiving refreshes

### Requirement: Event edit refreshes the position after commit
A successful event edit (`updateById` of `production-order-position-event`) SHALL emit `productionPlanning.productionOrderPosition.updated` with the event's position id strictly AFTER its transaction commits, so the operator dashboard re-reads accumulators that already include the edit. A rejected edit (validation error or rolled-back transaction) SHALL emit no position refresh.

#### Scenario: A committed edit triggers the position refresh
- **WHEN** a `DONE` event is edited and its transaction commits
- **THEN** `productionPlanning.productionOrderPosition.updated` is emitted once with the event's position id, after the commit

#### Scenario: A rejected edit emits nothing
- **WHEN** an event edit is rejected with 400 or its transaction rolls back
- **THEN** `productionPlanning.productionOrderPosition.updated` is not emitted
