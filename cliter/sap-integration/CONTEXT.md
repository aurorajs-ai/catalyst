# SAP Integration

## Purpose

BC de integración con SAP S/4HANA. Gestiona la sincronización de datos maestros
y transaccionales desde SAP hacia réplicas locales Aurora, dirigida por eventos
de SAP Event Mesh (CDC). Proporciona observabilidad completa de la tubería de
integración: registro de eventos, estados de sincronización y detalle de errores.

El dashboard de monitorización expone tres vistas de solo lectura: **Event Logs**
(inbox de CloudEvents con estado RECEIVED/PROCESSED/DEAD_LETTERED), **Sync States**
(contadores de éxito/fallo por entidad) y **Sync Errors** (detalle de cada fallo,
filtrable por origen (`source`: EVENT_MESH|POLLING) y tipo de entidad, con la fase
(`stage`: FETCH|PROJECT) que permite distinguir si SAP es inaccesible o si el
mapping Aurora es el que falla — D2 del diseño).

Filosofía: cero desarrollo ABAP; Aurora hace el fetch OData en respuesta a
eventos notification-only de SAP.

## Modules

| Module           | Aggregate                   | Responsibility                                                                                                                                                |
| ---------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sap-event-log`  | SapIntegrationSapEventLog   | Log append-only de eventos CloudEvents recibidos de SAP Event Mesh. Clave de idempotencia: eventId UNIQUE (D3). Estados: RECEIVED → PROCESSED / DEAD_LETTERED. |
| `sap-sync-state` | SapIntegrationSapSyncState  | Estado de sincronización por (connectionId, entityType). Contadores de éxito/fallo y timestamp de última sincronización. Fuente de datos del dashboard de monitorización. |
| `sap-sync-error` | SapIntegrationSapSyncError  | Almacén unificado de fallos de sincronización de AMBAS rutas (EVENT_MESH y POLLING), etiquetadas por `source`. Persiste causa, fase (`stage`: FETCH\|PROJECT), entidad y payload de error para autodiagnóstico. Vinculado a SapEventLog por `eventId` (nullable) cuando source=EVENT_MESH. Los contadores agregados siguen en SapSyncState; este módulo aporta el detalle. |

## Key Design Decisions

- **D1**: Aurora ejecuta el fetch OData (push-then-pull), no SAP Integration Suite.
- **D2**: Entrada por cola pull de SAP Event Mesh (BullMQ), no webhook push.
- **D3**: Idempotencia por UNIQUE(eventId); orden por time; sin coalescing en slice 1.
  connectionId es una etiqueta lógica opcional (env `SAP_CONNECTION_ID`, no un FK a
  tabla; ver abajo). Se persiste en EventLog y SyncState para filtrado de monitorización.
- **D8**: Cola interna BullMQ (Redis confirmado en infra). No NATS.
- **D11**: Flujo de ingesta registrado en sap-integration.module.ts por barrel-and-spread.

## Dependencies

### Uses (imports from)
- `@bridges/sap-integration/` — puerto SapEventProjector + token DI
- `@aurora/modules/handler-registry/` — KeyedHandlerRegistry + @Handler

### Used by (potential consumers)
- `partner` BC — proyecta réplica PartnerReplica via BusinessPartnerProjector
- Dashboard frontend — visualización de EventLog y SyncState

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
| `SAP_CONNECTION_BASE_URL`   | On-prem gateway base URL (classic path: `https://<host>:<port>/sap/opu/odata/sap/<SERVICE>/`) |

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

## Temporary: OData polling sync (DISPOSABLE — delete when EMIS is wired)

`BusinessPartnerPollingSync` (`@app/sap-integration/application/consumers/business-partner-polling.sync.ts`)
is a **throwaway full-scan poller** that bridges the gap until SAP Event Mesh (EMIS) is
provisioned. It uses `SapClient.fetchCollection()` to page through all `A_BusinessPartner`
records and projects each one via the same `BusinessPartnerProjectorAdapter` as the
event-driven path — the operation is idempotent.

**Default: OFF.** The poller does nothing unless `SAP_SYNC_POLL_ENABLED=true`.

| Variable                    | Default  | Description                                                     |
| --------------------------- | -------- | --------------------------------------------------------------- |
| `SAP_SYNC_POLL_ENABLED`     | `false`  | Set to `true` to activate the polling scan. Off by default.     |
| `SAP_SYNC_POLL_INTERVAL_MS` | `900000` | Tick interval in ms (15 min). Changing it requires a restart — `@Interval` is compiled into the decorator. |
| `SAP_SYNC_POLL_PAGE_SIZE`   | `200`    | Records per OData page (`$top`).                                |
| `SAP_SYNC_POLL_MAX_PAGES`   | `1000`   | Safety cap: max pages fetched per scan. If hit, a `WARN` is logged — it typically means the OData service is ignoring `$skip`/`$top` paging and every page returns the same full dataset (infinite-loop risk). |

`SAP_CONNECTION_ID` (see above) is also stamped on the resulting `SyncState` row.

**Delete steps (when EMIS is wired):**
1. Delete `backend/src/@app/sap-integration/application/consumers/business-partner-polling.sync.ts`
   (deleting the file also removes all `SapSyncErrorService.record()` calls that live inside it;
   the `SapSyncErrorService` and the `SapSyncError` aggregate are **permanent** and must NOT be deleted).
2. Remove the `BusinessPartnerPollingSync` export from `…/consumers/index.ts`
3. Remove the `BusinessPartnerPollingSync` provider line (and its comment) from `@api/sap-integration/sap-integration.module.ts`
   (the `SapSyncErrorService` provider registered in the same module stays).
4. Remove `SAP_SYNC_POLL_ENABLED`, `SAP_SYNC_POLL_INTERVAL_MS`, `SAP_SYNC_POLL_PAGE_SIZE` from `backend/.env` and any deployment config
5. Delete this subsection from `CONTEXT.md`
