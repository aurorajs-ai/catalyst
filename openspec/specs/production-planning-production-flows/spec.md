# production-planning-production-flows Specification

## Purpose
TBD - created by archiving change add-production-planning-bc. Update Purpose after archive.
## Requirements
### Requirement: Aprovisionamiento de header con detección de reapertura
El handler `provision` de `production-order-header` SHALL transicionar un header en `PENDING` a `PROVISIONED`, salvo que existan positions históricos en estado `DONE` (campaña reabierta), en cuyo caso el estado objetivo SHALL ser `IN_PROGRESS` (BR-PROD-HEADER-008). No SHALL modificar `startDate` ni `endDate`. El patrón factory legacy con VOs `undefinable` se reescribe como un `updateById` de Drizzle con los campos concretos.

#### Scenario: Header sin historial se aprovisiona a PROVISIONED
- **WHEN** se aprovisiona un header en `PENDING` sin positions en `DONE`
- **THEN** el header pasa a `PROVISIONED` y sus fechas no cambian

#### Scenario: Header reabierto se aprovisiona a IN_PROGRESS
- **WHEN** se aprovisiona un header en `PENDING` que tiene al menos un position en `DONE`
- **THEN** el header pasa a `IN_PROGRESS` (evitando el retroceso semántico)

### Requirement: Finalización de evento con validación de incidencia y acumulación de pesos
The `finish-production` handler of `production-order-position-event` SHALL close an event resolving `positionId`/`processId` server-side, compute the duration in seconds server-side as `max(0, round((endAt - startAt) / 1000))`, and accumulate weight and duration on the position and on the header with the state cascade (BR-PROD-HEADER-003, BR-PROD-HEADER-004, BR-PROD-POSITION-001). It SHALL reject with `BadRequestException` when `typeStop=ISSUE` arrives without `issueTypeId` and without non-empty `observations` (BR-PROD-EVENT-001). The persisted `endAt` SHALL be the finish instant serialized as an ISO 8601 string with the `Z` designator (UTC), following the framework `dateTime` contract: an instant is stored in UTC and its presentation is the client's job; the caller's `X-Timezone` SHALL NOT be used to persist it. The stored `end_at - start_at` SHALL therefore equal the stored `totalDuration` within one second. The handler SHALL lock the event row (`FOR UPDATE`) and reject with `BadRequestException` when the event is not `IN_PROGRESS`, so a second finish of the same event writes nothing. The accumulation SHALL be an atomic increment per row (`COALESCE(col, 0) + delta`), never a read of the previous total, and the event close, the position and header increments and the state cascade SHALL commit or roll back in one transaction.

#### Scenario: Incidencia sin motivo se rechaza
- **WHEN** an event is finished with `typeStop=ISSUE`, without `issueTypeId` and with empty `observations`
- **THEN** the handler answers `BadRequestException` (400) and does not close the event

#### Scenario: Cierre acumula peso y duración
- **WHEN** an initial-weighing event is finished successfully with a weight
- **THEN** the event becomes `DONE` with `totalDuration` in seconds, the weight is added to the position's and the header's `totalWeight` (or `totalProcessedWeight` for primary conditioning), and the position transitions to `ON_HOLD`

#### Scenario: endAt is persisted as a UTC instant regardless of the caller's timezone
- **WHEN** an event is finished by a caller whose `X-Timezone` is `Europe/Madrid` (UTC+2 in summer)
- **THEN** the value sent to persistence for `endAt` is an ISO 8601 string ending in `Z`
- **AND** the stored `end_at - start_at` differs from the stored `totalDuration` by at most one second

### Requirement: Cierre manual de position con cascada a header
El handler `close` de `production-order-position` SHALL transicionar un position de `ON_HOLD` a `DONE` fijando `endDate`, rechazando con `BadRequestException` cualquier otro estado de origen (BR-PROD-POSITION-005). SHALL cascadear el header a `DONE` con `endDate` cuando no queden positions hermanos en estado no-terminal (BR-PROD-HEADER-005).

#### Scenario: Cierre desde estado no válido se rechaza
- **WHEN** se invoca `close` sobre un position que no está en `ON_HOLD`
- **THEN** el handler responde `BadRequestException` (400)

#### Scenario: Último position cierra el header
- **WHEN** se cierra el último position no-terminal de un header
- **THEN** el header pasa a `DONE` con su `endDate` fijado

