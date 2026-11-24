# SAP Integration

## Purpose

BC de integración con SAP S/4HANA. Gestiona la sincronización de datos maestros
y transaccionales desde SAP hacia Aurora por dos rutas de entrada independientes:
la dirigida por eventos de SAP Event Mesh (CDC) y la extracción programada por
delta sobre OData (ruta pull). Proporciona observabilidad completa de la tubería
de integración: registro de eventos, estados de sincronización y detalle de errores.

El panel de monitorización expone tres vistas de consulta (sin alta ni edición; sus filas se pueden eliminar): **Event Logs**
(inbox de CloudEvents con estado RECEIVED/PROCESSED/DEAD_LETTERED), **Sync States**
(contadores de éxito/fallo por entidad) y **Sync Errors** (detalle de cada fallo,
filtrable por origen (`source`: EVENT_MESH|POLLING) y tipo de entidad, con la fase
(`stage`: FETCH|PROJECT) que permite distinguir si SAP es inaccesible o si el
mapping Aurora es el que falla — D2 del diseño).

Filosofía: cero desarrollo ABAP. En la ruta de eventos Aurora hace el fetch OData
en respuesta a eventos notification-only de SAP; en la ruta pull Aurora pregunta a
SAP por lo que cambió desde la última extracción.

## Modules

