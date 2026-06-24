# sap-integration-monitoring Specification

## Purpose
TBD - created by archiving change add-sap-integration-bc. Update Purpose after archive.
## Requirements
### Requirement: SyncState registra el estado de sincronización por conexión y tipo de entidad

El bounded context `sap-integration` SHALL mantener una entidad `SyncState` que
registra, por combinación de conexión SAP (`connectionId`) y tipo de entidad SAP
(`entityType`), los siguientes contadores: timestamp del último sync exitoso
(`lastSyncAt`), lag actual (diferencia en segundos entre `lastSyncAt` y el momento
presente), número de eventos procesados con éxito (`processedCount`) y número de
eventos fallidos incluyendo dead-lettered (`failedCount`). El `SyncState` MUST
actualizarse en el mismo job que ejecuta la proyección, antes de marcar el job
como completado.

#### Scenario: Sync exitoso actualiza lastSyncAt y processedCount

- **WHEN** el worker completa la proyección de un evento sin error
- **THEN** el `SyncState` para la combinación `connectionId` + `entityType` del evento actualiza `lastSyncAt` al timestamp actual y suma 1 a `processedCount`

#### Scenario: Sync fallido (dead-lettered) incrementa failedCount

- **WHEN** un job agota todos sus reintentos y el evento pasa a `dead-lettered`
- **THEN** el `SyncState` correspondiente suma 1 a `failedCount` sin modificar `lastSyncAt` ni `processedCount`

#### Scenario: Lag aumenta si no llegan eventos nuevos

- **WHEN** `lastSyncAt` tiene más de N segundos de antigüedad y no ha llegado ningún evento nuevo
- **THEN** el lag calculado refleja el tiempo transcurrido desde `lastSyncAt`, indicando posible retraso o inactividad en la sincronización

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