### Requirement: Cálculo de procesos disponibles para un position
El handler `get-processes` de `production-order-position` SHALL devolver los procesos disponibles para crear un evento nuevo (BR-PROD-POSITION-006): sin eventos previos, solo procesos que no requieren proceso previo; con eventos y sin equipos asignados, además los que no requieren equipo; con equipos asignados, además los procesos del snapshot jsonb `position.equipments[*].equipmentProcesses[*].id`. El tipo del snapshot SHALL resolverse desde el tipo canónico de `@api/graphql` con narrowing validado, no con doble cast (HR-ACL-001).

#### Scenario: Position sin eventos ofrece solo procesos iniciales
- **WHEN** se piden los procesos de un position sin eventos previos
- **THEN** la respuesta contiene solo los procesos que no requieren proceso previo

### Requirement: Consulta de cuentas de operario vía key-value cross-BC
El handler `get-operator-accounts` de `production-order-position` SHALL leer el key-value `productionPlanning.operatorAccount.roleId` a través del port de `tools/key-value` en `@bridges/`, y filtrar `IamAccount` por ese rol a través de un port de `iam` en `@bridges/` (HR-BRIDGES-001), devolviendo `[]` cuando el key-value no esté configurado.

#### Scenario: Key-value sin configurar devuelve lista vacía
- **WHEN** se piden las cuentas de operario y el key-value `productionPlanning.operatorAccount.roleId` es null
- **THEN** el handler devuelve una lista vacía sin error

#### Scenario: La dependencia cross-BC pasa por bridges
- **WHEN** se revisa el handler `get-operator-accounts`
- **THEN** consume `iam` y `tools` vía `@bridges/` y no importa directamente desde `@app/iam` ni `@app/tools`

### Requirement: Consulta de eventos del operario autenticado
El controller `get-events-by-account` de `production-order-position-event` SHALL filtrar los eventos por el operario autenticado usando `@CurrentAccount()` y su constraint de cuenta, delegando en el handler estándar generado sin lógica de negocio propia más allá del wiring de auth.

#### Scenario: Solo devuelve eventos del operario en sesión
- **WHEN** un operario autenticado invoca `get-events-by-account`
- **THEN** la respuesta contiene solo eventos asociados a su cuenta

### Requirement: Event edit recomputes the duration and cascades its delta to lot and campaign
Editing a production event through the standard `updateById` operation (GraphQL and REST) SHALL run as ONE database transaction that reads the stored event under a row lock. When the stored event is `DONE`, the system SHALL recompute `totalDuration` server-side as `round((endAt - startAt) / 1000)` seconds from the resulting `startAt`/`endAt` (submitted values merged over stored ones), persist it on the event, and add `newDuration - oldDuration` (a null previous duration counts as 0) to the `totalDuration` of the event's position and of that position's header. The client SHALL NOT be able to set `totalDuration` or `status`: both are absent from the update contract, and a payload that carries either is rejected with a 400 before any write. Accumulator writes SHALL be atomic increments that treat a null accumulator as 0, SHALL be skipped when the delta is 0, and SHALL commit or roll back together with the event update. Editing an `IN_PROGRESS` event SHALL leave every accumulator untouched and its `totalDuration` null. This behavior is crystallized by a new business rule declared in this change's proposal; finish-time accumulation stays governed by BR-PROD-HEADER-004.

#### Scenario: Moving endAt of a finished event cascades the duration delta
- **WHEN** a `DONE` event with `startAt` 10:00:00Z, `endAt` 11:00:00Z and `totalDuration` 3600 is edited to `endAt` 11:10:00Z
- **THEN** the event's `totalDuration` becomes 4200
- **AND** its position's and its header's `totalDuration` each increase by exactly 600

#### Scenario: A client-sent duration is rejected
- **WHEN** an edit of an event carries a `totalDuration` or a `status` value
- **THEN** the request is rejected with a 400 and the event and every accumulator stay unchanged

#### Scenario: Null accumulators are treated as zero
- **WHEN** the position's `totalDuration` is null and an edit produces a duration delta of +120
- **THEN** the position's `totalDuration` becomes 120

#### Scenario: Editing an in-progress event does not touch accumulators
- **WHEN** an `IN_PROGRESS` event's `startAt` or `totalWeight` is edited
- **THEN** no position or header accumulator changes and the event's `totalDuration` stays null