| Module           | Aggregate                   | Responsibility                                                                                                                                                |
| ---------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sap-event-log`  | SapIntegrationSapEventLog   | Log append-only de eventos CloudEvents recibidos de SAP Event Mesh. Índice único en eventId (D3). Estados: RECEIVED → PROCESSED / DEAD_LETTERED. |
| `sap-sync-state` | SapIntegrationSapSyncState  | Estado de sincronización por (connectionId, entityType). Contadores de éxito/fallo y timestamp de última sincronización. Fuente de datos del dashboard de monitorización. |
| `sap-sync-error` | SapIntegrationSapSyncError  | Almacén unificado de fallos de sincronización de AMBAS rutas (EVENT_MESH y POLLING, esta última es la ruta pull), etiquetadas por `source`. Persiste causa, fase (`stage`: FETCH\|PROJECT), entidad y payload de error para autodiagnóstico. Vinculado a SapEventLog por `eventId` (nullable) cuando source=EVENT_MESH. Los contadores agregados siguen en SapSyncState; este módulo aporta el detalle. |
| `sap-pull-source` | SapIntegrationSapPullSource | Configuración de la extracción por delta de UN objeto de negocio (una fila por `businessObjectCode`), editable desde el panel. Contiene el servicio OData, el entity set, la clave, los cuatro campos de fecha/hora, el paginado, el solape y una marca de agua por pasada (`watermarkDate` + `watermarkTime` para la pasada A, `creationWatermarkDate` + `creationWatermarkTime` para la B). El scheduler programa un job por fuente activa (`isActive`). |
| `sap-pull-record` | SapIntegrationSapPullRecord | Un registro extraído por fila, con su `payload` OData crudo y su `status` (PENDING \| PROCESSED \| FAILED). La tabla es la cola: un consumidor lee las filas pendientes y las marca; el extractor solo inserta (BR-SAP-PULL-RECORD-001). `businessObjectCode` es escalar, sin FK a la fuente. |

## Key Design Decisions

- **D1**: Aurora ejecuta el fetch OData (push-then-pull), no SAP Integration Suite.
- **D2**: Entrada por cola pull de SAP Event Mesh (BullMQ), no webhook push.
- **D3**: Idempotencia sobre el índice único de eventId; orden por time; sin coalescing en slice 1.
  connectionId es una etiqueta lógica opcional (env `SAP_CONNECTION_ID`, no un FK a
  tabla; ver abajo). Se persiste en EventLog y SyncState para filtrado de monitorización.
- **D8**: Cola interna BullMQ (Redis confirmado en infra). No NATS.
- **D11**: Flujo de ingesta registrado en sap-integration.module.ts por barrel-and-spread.
- Ruta pull: extracción por delta con paginado por keyset en dos pasadas, marca de agua en la fila de la fuente, cola BullMQ `sap-pull` y bloqueo advisory de Postgres por fuente (ver «SAP Pull Path»).

## Dependencies

### Uses (imports from)
- `@bridges/sap-integration/` — puerto SapEventProjector (el worker lo descubre por `@Handler`)
- `@aurora/modules/handler-registry/` — KeyedHandlerRegistry + @Handler
- `@config/bullmq/` — colas `sap-sync` y `sap-pull`

### Used by (potential consumers)
- BCs consumidores de la ruta de eventos — registran un proyector que implementa el puerto `SapEventProjector` de `@bridges/sap-integration/sap-event/` (el worker lo descubre por `@Handler`); este BC no conoce a sus consumidores
- Frontend del panel — pantallas de monitorización y de configuración de fuentes
- Consumidores de registros pull — escuchan el evento timbre de su objeto de negocio (`sapPullPendingEvent` de `@bridges/sap-integration/sap-pull-record/`) y leen `SapPullRecord`

## Configuration — SAP Connection (SOPS-managed)

The SAP OData connection has **two interchangeable transports**, selected by
`SAP_CONNECTION_TYPE`. Both implement the same `SapConnectionPort`; the active one is
bound to `SAP_CONNECTION_PORT` by a factory provider at module init.

| Variable              | Default        | Description                                  |
| --------------------- | -------------- | -------------------------------------------- |
| `SAP_CONNECTION_TYPE` | `public-cloud` | `public-cloud` (OAuth2 CC) or `on-premise` (basic auth) |

All credentials below are **outbound** and MUST be stored SOPS-encrypted in
`backend/.env` — never in plaintext, never bcrypt-hashed (D7). `SAP_CONNECTION_BASE_URL`
is shared by both transports.

### Public Cloud (`SAP_CONNECTION_TYPE=public-cloud`, default) — OAuth2 Client Credentials

| Variable                      | Description                                              |
| ----------------------------- | -------------------------------------------------------- |
| `SAP_CONNECTION_TOKEN_URL`    | SAP UAA OAuth2 token endpoint URL                        |
| `SAP_CONNECTION_CLIENT_ID`    | OAuth2 client identifier (from Communication Arrangement)|
| `SAP_CONNECTION_CLIENT_SECRET`| OAuth2 client secret                                     |
| `SAP_CONNECTION_BASE_URL`     | SAP OData base URL (e.g. https://my-tenant.s4hana.cloud.sap) |

### On-Premise (`SAP_CONNECTION_TYPE=on-premise`) — Basic auth (technical user)

For an S/4 reachable directly (e.g. Aurora hosted inside the customer VPN with network
access to the gateway). No Cloud Connector / Integration Suite — Aurora calls the OData
gateway directly (D1).

| Variable                    | Description                                                          |
| --------------------------- | ------------------------------------------------------------------- |
| `SAP_CONNECTION_USERNAME`   | Technical/communication user for the on-prem OData gateway           |
| `SAP_CONNECTION_PASSWORD`   | Password for that user (outbound secret → SOPS, never bcrypt)        |
| `SAP_CONNECTION_BASE_URL`   | On-prem gateway base URL, ending BEFORE the service (`https://<host>:<port>/sap/opu/odata/sap`); `SapClient` appends `/<service>/<entitySet>` |

> Auth seam (D5): the port abstracts the **Authorization header** (`Bearer …` for OAuth,
> `Basic base64(user:pass)` for on-prem). x.509/mTLS is NOT implemented — it would be a
> transport-level variant (`applyAuth` with an httpsAgent) and is left as a documented
> future seam. A 401 under basic auth = bad credentials; the OAuth retry-on-401 path is a
> harmless no-op for the on-prem adapter.

Optional tuning variables (with sane defaults, apply to both transports):

| Variable                        | Default | Description                                                                                                                                                                                                                                                                  |
| ------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SAP_CLIENT_MAX_RETRIES`        | 3       | Number of 429 retries before throwing SapThrottleError                                                                                                                                                                                                                       |
| `SAP_CLIENT_BACKOFF_BASE_MS`    | 1000    | Base interval in ms for exponential backoff                                                                                                                                                                                                                                  |
| `SAP_CLIENT_MAX_CONCURRENCY`    | 15      | Max concurrent OData requests (SAP guidance ~15)                                                                                                                                                                                                                             |
| `SAP_CONNECTION_INSECURE_TLS`   | `false` | **Opt-in.** Skip TLS certificate verification for the SAP OData client. Use only for an internal/VPN S/4 with a self-signed or private-CA certificate that Node rejects. The channel stays TLS-encrypted — only cert identity is not verified. Prefer `NODE_EXTRA_CA_CERTS` (add the CA cert) when the certificate is obtainable — that preserves full verification. Setting `SAP_CONNECTION_BASE_URL` to an `http://` URL is a cleartext alternative but sends credentials in the clear (less secure). |

