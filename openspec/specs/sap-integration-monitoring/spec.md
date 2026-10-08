# sap-integration-monitoring Specification

## Purpose
TBD - created by archiving change add-sap-integration-bc. Update Purpose after archive.
## Requirements

### Requirement: SyncState registra el estado de sincronización por conexión y tipo de entidad

The `sap-integration` bounded context SHALL maintain a `SyncState` entity that records, per combination of SAP connection (`connectionId`) and entity type (`entityType`), these counters: timestamp of the last successful sync (`lastSyncAt`), current lag (difference in seconds between `lastSyncAt` and the present), number of successfully processed units (`processedCount`) and number of failed units, including dead-lettered ones (`failedCount`). On the event path a unit is an event, and `SyncState` MUST be updated in the same job that runs the projection, before the job is marked completed. On the delta pull path a unit is one extraction cycle of a business object, and `entityType` is the business object code: `SyncState` MUST be updated when the cycle ends successfully, and when the cycle exhausts its retries.

#### Scenario: Sync exitoso actualiza lastSyncAt y processedCount

- **WHEN** the worker completes the projection of an event without error
- **THEN** the `SyncState` for the event's `connectionId` + `entityType` sets `lastSyncAt` to the current timestamp and adds 1 to `processedCount`

#### Scenario: Sync fallido (dead-lettered) incrementa failedCount

- **WHEN** a job exhausts all its retries and the event becomes `dead-lettered`
- **THEN** the corresponding `SyncState` adds 1 to `failedCount` without modifying `lastSyncAt` or `processedCount`

#### Scenario: Lag aumenta si no llegan eventos nuevos

- **WHEN** `lastSyncAt` is more than N seconds old and no new event has arrived
- **THEN** the computed lag reflects the time elapsed since `lastSyncAt`, indicating a possible delay or inactivity in the synchronization

#### Scenario: A successful pull cycle updates the business object's SyncState

- **WHEN** an extraction cycle of business object `BusinessPartner` ends successfully
- **THEN** the `SyncState` for that connection and `entityType = 'BusinessPartner'` sets `lastSyncAt` to the current timestamp and adds 1 to `processedCount`
- **AND** `processedCount` counts cycles, not extracted records

#### Scenario: A pull cycle that exhausts its retries increments failedCount

- **WHEN** an extraction cycle of business object `BusinessPartner` fails on its last allowed attempt
- **THEN** the `SyncState` for that connection and `entityType = 'BusinessPartner'` adds 1 to `failedCount` without modifying `lastSyncAt` or `processedCount`

#### Scenario: A pull cycle with zero new records still counts as a successful cycle

- **WHEN** an extraction cycle ends successfully and stored no record
- **THEN** `lastSyncAt` is updated and `processedCount` adds 1

### Requirement: El EventLog es consultable como audit trail de la ingesta

El EventLog SHALL ser consultable mediante filtros de `status` (received, processed,
dead-lettered), `type`, rango de `time` y `connectionId`. Cada fila MUST exponer:
`eventId`, `type`, `time`, `source`, payload, `status`, `attempts` y el timestamp
del último intento. La consulta MUST estar disponible en la interfaz de
administración del BC, tanto via GraphQL como para el dashboard frontend.

#### Scenario: Consulta por status dead-lettered devuelve los eventos fallidos

- **WHEN** un operador consulta el EventLog con filtro `status = 'dead-lettered'`
- **THEN** el resultado incluye todos los eventos que agotaron reintentos, con su payload, número de intentos y timestamp del último fallo

#### Scenario: Consulta por tipo de evento filtra correctamente

- **WHEN** un operador consulta el EventLog con filtro `type = 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1'`
- **THEN** solo se devuelven filas con ese tipo de evento exacto

### Requirement: Dashboard frontend muestra el estado de sync por tipo de entidad

El módulo frontend de `sap-integration` SHALL incluir una vista de dashboard mínima
que muestre, para cada tipo de entidad monitoreada, el estado de sincronización
actual: `lastSyncAt`, lag, `processedCount` y `failedCount` (datos del `SyncState`).
La vista MUST también listar los eventos recientes del EventLog con su estado.
El dashboard queda fuera del alcance el pulido visual avanzado (diferido).

#### Scenario: Dashboard carga y muestra SyncState por tipo de entidad

- **WHEN** un operador abre el dashboard de monitorización de `sap-integration`
- **THEN** ve una fila por cada tipo de entidad con `lastSyncAt`, lag en segundos, `processedCount` y `failedCount` extraídos del `SyncState`

#### Scenario: Dashboard muestra eventos recientes del EventLog con su estado

- **WHEN** el operador consulta la sección de eventos recientes del dashboard
- **THEN** ve los últimos eventos del EventLog con `eventId`, `type`, `time`, `status` y `attempts` visibles

#### Scenario: Evento dead-lettered es visible en el dashboard con su estado

- **WHEN** existe al menos un evento con `status = 'dead-lettered'` en el EventLog
- **THEN** el dashboard lo muestra con ese estado diferenciado (p.ej. indicador de error), permitiendo al operador identificarlo sin necesitar acceso directo a la BD
