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
El gateway `production-dashboard` SHALL exponerse en el namespace `/production-dashboard` y validar un JWT RS256 en `handleConnection`, rechazando la conexión cuando el token falte o sea inválido. SHALL extraer el account id del payload y unir el socket a la room `account:<id>`. La verificación del token SHALL resolverse reutilizando el verificador de `@aurora/modules/authentication` si expone uno RS256, o mediante un port en `@aurora` + adapter en app (HR-PORTS-001), evitando duplicar el patrón manual de lectura de clave del legacy salvo que no exista alternativa. El gateway SHALL estructurarse con la convención Cliter (subcarpetas, sin `<flow>.module.ts`) y registrarse por barrel-and-spread en el `production-planning.module.ts` generado (HR-FLOWS-001).

#### Scenario: Conexión sin token válido se rechaza
- **WHEN** un cliente abre el socket sin un JWT RS256 válido
- **THEN** el gateway rechaza la conexión

#### Scenario: Conexión válida se une a su room
- **WHEN** un operario conecta con un JWT válido
- **THEN** el socket se une a la room `account:<accountId>` extraído del payload

### Requirement: Snapshot inicial de positions al conectar
El gateway SHALL emitir `positions:initial` al operario recién conectado con sus positions activas (header en `PROVISIONED`/`IN_PROGRESS`/`ON_HOLD`, incluyendo `productionCenter` y `product` del header, filtradas por `accounts.id = accountId`).

#### Scenario: El operario recibe sus positions al conectar
- **WHEN** un operario con positions activas conecta
- **THEN** recibe el evento `positions:initial` con sus positions y las relaciones `productionCenter`/`product` pobladas

### Requirement: Push en vivo cableado a los eventos de dominio
El sistema SHALL invocar `notifyPositionChange(accountIds)` del gateway suscribiéndose a los eventos de dominio `created`/`updated` de `production-order-position`, re-emitiendo `positions:refresh` a las rooms de los operarios afectados. Este cableado corrige el bug heredado del legacy (donde `notifyPositionChange` nunca se invocaba) y SHALL resolverse sin acoplar el dominio al gateway (port/adapter o suscripción a eventos CQRS, HR-PORTS-001).

#### Scenario: Un cambio de position notifica a sus operarios
- **WHEN** se crea o actualiza un `production-order-position` asignado a operarios
- **THEN** el gateway emite `positions:refresh` a las rooms `account:<id>` de esos operarios

#### Scenario: notifyPositionChange está realmente invocado
- **WHEN** se busca en el código quién invoca `notifyPositionChange`
- **THEN** existe al menos un invocador fuera del propio fichero del gateway (suscriptor de los eventos de `production-order-position`)

### Requirement: Per-account fan-out resilience
`ProductionPlanningProductionDashboardGateway.notifyPositionChange` SHALL isolate each account's
refresh: a failure resolving one account's live positions MUST NOT prevent the remaining accounts
in the same call from being refreshed, and the failure MUST be logged with the affected account id.

#### Scenario: One account's live-positions query rejects
- **WHEN** `notifyPositionChange` is called with multiple account ids and one account's
  `getLivePositions` call rejects
- **THEN** every OTHER account still receives its `positions:refresh` emission, and the rejected
  account's failure is logged with its account id

### Requirement: Cascade emit ordering in the create-event handler
`ProductionPlanningCreateProductionOrderPositionEventHandler.main` SHALL emit
`productionPlanning.productionOrderPosition.updated` only AFTER the related header's `IN_PROGRESS`
cascade update completes (BR-PROD-HEADER-001), so that the live-push subscriber's refresh
re-query never observes a stale (pre-cascade) header.

#### Scenario: First event on a position
- **WHEN** the first event is created on a position (BR-PROD-POSITION-003 startDate stamp applies)
- **THEN** the header's `IN_PROGRESS` update completes strictly before
  `productionPlanning.productionOrderPosition.updated` is emitted

### Requirement: Live-push subscriber payload-shape coverage
`ProductionPlanningPositionLivePushSubscriber` SHALL normalize every payload shape emitted on the
`productionPlanning.productionOrderPosition.{created,updated}` topics — the full formatted entity,
the bare position id (hand-written cascade flows), and the ARRAY of create-input objects emitted
by the bulk `create-positions` handler (`@EmitEvent(..., { returnInputPayload: true })`) — into one
push per affected position id. A rejection from `ProductionPlanningProductionDashboardGateway.notifyPositionChange`
MUST propagate out of the subscriber's `@OnEvent` handler rather than being floated.

#### Scenario: Bulk create-positions emits an array payload
- **WHEN** the bulk `create-positions` handler emits `productionPlanning.productionOrderPosition.created`
  with an ARRAY payload of created-position input objects
- **THEN** the subscriber resolves accounts and pushes `positions:refresh` once per position id in
  the array

#### Scenario: Gateway push rejects
- **WHEN** `ProductionPlanningProductionDashboardGateway.notifyPositionChange` rejects for a
  resolved position
- **THEN** the subscriber's `@OnEvent` handler promise rejects with the same error (not floated)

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

