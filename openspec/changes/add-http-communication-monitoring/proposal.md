# Proposal

## Why

A client being migrated to Aurora Catalyst must know what was sent to and received from each external
system, and must be able to query it from the application. Today no call leaves a trace:
`HttpService` (axios) and global `fetch` are used by SAP, northwind, the Google and Microsoft mailboxes
and the AI providers, with no interceptor and no log. This is piece P3 of PRD doc-17, the first piece
of a possible integrator. Its prerequisites have shipped: the request context (P1, T-458) and the
auditing bounded context with data-change auditing (P2, T-459). Backlog task: T-460.

## What Changes

- New **HTTP monitor** contract `AUDITING_HTTP_MONITOR`, declared in the scaffold
  (`backend/src/@aurora/modules/http-monitor/`) and implemented by the `auditing` bounded context
  (shipped inside the `tools` package). The contract was approved through the Architectural Artifact
  Gate. It offers three operations:
  - `createHttpService(declaration)`: a dedicated axios instance with interceptors, wrapped as a Nest
    `HttpService`;
  - `createFetch(declaration)`: a `fetch` with the standard signature, for global-fetch consumers and
    for the Anthropic and OpenAI SDKs (both accept a custom `fetch` in their client constructor);
  - `withBusinessKey(key, fn)`: an ambient scope. Every monitored call made inside it carries the key.
- Capture is opt-in per integration. Each consumer declares
  `{ system, level: 'METADATA' | 'PAYLOAD', maskedBodyFields? }`. A call that is not made through a
  monitored client is never recorded. There is no global interceptor and no URL-pattern table.
- Declared integrations:
  - SAP (`sap`): client, public-cloud token adapter and Event Mesh consumer, `PAYLOAD`;
  - northwind (`northwind`): push, SAP auth and Datasphere, `PAYLOAD`;
  - Google mailbox token (`google`), `METADATA`;
  - Microsoft Graph (`microsoft-graph`): reader, token cache and outbound transport, `PAYLOAD`;
  - Anthropic (`anthropic`): tools assistant model and the two business-partner-portal services,
    `METADATA`;
  - OpenAI-compatible (`openai-compatible`), `METADATA`.

  The AI integrations are `METADATA` on purpose: their payload duplicates what their own modules
  already store (assistant turns: question, answer, tokens and model; supplier document: `ocrData`
  and the stored PDF).
  `SapClient` keeps its optional insecure-TLS `httpsAgent`.
- `METADATA` stores the system, method, URL, status, duration, error, identity (actor, impersonator,
  tenants, correlation id) and business key. `PAYLOAD` also stores:
  - the request and response headers, with `authorization`, `proxy-authorization`, `cookie`,
    `set-cookie` and `x-api-key` always masked;
  - the request and response bodies, with the declared fields masked by key name in JSON and
    form-urlencoded bodies, then truncated to 64 KiB. The original size and a truncated flag are kept.
- The record is written outside the real call. Records go to a bounded in-memory buffer, which is
  flushed in batches. A capture or write failure is logged, and it is never thrown into the call nor
  awaited by it.
- **BREAKING** (blueprint only, no table or code exists): `blueprint/auditing/http-communication.module.yaml`
  and its CLI template copy are rewritten:
  - columns removed: `rowId`, `tags`, `event`, `requestData`, `responseData`, `requestError`,
    `responseError`, `isReprocessing`, `originalCommunicationId`, `updatedAt`, `deletedAt`;
  - the record is immutable, like `data-change`: every write operation is excluded from the API;
  - an index on `businessKey` and a composite index on `(system, startedAt)`.
- A read-only API with the single permission `auditing.httpCommunication.get` (administrators only).
  Read-only list and detail screens offer search by business key and filter by system.
- Retention: the new key-value `auditing.httpCommunication.retentionDays` (`NUMBER`, seeded `30`). A
  daily batched purge runs under an advisory lock, mirroring data-change.
- Global switch: the new environment variable `HTTP_MONITORING_ENABLED` (default `true`). It is read
  once at boot and parsed like `AUDITING_ENABLED`. With `false`, monitored clients make the real call
  and record nothing. `AUDITING_ENABLED` keeps governing data-change only.