To add these to the SOPS-encrypted `.env`, run:

```bash
# Decrypt, add values, re-encrypt
catalyst env encrypt
# or using sops directly:
sops backend/.env
```

Add the lines for the chosen transport (replace placeholders):

```
# Public Cloud (default)
SAP_CONNECTION_TYPE=public-cloud
SAP_CONNECTION_TOKEN_URL=https://<tenant>.authentication.<region>.hana.ondemand.com/oauth/token
SAP_CONNECTION_CLIENT_ID=<client-id-from-communication-arrangement>
SAP_CONNECTION_CLIENT_SECRET=<client-secret-from-communication-arrangement>
SAP_CONNECTION_BASE_URL=https://<tenant>.s4hana.cloud.sap

# --- OR On-Premise (basic auth) ---
SAP_CONNECTION_TYPE=on-premise
SAP_CONNECTION_USERNAME=<technical-user>
SAP_CONNECTION_PASSWORD=<technical-user-password>
SAP_CONNECTION_BASE_URL=https://<host>:<port>
```

Bootstrap behaviour (per transport, type-gated): the **selected** adapter validates its
own vars at startup. All of its vars absent → the BC stays **inert** (warn, app boots
fine, no SAP traffic). A **partial** set (some present, some missing) → **fail-fast** at
boot. The non-selected adapter stays inert regardless (it never validates the other
transport's vars), so the shared `SAP_CONNECTION_BASE_URL` does not trip a false partial.

## Configuration — SAP Event Mesh (SOPS-managed)

The `SapEventMeshConsumer` pulls CloudEvents from an SAP Event Mesh queue via the REST
messaging API. These variables are also **outbound** credentials; store SOPS-encrypted.

| Variable               | Description                                                                |
| ---------------------- | -------------------------------------------------------------------------- |
| `SAP_EVENT_MESH_URL`   | Base URL of the SAP Event Mesh service instance                            |
| `SAP_EVENT_MESH_QUEUE` | Name of the provisioned queue to poll                                      |
| `SAP_EVENT_MESH_TOKEN` | Bearer token for Event Mesh REST messaging API (OAuth2 endpoint TBD — see wire seam below) |

### Event Mesh Wire Seam (Open Precondition — D2 / Design Open Questions)

The precise OAuth2 flow for SAP Event Mesh differs from the OData connection:
Event Mesh uses a **separate service key** (SAP BTP service binding), not the same
Communication Arrangement as OData. Slice 1 reads the token directly from
`SAP_EVENT_MESH_TOKEN` for simplicity. When the live broker is wired, replace
`this.configService.get('SAP_EVENT_MESH_TOKEN')` in `SapEventMeshConsumer.pull()`
with a proper OAuth2 Client Credentials flow against the Event Mesh service key endpoint.

The pull URL follows the SAP Event Mesh REST messaging API:

```
GET <SAP_EVENT_MESH_URL>/messagingrest/v1/queues/<queue>/messages/consumption
```

- HTTP 200 → message available; body is the CloudEvents 1.0 JSON envelope.
- HTTP 204 → queue empty; no message consumed.

Preconditions (SAP-side, no ABAP required):
1. SAP Event Mesh queue provisioned with the correct subscription/topic filter.
2. Service key created and granted `consume` permission for the queue.
3. OAuth2 credentials from the service key stored as `SAP_EVENT_MESH_TOKEN` (or wired
   via a dedicated token service once the broker config is confirmed).

## Configuration — Connection Label (non-secret, optional)

All SAP connection **credentials** and transport configuration live in env/SOPS only
(see sections above). There is no `SapConnection` DB table — connection config is
never stored in the database.

The single optional env var below is a **non-secret logical label** that identifies
the SAP system in monitoring views. It does NOT affect auth or routing.

| Variable            | Default | Description                                                                                   |
| ------------------- | ------- | --------------------------------------------------------------------------------------------- |
| `SAP_CONNECTION_ID` | _(none)_ | Optional logical label for the SAP system (e.g. `PRD-S4`). Stamped onto `SapEventLog.connectionId` and `SapSyncState.connectionId` for monitoring grouping. Null when unset — the columns are nullable and the monitoring filter degrades gracefully. |

`SAP_CONNECTION_ID` is read once per `SapEventMeshScheduler.drainQueue()` tick and
threaded into every message processed in that batch. It is **not** SOPS-encrypted
(it is a label, not a credential). Set it in `backend/.env` as a plain value:

```
SAP_CONNECTION_ID=PRD-S4
```

## SAP Pull Path (OData delta extraction)

Segunda ruta de entrada, independiente de Event Mesh. No escribe `SapEventLog` ni toca el
projector: solo reutiliza `SapConnectionPort`, `SapClient`, `SapSyncState`, `SapSyncError` y
el panel. Todo lo que sabe de la entidad SAP viene de una fila `SapPullSource`; añadir un
objeto de negocio es crear una fila, no escribir código.

| Pieza | Ubicación | Papel |
| ----- | --------- | ----- |
| `SapPullScheduler` | `application/consumers/sap-pull.scheduler.ts` | Mantiene un job scheduler de BullMQ `sap-pull:<sourceId>` (cada `intervalMinutes`) por fuente activa y elimina los `sap-pull:*` sobrantes. Reconcilia en `onApplicationBootstrap` y en los eventos `sapIntegration.sapPullSource.created\|updated\|upserted\|deleted`. |
| `SapPullWorker` | `application/workers/sap-pull-worker.ts` | `@Processor('sap-pull')`. Toma un `pg_try_advisory_lock(int4, int4)` de sesión por fuente en un cliente dedicado (BR-SAP-PULL-SOURCE-003). Delega en el extractor, emite el timbre y libera el bloqueo. Al agotar los reintentos escribe `SapSyncState` (fallo) y `SapSyncError` (`source=POLLING`, `stage` de la etapa que falló). |
| `SapPullExtractorService` | `application/services/sap-pull-extractor.service.ts` | Un ciclo: lee las páginas, guarda cada una como filas `PENDING`, escribe la marca de agua al final (BR-SAP-PULL-SOURCE-001), actualiza `SapSyncState` y purga por retención (BR-SAP-PULL-RECORD-001). Escribe por los servicios generados, nunca por handlers, para no emitir `sapPullSource.updated` en cada ciclo. |
| `sap-pull-delta.ts` | `application/services/` | Funciones puras: filtro delta, `$orderby`, posición de paginado, solape y marca de agua. |
| `sapPullLockKey` | `application/workers/sap-pull-lock.ts` | Clave del bloqueo: namespace fijo + primeros 4 bytes de `sha256(sourceId)`. |

### Cola

`sap-pull` se registra en `SapQueueModule` junto a `sap-sync` y aparece en el Queue Manager
(declarada en `sapQueueDeclarations`, vía `QueueDeclarationModule.forFeature`). Opciones por defecto
del job: `SAP_PULL_MAX_ATTEMPTS` (3) y `SAP_PULL_BACKOFF_MS` (60000, exponencial); retención
igual a la de `sap-sync`.

### Campos de `SapPullSource`

| Campo | Defecto | Descripción |
| ----- | ------- | ----------- |
| `businessObjectCode` | — | Clave única del objeto de negocio; es el `entityType` de los registros de monitorización y el sufijo del evento timbre. |
| `service`, `entitySet` | — | Segmento de ruta del servicio OData y entity set. |
| `keyField` | — | Propiedad clave de la entidad: último criterio de `$orderby` y `sapKey` de cada fila. Única, nunca nula y de tipo `Edm.String` (el filtro keyset la entrecomilla; BR-SAP-PULL-SOURCE-002). |
| `expand`, `select` | `NULL` | Sintaxis OData con comas. Con `select`, la petición añade `keyField` y los cuatro campos de fecha/hora. |
| `creationDateField`, `creationTimeField`, `changeDateField`, `changeTimeField` | — | Nombres de las propiedades de fecha y hora de creación y de cambio. |
| `pageSize` | 500 | `$top` por página. |
| `intervalMinutes` | 15 | Frecuencia del job scheduler. |
| `overlapSeconds` | 600 | Se resta a la marca de agua en la primera página de cada pasada. |
| `maxAttempts` | 5 | Intentos máximos de un registro `FAILED` antes de dejar de ser reintentable; intención declarada: ningún código de este BC lo lee, lo aplica el consumidor. |
| `retentionDays` | 30 | Antigüedad a partir de la cual se purgan los registros `PROCESSED`. |
| `isActive` | `false` | Solo las fuentes activas tienen job programado. |
| `watermarkDate`, `watermarkTime` | `NULL` | Marca de agua de la pasada A: fecha y hora (`HH:MM:SS`) en el marco de tiempo de SAP del último cambio guardado por esa pasada. Ambas nulas = la pasada nunca corrió (BR-SAP-PULL-SOURCE-001). Reescribirlas desde el panel fuerza una reextracción. |
| `creationWatermarkDate`, `creationWatermarkTime` | `NULL` | Marca de agua de la pasada B: igual que la anterior, pero de la última creación guardada por la pasada B (registros nunca modificados). Cada pasada avanza solo la suya. |

Una marca con una sola mitad informada: ver BR-SAP-PULL-SOURCE-001.

#### Ejemplo: `A_BusinessPartner`

| Campo | Valor |
| ----- | ----- |
| `businessObjectCode` | `BusinessPartner` |
| `service` | `API_BUSINESS_PARTNER` |
| `entitySet` | `A_BusinessPartner` |
| `keyField` | `BusinessPartner` |
| `creationDateField` / `creationTimeField` | `CreationDate` / `CreationTime` |
| `changeDateField` / `changeTimeField` | `LastChangeDate` / `LastChangeTime` |
| `expand` | `to_BusinessPartnerAddress` (opcional) |
| `isActive` | `true` |

No hay fila sembrada: el operador la crea desde el panel y, tras asignar los permisos
generados a los roles, el scheduler crea su job al guardar.

### Ciclo de extracción

Un ciclo ejecuta **dos pasadas**, cada una con su propio orden total y su propio keyset
(paginado «estrictamente después del último registro leído», sin `$skip`):

| Pasada | Registros | `$orderby` |
| ------ | --------- | ---------- |
| A | con fecha de cambio | `<changeDate>,<changeTime>,<keyField>` |
| B | sin fecha de cambio | `<creationDate>,<creationTime>,<keyField>` |

Una pasada termina cuando una página devuelve menos de `pageSize` registros. La marca de agua
nueva se escribe según BR-SAP-PULL-SOURCE-001. Un registro con fecha
en la pasada pero sin su hora rompe el keyset, y el ciclo falla nombrando el campo y la clave
(`readPassPosition`, `sap-pull-delta.ts:90`).
Las duplicidades por solape o por cambios a mitad de ciclo son esperadas: el consumidor debe
ser idempotente y procesar por `rowId` ascendente.

### Timbre (doorbell)

Al final de cada ciclo con el bloqueo tomado, éxito o fallo, el worker emite en proceso
`sapIntegration.sapPullRecord.pending.<businessObjectCode>` (p. ej. `…pending.BusinessPartner`)
sin datos (BR-SAP-PULL-RECORD-002), con el nombre construido por `sapPullPendingEvent`, función
exportada en `@bridges/sap-integration/sap-pull-record/` (no es un puerto).

### Monitorización de la ruta pull

`SapSyncState` cuenta ciclos correctos, no registros, con `entityType = businessObjectCode`. Los fallos
agotados llegan a `SapSyncError` con `source=POLLING` y `stage` FETCH (lectura de SAP) o PROJECT
(guardado en Aurora). El fallo de un registro concreto lo registra el consumidor en la propia fila
`SapPullRecord` (`FAILED`, `attempts`, `errorMessage`).

`SAP_CONNECTION_ID` (ver arriba) se lee una vez por ciclo y se estampa en `SapSyncState` y `SapSyncError`.
