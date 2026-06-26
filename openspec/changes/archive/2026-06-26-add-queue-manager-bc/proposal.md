## Why

BullMQ powers background work across the platform (today the SAP sync queue, tomorrow more), but there is no way to see what's happening inside a queue or act on stuck jobs — operators are blind to depth, retries, failures, and dead-letters. The current Redis connection (`BullModule.forRoot`) also sits inside the `sap-integration` BC, wrongly coupling global queue infrastructure to one domain. This change introduces a dedicated, reusable `queue-manager` bounded context: it owns the global queue connection and provides a live observability + management panel for **any** registered queue, integrated in the Aurora dashboard.

## What Changes

- **New `queue-manager` BC** (no persistence — a live viewer over Redis), independent of `sap-integration`.
- **Extract the global Redis connection** (`BullModule.forRootAsync`) out of `sap-integration` into `queue-manager`. `@nestjs/bullmq` registers `forRoot` as a global configuration, so `sap-integration` keeps its `registerQueueAsync({ SAP_SYNC_QUEUE })` and consumes the connection with **no import** of `queue-manager`.
- **Queue inspection (read):** list queues with per-status counts, queue detail, paginated jobs by status, job detail + logs, Redis stats, and metrics — exposed over GraphQL, backed by a `QueueInspectorPort` (own types) whose adapter wraps `@bull-board/api/bullMQAdapter`. **No** `@bull-board/express` and **no** bull-board UI.
- **Queue operations (write):** retry/promote/pause/resume, clean/empty/obliterate, and add/duplicate/update-job-data — all behind `@Auth` with **tiered permissions** (`read` / `operate` / `author` / `destroy`).
- **Explicit queue registry:** each BC registers its queue name(s) into a DI token the panel reads — deterministic, no Redis key-scanning, no central registry file.
- **Angular panel** in the admin area: Redis KPI tiles + filterable queue table; queue detail with status tabs, paginated job table, and a job drawer (lifecycle timeline + Datos/Opciones/Registros/Error + actions); a duplicate/edit-data dialog. Live via polling.
- **UI is built exclusively from Spartan UI components** (consulted through the spartan MCP) and Aurora's existing data-table composables — no reinvented primitives. Mockups: https://claude.ai/code/artifact/3f4eafc9-a438-4aef-bfea-4c16abb78cb0

**Non-goals:** persisting queue/job history (the panel is stateless; durable audit lives in each domain, e.g. `SapEventLog`); queue grouping (bull-board 8.0.1 has none); WebSocket/subscription live updates (Aurora uses polling).

## Capabilities

### New Capabilities

- `queue-connection`: the global BullMQ/Redis connection owned by `queue-manager` and consumed app-wide; the explicit per-BC queue registry that makes queues inspectable.
- `queue-inspection`: read-side observability — enumerate queues, per-status counts, paginated jobs, job detail/logs, Redis stats and metrics, through the `QueueInspectorPort` + bull-board adapter.
- `queue-operations`: write-side management — retry/promote/pause/resume, clean/empty/obliterate, add/duplicate/update-job-data, each gated by a permission tier.
- `queue-manager-ui`: the Angular admin panel — queue list with Redis KPIs, queue detail with status tabs and job drawer, duplicate/edit dialog; Spartan-only components; live polling; permission-gated controls.

### Modified Capabilities

_(none — extracting `forRoot` from `sap-integration` is an implementation refactor that does not change any spec'd SAP behaviour; the SAP queue continues to register and process unchanged.)_

## Business rules affected

None — no active Business Rule governs the `queue-manager` bounded context (it is technical infrastructure; its invariants are architectural and covered by Harness Rules, not domain business rules).

## Harness rules applicable

- **HR-MODES-001** (`informational`) — COMPLY: built in **framework mode** as reusable infrastructure (a generic panel for any BC), the appropriate mindset for this BC.
- **HR-MODULES-001** (`blocking`) — COMPLY: a real new BC module, not a shadow module; the `sap-integration` change edits its existing module directly.
- **HR-CODEGEN-001** (`blocking`) — COMPLY: `queue-manager` is entirely hand-written (no `@aurora-catalyst-generated` files); nothing is shadowed.
- **HR-FLOWS-001** (`blocking`) — COMPLY: hand-written providers registered by barrel-and-spread in the BC module, imported once in `app.module`; GraphQL input DTOs come from `@api/graphql`; no duplicated dispatch.
- **HR-ACL-001** (`blocking`) — COMPLY: the adapter maps bull-board's own typings to our DTOs and consumes canonical `@api/graphql` types; no `as unknown as` double cast.
- **HR-BARRELS-001** (`informational`) / **HR-BARRELS-002** (`blocking`) — COMPLY: imports use the barrel form; no `@bridges` barrel surface is touched.

_(HR-BRIDGES-001 / HR-MODGRAPH-001 / HR-PORTS-001 do not govern: the port and adapter both live in `@app/queue-manager` — no cross-BC bridge and no `@aurora ↔ app` cross-layer dependency. The connection is shared via `@nestjs/bullmq`'s built-in global config, so no module import crosses BC boundaries.)_

## Impact

- **New code:** `backend/src/@app/queue-manager/**` (domain port, infrastructure adapter, application services), `backend/src/@api/queue-manager/**` (module + GraphQL resolvers), `frontend/src/app/domains/admin/bounded-contexts/queue-manager/**`.
- **Moved/edited:** `backend/src/@config/bullmq/**` — `forRoot` extracted into a `queue-manager`-owned root module; `backend/src/@app/sap-integration/**` and `@api/sap-integration/sap-integration.module.ts` — drops `forRoot`, keeps `registerQueue`, contributes `SAP_SYNC_QUEUE` to the queue registry.
- **New dependency:** `@bull-board/api` only (peer `@bull-board/ui` is install-time noise, never loaded at runtime).
- **New permissions:** `queue-manager.read|operate|author|destroy` seeded for IAM.
- **Security surface:** new GraphQL endpoints, destructive operations (clean/empty/obliterate) and authoring operations (add/duplicate/update-job-data) → `/security-review` in fresh context before the verification gate; Complex tier → `judgment-day` as the gate. TDD active for hand-written backend logic.
- **SAP caveat (design note):** a job added/duplicated/edited via the panel bypasses `SapIngestHandler`, so it gets no `SapEventLog` row (no audit, no `eventId` dedupe) and the worker logs "no row found" on completion — inherent to injecting below the inbox; the dialog must warn about it.