- Excluded on purpose:
  - the MCP loopback client (`mcp-graphql-http.client.ts`);
  - the OAuth CIMD document fetcher;
  - the `authorization-code` controller;
  - the Aurora Hub consumer (raw axios).
  They are internal or fetch arbitrary URLs, and no present need asks for them.
- Nothing is added for future PRD pieces P4–P8: no reprocessing, retry, catalog or tag column.

## Capabilities

### New Capabilities

- `auditing-http-communication`: the HTTP monitor contract and its capture semantics (opt-in
  declaration, levels, masking, truncation, business key, identity, failure isolation and the global
  switch). It also covers the `auditing/http-communication` record, its read-only API and permission,
  its screens, and its retention purge.

### Modified Capabilities

None. No existing spec owns outbound HTTP behavior. The behavior of `cross-bc-ports` and
`request-context` is unchanged: the monitor only reads the request context.

## Processes affected

None. The communication screens are consultation screens. No process of `auditing`, `sap-integration`,
`tools` or any other bounded context gains, loses or reorders a step. The outcome is re-checked with
`/processes:check` before the pull request (acceptance criterion #9).

## Business rules affected

- `BR-TOOLS-MAILBOX-001` — mantiene. Microsoft Graph is monitored at `PAYLOAD` and declares
  `client_secret`, `access_token` and `refresh_token` as masked body fields. Google is monitored at
  `METADATA`, so no body is stored. No read of the communication log returns a mailbox secret.
- `BR-TOOLS-MAILBOX-006` — mantiene. Testing an unsaved secret still writes no mailbox record or
  status. A monitored call made by that test is recorded with its secret fields masked.
- `BR-TOOLS-ASSISTANT-CONVERSATION-001` — mantiene. The communication purge mirrors its retention
  semantics (configured days, definitive deletion, an invalid value deletes nothing) without changing
  it. The assistant is captured at `METADATA`, so no question or answer is copied into the
  communication log and the rule's own read permission and retention stay the only path to them.
- `BR-TOOLS-ASSISTANT-USAGE-001` — mantiene. The monitored `fetch` is transparent to the SDK, so the
  token usage the provider reports is recorded as before.
- `BR-NORTHWIND-SHIPMENT-003` — mantiene. Each retry of a northwind push is a separate call and leaves its
  own record. The retry policy is unchanged.
- The `BR-BPP-SUPPLIER-DOCUMENT-*` rules that govern `@app/business-partner-portal/anthropic/**` —
  mantiene. Only the SDK client receives a monitored `fetch`. Extraction and OCR behavior is
  unchanged.
- `BR-SAP-PULL-SOURCE-001`, `BR-SAP-PULL-SOURCE-003` — mantiene. Monitoring neither delays nor fails a
  SAP call, so pass and lock semantics are unchanged.

### Nuevas

- BR-AUDITING-HTTP-COMMUNICATION en `auditing/http-communication` — Solo se registran las llamadas de una integración declarada, con el nivel que declara (metadatos o payload); sin declaración no se registra nada
- BR-AUDITING-HTTP-COMMUNICATION en `auditing/http-communication` — Las cabeceras sensibles se guardan siempre como `[masked]`; los campos de cuerpo declarados se enmascaran antes de truncar cada cuerpo a 64 KiB, y se conservan el tamaño original y la marca de truncado
- BR-AUDITING-HTTP-COMMUNICATION en `auditing/http-communication` — Un fallo al capturar o escribir el registro nunca rompe ni retrasa la llamada real; una llamada sin contexto de petición no se registra y deja un aviso en el log
- BR-AUDITING-HTTP-COMMUNICATION en `auditing/http-communication` — El registro de comunicaciones es inmutable: la API solo lee, y solo la purga por retención (`auditing.httpCommunication.retentionDays`) borra; un valor ausente o inválido no borra nada
- BR-AUDITING-HTTP-COMMUNICATION en `auditing/http-communication` — La monitorización solo se desactiva desde el servidor con `HTTP_MONITORING_ENABLED=false`, leída al arrancar: las llamadas se hacen igual y no se registra ninguna; la purga sigue ejecutándose

## Harness rules applicable

- `HR-PORTS-001` — COMPLY. Framework code (`@aurora/modules/mailbox`, `@config/mailbox`) needs a
  capability implemented by a bounded context. The port (token and interface) lives in
  `@aurora/modules/http-monitor/`, the adapter in application code, and a bridges provider binds them.
  Precedent: `ACCOUNT_LOADER` and `CREDENTIAL_VERIFIER`.
- `HR-BRIDGES-004` — COMPLY. The adapter lives under `backend/src/@bridges/auditing/http-communication/`
  and is registered by a bridges provider in the global `BridgesModule`. Bounded-context consumers
  inject the token re-exported by `@bridges/auditing/http-communication/ports/`, never the adapter.
- `HR-BARRELS-002` — COMPLY. The `@bridges/auditing/http-communication` barrel exposes the contract,
  and the adapter is exposed by its `adapters` sub-barrel.
- `HR-BARRELS-001`, `HR-BARRELS-003`, `HR-BARRELS-004`, `HR-BARRELS-005` — COMPLY. New code imports
  through module barrels.
- `HR-ACL-001` — COMPLY. The adapter and the purge use the generated aggregate types, with no double
  cast. Header and body values are typed `unknown` and narrowed.
- `HR-CODEGEN-001` — COMPLY. The module is generated from its YAML. `.origin` files are reconciled one
  at a time, and generated files are edited in place, never shadowed.
- `HR-MODULES-001` — COMPLY. The generated `auditing` API module is extended in place (purge, seeder
  key). No parallel module is created.
- `HR-PERSISTENCE-001` — COMPLY. Records are inserted whole through the generated repository. No
  update payload is computed.
- `HR-FLOWS-001` — COMPLY. No hand-written protocol flow is added. The purge is a scheduled service
  inside the module.
- `HR-MODES-001` — COMPLY. No dev-mode branch is added. The switch is the env variable read once at
  boot.
- `HR-ARTIFACTS-001` — COMPLY. The scaffold copy of the contract and of the mailbox code, and the
  module-definitions sidecar, are produced by the packager and stay under its drift gate.

## Impact

- `blueprint/auditing/`:
  - `http-communication.module.yaml` rewritten;
  - `http-communication-lock.json` regenerated;
  - `CONTEXT.md` rewritten to the present state;
  - `actions.yaml` gains open actions;
  - manual chapter reviewed.
- `blueprint/packages/tools.yaml`:
  - new aggregate `auditing/http-communication`;
  - the bridges provider for `AUDITING_HTTP_MONITOR`;
  - `env: HTTP_MONITORING_ENABLED: 'true'`;
  - new paths.
- `backend/src/@aurora/modules/http-monitor/` (new contract, scaffold) and `backend/src/@aurora/modules/mailbox/**`
  and `backend/src/@config/mailbox/**` (the monitored `fetch` arrives by constructor argument), with
  their packager mirrors under `packages/cli/src/templates/backend/application/src/`.
- `backend/src/@app/auditing/http-communication`, `backend/src/@api/auditing`,
  `backend/src/@bridges/auditing/http-communication`, `backend/src/@bridges/providers/`, and a Drizzle
  migration.
- Consumers:
  - `@app/sap-integration` (3 files) and `@api/sap-integration/sap-integration.module.ts`;
  - `@app/northwind` (3 files);
  - `@app/tools/anthropic`, `@app/tools/openai-compatible`;
  - `@app/business-partner-portal/anthropic` (2 files).
- `frontend/src/app/domains/admin/apps/auditing/http-communication` (generated read-only list and
  detail).
- `packages/cli/src/templates/backend/module-definitions/auditing/http-communication.module.yaml`
  (packager mirror).
- Docs for future AI executions:
  - `blueprint/auditing/CONTEXT.md`;
  - `backend/.claude/skills/catalyst-tools/SKILL.md` (new section);
  - the skill that inventories scaffold ports;
  - skill registry regenerated.
- Security surface, so a `/security-review` gate runs before the final verification:
  - secrets at rest (header and body masking);
  - a new read endpoint over outbound payloads;
  - a server-only switch;
  - a raw batched `DELETE`.