#### Scenario: A failure rolls back the whole edit
- **WHEN** any write of the edit (event, position or header) fails
- **THEN** none of them is persisted

#### Scenario: Concurrent edits do not lose increments
- **WHEN** two events of the same position are edited concurrently, each producing a duration delta
- **THEN** the position's and the header's `totalDuration` reflect both deltas

### Requirement: Event edit cascades the weight delta by process bucket
When the stored event is `DONE`, an edit SHALL move the accumulated weight according to the process bucket of the event: the initial-weighing process feeds `totalWeight`, the primary-conditioning process feeds `totalProcessedWeight`, and any other process feeds no bucket (same mapping as BR-PROD-POSITION-001). With the old bucket taken from the stored `processId` and the new bucket from the resulting `processId`: if both buckets are the same, the system SHALL add `newWeight - oldWeight` to it; if they differ, it SHALL subtract the old weight from the old bucket and add the new weight to the new bucket. A null weight counts as 0. The movement SHALL apply identically to the position and to its header, inside the edit's transaction, through atomic null-safe increments, skipping zero deltas. This behavior is crystallized by a new business rule declared in this change's proposal.

#### Scenario: Correcting the weight within the same bucket
- **WHEN** a `DONE` initial-weighing event is edited from `totalWeight` 50000 g to 60000 g
- **THEN** the position's and the header's `totalWeight` each increase by 10000 and `totalProcessedWeight` does not change

#### Scenario: Changing the process moves the weight between buckets
- **WHEN** a `DONE` event with `totalWeight` 50000 g is edited from the initial-weighing process to the primary-conditioning process, keeping its weight
- **THEN** the position's and the header's `totalWeight` each decrease by 50000 and their `totalProcessedWeight` each increase by 50000

#### Scenario: A process without bucket contributes nothing
- **WHEN** a `DONE` event of a process that is neither initial weighing nor primary conditioning has its weight edited
- **THEN** no weight accumulator of the position or the header changes

#### Scenario: Leaving a bucket for a process without bucket
- **WHEN** a `DONE` initial-weighing event with `totalWeight` 50000 g is edited to a process without bucket
- **THEN** the position's and the header's `totalWeight` each decrease by 50000

### Requirement: Event edit validations
An event edit SHALL be rejected with 400, writing nothing, when the resulting state is inconsistent: a non-null `endAt` on an event whose stored status is `IN_PROGRESS` (only `finish-production` closes an event); an `endAt` earlier than `startAt`; or a `DONE` event left without `startAt` or without `endAt`. The validation SHALL evaluate the resulting state, merging the submitted values over the stored ones. This behavior is crystallized by a new business rule declared in this change's proposal.

#### Scenario: endAt on an in-progress event is rejected
- **WHEN** an edit sends a non-null `endAt` for an `IN_PROGRESS` event
- **THEN** the system answers 400 and the event, the position and the header are unchanged

#### Scenario: endAt before startAt is rejected
- **WHEN** an edit of a `DONE` event leaves `endAt` earlier than `startAt`, even if only one of the two dates is submitted
- **THEN** the system answers 400 and nothing is written

#### Scenario: A finished event cannot lose its dates
- **WHEN** an edit of a `DONE` event sets `startAt` or `endAt` to null
- **THEN** the system answers 400 and nothing is written

### Requirement: Repair of end_at shifted by the zone-less finish
A one-shot data migration SHALL correct the `end_at` of `DONE` events persisted with the zone-less format, setting `end_at = start_at + totalDuration seconds` ONLY on rows where `start_at`, `end_at` and `total_duration` are all non-null and `extract(epoch from end_at - start_at) - total_duration` is within one second of 3600 or of 7200. Every other row SHALL stay untouched. The repair SHALL NOT depend on daylight-saving rules: it relies only on the stored duration, which was always computed from real instants.

#### Scenario: A shifted row is repaired
- **WHEN** the migration runs over a `DONE` event whose `end_at - start_at` exceeds its `total_duration` by 7199 s
- **THEN** its `end_at` becomes `start_at + total_duration` seconds

#### Scenario: A consistent row is left alone
- **WHEN** the migration runs over a `DONE` event whose `end_at - start_at` equals its `total_duration`
- **THEN** its `end_at` does not change
