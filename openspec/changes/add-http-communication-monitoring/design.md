# Design

## Context

See `proposal.md` for the motivation and `specs/auditing-http-communication/spec.md` for the
behavior. This is the current state that shapes the approach, measured in this worktree:

- **Outbound clients.** Six files inject `HttpService` (axios 1.17):
  - SAP: `sap-client.ts`, `sap-public-cloud.adapter.ts`, `sap-event-mesh.consumer.ts`;
  - northwind: `northwind-push.service.ts`, `northwind-sap-auth.service.ts`, `northwind-datasphere.service.ts`.

  Two scaffold files call the global `fetch`: `google-token-cache.ts` and
  `microsoft-graph-request.ts`. Four services build Anthropic or OpenAI SDK clients:
  `@anthropic-ai/sdk` 0.111 and `openai` 6.46 both accept `fetch` in the client constructor.
  `SapClient` attaches its own `httpsAgent` per request when `SAP_CONNECTION_INSECURE_TLS=true`.
  Both token adapters (SAP public cloud, northwind SAP auth) send the client credentials through the
  axios `auth` option. The node adapter applies it, so it never appears in `config.headers`.
- **Mailbox code is scaffold, not `tools`.** `@aurora/modules/mailbox/**` and `@config/mailbox/**`
  ship in every project. `scaffold-build-check.yml` builds the backend created by `catalyst new`
  with no package installed. Code there cannot import `@bridges/auditing/**`, which exists only with
  the `tools` package. The dependency direction is `@bridges` → `@aurora`, never the reverse.
  `MailboxReaderModule` and `MailboxCatalogProvidersModule` are imported only by `@api/tools` and
  `@api/business-partner-portal`. Two token caches are built with `new` inside their services:
  `GoogleTokenCache` (`google-mailbox-reader.service.ts:23`) and `Microsoft365TokenCache`
  (`microsoft-365-mailbox-reader.service.ts:57`). The Microsoft outbound descriptor keeps a
  module-level token cache (`microsoft-365-outbound-descriptor.ts:12`).
- **Request context.** `RequestContext` (P1) throws `RequestContextNotOpenError` outside a context
  and deliberately has no `isOpen()` (`request-context.ts:103`).
- **The P2 pattern exists.** Data-change auditing already has:
  - the writer adapter in `@bridges/auditing/data-change/adapters/`, bound by
    `@bridges/providers/auditing-data-change-writer.bridge.ts`, with its `AUDITING_ENABLED` factory;
  - the retention service `auditing-data-change-retention.service.ts` (daily `@Cron`,
    `@WithSystemContext`, `pg_try_advisory_xact_lock`, batches of 5000);
  - the key `auditing.retentionDays`, seeded in `@app/auditing/auditing.seed.ts`.

  The `auditing` bounded context ships inside the `tools` package (`blueprint/packages/tools.yaml`).
- **Pool pressure is a measured incident** in this repo: `Pool(10)` starvation. One insert per
  outbound call would compete with the work making the call, for example a SAP sync.
- **The application never calls `enableShutdownHooks()`**
  (`bull-board-queue-inspector.adapter.ts:209`). Shutdown hooks run on `app.close()` (tests, REPL),
  not on SIGTERM.

## Goals / Non-Goals

**Goals:**

- One central capture implementation, with one configured client per declared integration.
- The real call behaves exactly as before: same result, same errors, no added wait. This holds
  whatever happens to the capture.
- No secret reaches the table: fixed header masking, declared body masking, and no unmaskable
  oversized body.

**Non-Goals:**

- Capturing calls that do not go through a monitored client. Raw axios, other `fetch` callers and
  the four excluded consumers listed in the proposal are the developer's responsibility (golden
  rule 1).
- Incoming requests. The `catalyst-nestjs-primitives` rule against an inbound audit interceptor
  still holds.
- Reprocessing, retries, a systems catalog and observability export (P4–P8).
- Making SIGTERM flush the buffer. Enabling shutdown hooks changes the whole application's shutdown,
  and there is no measured need.

## Decisions

### D1 — Explicit monitored client per integration (owner decision)

Each consumer asks the monitor for its own client, built from a declaration:

```ts
interface HttpMonitorDeclaration {
  system: string;                      // kebab-case, ≤ 63 chars, validated at creation
  level: 'METADATA' | 'PAYLOAD';
  maskedBodyFields?: readonly string[]; // key names, exact match
}
```

`createHttpService(declaration)` returns `new HttpService(axios.create())` with this module's
interceptors. `createFetch(declaration)` returns a function with the `fetch` signature that wraps
`globalThis.fetch`. An invalid declaration (empty or non-kebab system name, unknown level) throws when
the client is created. That happens in a constructor, at boot, where the mistake is born (golden
rule 2). The client is created once per consumer instance, never per call.

- *Rejected: a global axios interceptor or undici `diagnostics_channel`.* Either one captures
  everything and then needs a URL table to decide what is what. A URL does not identify a system
  reliably (the SAP host varies per customer and environment; CIMD fetches arbitrary URLs), and
  undici diagnostics body exposure was not measured. The declaration lives where the system is known.
- *Rejected: migrating `fetch` consumers to `HttpService`.* The AI SDKs own their transport and only
  accept a `fetch`. The mailbox code is deliberately dependency-free.

### D2 — Where the contract lives: the scaffold, bound by the `tools` package

This decision supersedes the earlier "port in `@bridges/auditing/http-communication/ports/`"
location, with the owner's explicit approval (Architectural Artifact Gate). The mailbox consumers are
scaffold code. That code compiles in a project without `tools` (the `catalyst new` build step of
`scaffold-build-check.yml`), so it cannot import `@bridges/auditing`.

- **Contract.** `backend/src/@aurora/modules/http-monitor/` holds:
  - `http-monitor.port.ts`: `HttpMonitor` with `createHttpService`, `createFetch` and
    `withBusinessKey<T>(key: string, fn: () => T): T`, plus `HttpMonitorDeclaration`;
  - `http-monitor.token.ts`: `AUDITING_HTTP_MONITOR = Symbol('AUDITING_HTTP_MONITOR')`;
  - a barrel, exported from `@aurora/modules/index.js`.

  It is mirrored by the packager into `packages/cli/src/templates/backend/application/src/@aurora/modules/http-monitor/`.
  Precedent: `ACCOUNT_LOADER` and `CREDENTIAL_VERIFIER` (`@aurora/modules/authentication/domain/ports/`),
  declared in the scaffold and bound by the identity package's bridges providers (HR-PORTS-001).
- **Re-export.** `@bridges/auditing/http-communication/ports/index.ts` re-exports the token and the
  types, the same way `@bridges/tools/file-storage` re-exports `@aurora/modules/file-storage` types.
  Bounded-context consumers (SAP, northwind, tools, business-partner-portal) import from
  `@bridges/auditing/http-communication/index.js`. Scaffold code imports from `@aurora/modules`
  (HR-BRIDGES-004, HR-BARRELS-002).
- **Implementation.** `@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.ts`
  composes the capture (D3–D7) and the recorder (D8).
- **Binding.** `@bridges/providers/auditing-http-monitor.bridge.ts` declares
  `provide: AUDITING_HTTP_MONITOR` with the factory of D10. It is listed in
  `blueprint/packages/tools.yaml` as
  `{ name: auditing-http-monitor, token: { name: AUDITING_HTTP_MONITOR, from: '@aurora/modules/index.js' } }`,
  so the generated `BridgesModule` registers it globally.
- **A project without `tools`** compiles: the token is in the scaffold. It never resolves the token,
  because nothing imports `@config/mailbox` there. A project that imports a monitored consumer
  without the provider fails DI at boot, naming `AUDITING_HTTP_MONITOR`. That failure is visible,
  and no pass-through default hides it.

### D3 — Capture with axios: interceptors on a dedicated instance

- **The request interceptor runs in the caller's async chain**, so `AsyncLocalStorage` is intact. It
  stores a capture seed on the config under a module-private symbol: start instant
  (`performance.now()` plus wall clock), identity snapshot (D6) and business key (D7). When there is
  no context, the seed holds no capture and the call goes on.
- **The response and error interceptors read `response.config`.** After `dispatchRequest`, its
  `data` is the serialized request body produced by `transformRequest`. The response side reads
  `response.headers` and `response.data`. `response.data` is already transformed: a string or
  buffer is taken as text, an object is re-serialized with `JSON.stringify`. The recorded size is
  that of the captured text, not of the wire. This is documented.
- **The interceptors return the response, or re-throw the same error, untouched.** They take the end
  instant synchronously and defer the capture (serialize, mask, truncate, record) to `setImmediate`,
  inside `try/catch`, so the caller never waits for it (D8). Consequence: the capture reads
  `response.data` after the caller's continuation ran, so a consumer that mutates `response.data` in
  place records the mutated value. No declared consumer does (measured); a new one must not.
- **Per-request options keep working** (`httpsAgent`, `auth`, `timeout`): the instance has no
  defaults of its own. Credentials passed through `auth` are never visible to the interceptors, so
  they are never stored.
- **An `AxiosError` with a response** records the status and `error = "<code>: <message>"`. Without a
  response, the status is null.

### D4 — Capture with `fetch`: a wrapper with a cloned response

`createFetch` returns `async (input, init) => { ... }`:

- It takes the seed (D3), then calls `globalThis.fetch(input, init)`. If the call rejects, it records
  a null status with the error name and message, then re-throws the same error.
- On success it returns the original `Response` immediately. At `PAYLOAD` level it starts a detached
  read of `response.clone()`, which feeds the body pipeline (D5). Duration ends when that read
  completes, so a server-sent-events stream counts until its end. At `METADATA` level the capture
  does not clone. The duration then ends when the headers arrive, which is the moment `fetch`
  resolves, and this is documented.
- The request body is taken from `init.body` only when it is a `string`, `URLSearchParams`,
  `ArrayBuffer` or typed array. `FormData`, `Blob`, streams and a `Request` input are not read
  (reading would consume them); their body is stored as null.
- The detached read checks the content type first. A binary body (D5) is counted chunk by chunk and
  its chunks are discarded. A text body is accumulated up to the 8 MiB ceiling. Past it the capture
  branch is cancelled, so memory stays bounded however long the caller takes to read the body. The
  recorded size is then the announced `Content-Length` when there is one, else the bytes read so
  far (a lower bound).
- If the caller cancels its branch (Microsoft's `discardBody`), the source is still read by the
  capture branch until the end. Accepted, see Risks.

### D5 — Body pipeline: classify, mask, then truncate

These are pure functions in `@app/auditing/http-communication/shared/functions/`, unit-tested
without I/O:

1. **Classify by content type.**
   - JSON: `application/json`, `*+json`, or no content type with a body that parses as JSON. A body
     the capture re-serializes from an already-parsed object (axios `response.data` or
     `config.data`) is JSON whatever its header says.
   - Form: `application/x-www-form-urlencoded`.
   - Other text: `text/*`, `*xml*`, `text/event-stream`, `application/javascript`.
   - Binary: everything else. Only its byte size is stored.
2. **Ceiling.** A text body above 8 MiB is not stored: the body is null, the size is recorded and the
   truncated flag is true. This keeps memory bounded, and a body is never stored unmasked because it
   was too big to parse.
3. **Mask.**
   - JSON: parse, replace the value of every key in `maskedBodyFields` at any depth (objects and
     arrays) with `"[masked]"`, then re-stringify compactly.
   - Form: `URLSearchParams`, set each listed key to `[masked]`, then `toString()`. A text that starts
     with `{`, `[` or `<` (after a BOM and leading whitespace) is not a form, whatever its label
     (axios labels a string body without a Content-Type as a form): it is treated as not maskable
     and goes through the JSON path first, then the fail-closed rule below. A form whose decoded,
     unmasked key or value still contains a declared name is omitted, and that verdict is final: the
     raw encoded text is never re-checked to override it.
   - JSON: an unmasked string value (not a key) that contains a declared name makes the whole body
     omitted (a note, or JSON stringified inside a value).
   - JSON: a leading U+FEFF is stripped before parsing.
   - **Fail closed.** When the declaration has `maskedBodyFields` and the body cannot be masked by
     key (other text, or JSON that does not parse) and its text contains any declared field name, the
     body is not stored: the body is null, the size is kept and the truncated flag is true, the same
     pair as the ceiling. The screen reads it as "not stored". No new column or enum value is
     needed. A body that names no declared field, and every body of a declaration without
     `maskedBodyFields`, is stored as received. Text that cannot be percent-decoded counts as
     naming a declared field, and so does JSON too deeply nested to walk: both are omitted.
   - **Residual risk (documented, not mitigated).** The name check is literal on the decoded text.
     A deliberately obfuscated name inside an unstructured body, names embedded in other keys, or
     names inside encoded string values, are not detected: the masking rules are frozen for this
     change.

   Key matching is exact and case-sensitive, because JSON keys are exact.
4. **Truncate.** Take the UTF-8 bytes. Above 65,536 bytes, cut at 65,536 and step back over
   continuation bytes (`0b10xxxxxx`) to a character boundary.
5. **Size.** The size is the byte length of the captured body before masking.

Headers (`PAYLOAD` only) go into a `jsonb` object:

- names lower-cased, array values joined with `, `;
- `authorization`, `proxy-authorization`, `cookie`, `set-cookie` and `x-api-key` always replaced by
  `[masked]`;
- no size limit.

The URL is cut to the column length (2046) so that one long OData URL cannot fail a whole batch
insert. The same applies to the error message, which goes into a `text` column.

### D6 — Identity and the no-context case

The identity snapshot is taken at the start of the call:

- `actor` (kind and id), `impersonatedBy`, `tenants` (copied into a new array) and `correlationId`;
- read in a `try/catch` that catches only `RequestContextNotOpenError`;
- any other error propagates as a capture failure (logged by D8's guard, never thrown to the
  caller).

When no context is open, the call proceeds, no record is built, and the capture logs
`warn: HTTP call of system '<system>' not recorded: no request context open`.

This follows the philosophy of P2's D10: no invented identity and no anonymous fallback. It is
subordinate to AC #5, so the call never fails because of it. The fix is born at the caller, which
opens a context (`@WithSystemContext` on a cron, `RequestContext.runFromJob` in a worker). Task 6.4
measures the consumers' call paths.

### D7 — Business key: an ambient scope owned by the monitor

`withBusinessKey(key, fn)` runs `fn` inside an `AsyncLocalStorage<string>` owned by the adapter, not
by core-back's `RequestContext`. A nested scope wins. Every monitored call inside the scope reads the
key at its start. The key crosses SDK internals with no extra plumbing.

- An empty key, or one longer than 255 characters, throws synchronously at the call site. That is a
  programming error, visible where it is born. It is not a capture failure.
- *Cost, documented in `CONTEXT.md`:* the key is implicit context. A reader of the call site does not
  see it travel, and a call that escapes the async chain (a `setTimeout` scheduled earlier, a queue)
  loses it.
- *Rejected: a key parameter per call.* It cannot reach inside an SDK.
- *Rejected: a key on `RequestContext`.* It would change P1's contract for a concern only P3 has.
- The disabled monitor (D10) still runs `fn`, without storing anything.

### D8 — Write path: bounded buffer, batched insert, never awaited

`AuditingHttpCommunicationRecorder` lives in `@app/auditing/http-communication/shared/services/`, as
a singleton. It holds the records and inserts them through the generated
`AuditingDrizzleHttpCommunicationRepository.insert`. The repository's write methods stay in `@app`;
only the API and UI layers are excluded.

- **`record(r)`** is synchronous and never throws. It pushes onto the buffer, or drops the record
  when the buffer holds `MAX_BUFFERED_RECORDS = 5000` records or `MAX_BUFFERED_BYTES = 32 MiB` of
  bodies, then increments `dropped`.
- **Flush** runs every `FLUSH_INTERVAL_MS = 2000` (an `unref`'d timer), or as soon as 100 records are
  buffered.
  - At most one flush is in flight. Each flush takes the whole buffer and inserts it in chunks of 100
    rows, one statement per chunk, sequentially, on the base connection. That means one pool
    connection at a time, never a transaction held open.
  - A failed chunk logs `error` with the count and drops that chunk. There is no retry: retrying
    grows memory for a log, with no measured need. The log carries only the count and the driver's
    safe fields (`code`, `constraint`, `column`, `table`): a Drizzle query error embeds the statement
    and its parameters, which are record bodies and headers.
  - Postgres `text` and `jsonb` reject U+0000, so one such record would fail its whole chunk. Every
    stored string of a record (URL, error, business key, actor, correlation id, bodies, header names
    and values) has U+0000 replaced by U+FFFD when the record is built, and no row-by-row retry exists.
  - When `dropped > 0`, the flush logs one `warn` with the count and resets it, so a full buffer
    produces one line per interval, not one per call.
- **Shutdown.** `beforeApplicationShutdown` stops the timer and awaits one final flush. That runs on
  `app.close()` (e2e and REPL). On SIGTERM without shutdown hooks, the buffered records (at most one
  interval's worth) are lost. See Risks.
- **Guard.** Every interceptor and wrapper path calls the capture inside a guard that catches and
  logs. A throw in masking, serialization or identity never reaches the caller (AC #5).
- **The constants are initial values.** They are named exports so a measured incident changes one
  line.
- **The flush runs outside any request context.** The http-communication repository declares no
  `auditing` block (no self-auditing), so its insert never reads the context.
- *Rejected: one insert per call.* It competes with the caller's work for the pool (measured
  incident).
- *Rejected: a BullMQ queue.* That is Redis round trips and a worker for a best-effort log, and the
  PRD left it open only as an alternative.

### D9 — The record: rewrite `http-communication`

The module keeps its name (`http-communication`, aggregate `AuditingHttpCommunication`, table
`auditing_http_communication`). It is blueprint-only, with no table, code or data. The YAML and its
CLI template copy (`packages/cli/src/templates/backend/module-definitions/auditing/`, via the
packager) are rewritten.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | id | primary key |
| `rowId` | bigint, autoincrement, unique index | write order; the front-end framework orders every list by `rowId` desc and fails on a module without it |
| `system` | varchar(63) | heads the composite index `(system, startedAt)`, named `auditing_http_communication_system_started` |
| `captureLevel` | enum | `METADATA`, `PAYLOAD` |
| `method` | varchar(16) | |
| `url` | varchar(2046) | cut at capture (D5) |
| `status` | smallint, unsigned, nullable | |
| `durationMs` | integer | |
| `error` | text, nullable | |
| `actorKind`, `actorId`, `impersonatedBy`, `tenantIds`, `correlationId` | as in `data-change` | `tenantIds` NOT NULL, default `[]` |
| `businessKey` | varchar(255), nullable | `index: index` |
| `requestHeaders`, `responseHeaders` | jsonb, nullable | list-hidden |
| `requestBody`, `responseBody` | text, nullable | list-hidden |
| `requestBodySize`, `responseBodySize` | integer, nullable | |
| `requestBodyTruncated`, `responseBodyTruncated` | boolean, NOT NULL, default `false` | |
| `startedAt` | dateTime, NOT NULL, `index: index` | instant the call started, set by the monitor; visible and sortable in the list, whose default order is `rowId` desc |
| `createdAt` | dateTime, NOT NULL, `index: index` | write time, stamped by the repository at insert (the flush time); the retention purge deletes by it and its index serves that range scan |

`createdAt` cannot carry the call start: the repository overwrites it at insert, and the framework
behaviour is not changed. Two columns keep each instant honest.

- **Immutability mirrors the real `data-change` YAML.** No property is `readOnly: true` (the
  generator would emit empty GraphQL inputs, P2 D5). `excludedOperations` lists `create`,
  `createBatch`, `delete`, `deleteById`, `getRaw`, `max`, `min`, `sum`, `update`,
  `updateAndIncrement`, `updateById` and `upsert`.
- **Module settings:** no `auditing` block, `hasTenant: false`, `hasOAuth: true`, a lucide icon.
- **`updatedAt` and `deletedAt` are omitted on purpose**, as stated in the module description.
  `rowId` is declared exactly as in `data-change`: the list framework sends `order: rowId desc` by
  default (`buildSortOrder`), measured in the browser to fail with "unknown column" on a module
  without it.
- **Index names fit the 63-character limit.** `auditing_http_communication_business_key` is 40
  characters, and the composite index has its explicit `indexName`.
- **`CONTEXT.md` is corrected:** immutability is enforced by `excludedOperations`, not by read-only
  properties.

### D10 — Global switch `HTTP_MONITORING_ENABLED`, applied at the binding

`parseHttpMonitoringEnabled(value)` lives in `@bridges/auditing/http-communication/adapters/`, beside
the adapter, and mirrors `parseAuditingEnabled`:

- absent or `'true'` → enabled;
- `'false'` → disabled;
- anything else throws at boot, naming the variable and the value.

The bridges provider factory reads `process.env.HTTP_MONITORING_ENABLED` once:

- **Enabled** binds `AuditingHttpMonitorAdapter`.
- **Disabled** binds `AuditingHttpMonitorDisabledAdapter`. `createHttpService` returns a plain
  `new HttpService(axios.create())`, `createFetch` returns `globalThis.fetch`, `withBusinessKey`
  runs `fn`, and the declaration is still validated. The factory logs one `warn` line.

The variable is declared as `HTTP_MONITORING_ENABLED: 'true'` in the `env` block of
`blueprint/packages/tools.yaml`. `AUDITING_ENABLED` is untouched. The purge does not depend on the
switch.

- *Why a separate variable:* turning off a diagnostics log must not turn off the who-changed-what
  log, and the reverse.
- *Why not key-value:* it would cost a lookup per call, and an application permission must not be
  able to silence the log (same reasoning as P2 D15).

### D11 — Retention: separate key, shared purge loop

- **Key.** `auditing.httpCommunication.retentionDays` (`NUMBER`, value `'30'`, fixed UUIDv5 under the
  same namespace as `auditing.retentionDays`) is declared in `@app/auditing/auditing.seed.ts`. It is
  seeded by `@api/auditing/auditing.seeder.ts` through `TOOLS_KEY_VALUE_SEEDER`, with
  `conflictUpdateFields` omitting `value`.
- **Shared loop.** The batched purge loop of `auditing-data-change-retention.service.ts` (lock, delete
  in batches of 5000, stop on a short batch) is extracted into
  `@app/auditing/shared/functions/auditing-purge-expired.function.ts`, parameterized by table and
  lock id. Two callers now exist, so this extracts existing code; it builds nothing speculative.
  Both retention services call it. The data-change specs must stay green unchanged.
- **Service.** `auditing-http-communication-retention.service.ts` runs on its own schedule:
  - `@Cron('30 4 * * *', UTC)`;
  - `@WithSystemContext('auditing.http-communication-retention')`;
  - its own advisory lock id;
  - the key is read through `TOOLS_KEY_VALUE_CONFIG` before any transaction;
  - a value that is not an integer ≥ 1 deletes nothing and logs a warning naming the key.
- *Why a separate key:* volume and purpose differ. The communication log is diagnostics (30 days);
  data change is accountability (365 days).

### D12 — Consumers and their declarations

Each bounded context keeps its declaration as a constant beside the consumer and injects
`AUDITING_HTTP_MONITOR`:

| System | Level | `maskedBodyFields` | Consumers |
| --- | --- | --- | --- |
| `sap` | PAYLOAD | `access_token` | `SapClient`, `SapPublicCloudAdapter`, `SapEventMeshConsumer` |
| `northwind` | PAYLOAD | `access_token` | `NorthwindPushService`, `NorthwindSapAuthService`, `NorthwindDatasphereService` |
| `google` | METADATA | — | `GoogleTokenCache` (through `GoogleMailboxReaderService`) |
| `microsoft-graph` | PAYLOAD | `client_secret`, `access_token`, `refresh_token` | `Microsoft365MailboxReaderService`, `Microsoft365TokenCache`, `Microsoft365GraphTransport` |
| `anthropic` | METADATA | — | `ToolsAnthropicAssistantModelService`, the two `BusinessPartnerPortalAnthropic*` services |
| `openai-compatible` | METADATA | — | `ToolsOpenaiCompatibleAssistantModelService` |

The AI integrations are `METADATA` (owner decision): their payload duplicates what their own modules
store, and for the help-center assistant `PAYLOAD` would bypass `BR-TOOLS-ASSISTANT-CONVERSATION-001`
(own read permission and retention).

- **HTTP consumers.** They replace the injected `HttpService` with
  `monitor.createHttpService(<DECLARATION>)` in their constructor. `SapClient` keeps passing its
  `httpsAgent` per request. The `HttpModule` import of `sap-integration` is removed when no provider
  needs it any more.
- **SDK consumers.** They pass `fetch: monitor.createFetch(<DECLARATION>)` to `new Anthropic(...)` and
  `new OpenAI(...)`.
- **Mail (scaffold).**
  - `@config/mailbox/mailbox-reader.module.ts` turns the Google and Microsoft reader providers into
    factories that inject `AUDITING_HTTP_MONITOR` and pass `monitor.createFetch(...)` to the service
    constructor. Each service passes it on to its token cache.
  - `sendMicrosoftRequest` receives the `fetch` to use as an explicit argument; the global call
    disappears.
  - `MailboxCatalogProvidersService` injects the token and builds the Microsoft outbound descriptor
    in its constructor, through `createMicrosoft365OutboundDescriptor(fetch)`. That replaces the
    module-level singleton. The descriptor table becomes an instance field built once.
  - The two declarations live in `@config/mailbox`, the composition point, because the scaffold
    adapters stay free of declarations.
  - The changes are mirrored by the packager into the application template.

### D13 — Read API, permission and screens

The module is generated with `catalyst generate back module --name=auditing/http-communication --tests`
and `catalyst generate front module --name=auditing/http-communication`:

- The permission `auditing.httpCommunication.get` is seeded and granted to administrators only, with
  no tenant scoping (as in P2 D8).
- The list shows system, method, status, duration, business key, actor and `startedAt`, ordered by
  `rowId` desc by default (write order); `startedAt` is sortable. Business key
  and system use the generated column filters. The business key is the ONLY `searchable` column
  (the generic search is a `contains` match, ORed over every searchable column, so any other
  searchable column would return records that merely mention the term in a URL or an error). The
  generated columns file marks the other text columns `searchable`; the YAML has no per-column flag
  for it, so the columns file removes them inside an `#region AI customizations` block and a spec
  fails if another column becomes searchable.
- The detail is the generated read-only detail, which shows the headers, bodies, sizes and flags as
  stored.
- The generated detail shows the headers (`jsonb`) readably, with `[masked]` values. It cannot tell
  an omitted body from a body that was never captured: both render empty. The measured gap is closed
  by one hand-written component, `http-communication-body`, inside the detail's
  `#region AI customizations`: the bodies are `widget.isDetailHidden` in the YAML and the component
  shows a stored body with `whitespace-pre-wrap`, and otherwise one of three messages: "not stored"
  (null and truncated, or a payload body with a size), "not captured" (METADATA level) and "no
  body".
- The lock-free bounded-context files (`auditing.seed.ts`, `auditing.navigation.ts`,
  `auditing-icons.providers.ts`) keep only the entries of this module.

### D14 — Documentation for future AI executions

- **`blueprint/auditing/CONTEXT.md`**, rewritten to the present state:
  - the http-communication module and how to monitor a new integration (declare, inject, create the
    client once);
  - the levels and masking rules, including the limits: text bodies that are not JSON or form are
    omitted when they name a declared field, and bodies that are binary or over 8 MiB are not stored;
  - the business-key scope and its implicit-context cost;
  - the no-context warning, the buffer and its loss on SIGTERM;
  - `HTTP_MONITORING_ENABLED` and the retention key.
- **`backend/.claude/skills/catalyst-tools/SKILL.md`**, new section "http-monitor": when to use it,
  the contract location (scaffold) versus the implementation (auditing, `tools` package), what does
  NOT belong (inbound requests, internal loopbacks), and gotchas. The skill description gets the
  trigger tokens `AUDITING_HTTP_MONITOR`, `createHttpService`, `createFetch` and `withBusinessKey`.
- **`backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`** gets one line stating
  that a scaffold-declared token bound by a package bridges provider is the pattern when scaffold
  code consumes a package capability, with `AUDITING_HTTP_MONITOR` and `ACCOUNT_LOADER` as
  references. No backend skill inventories `@aurora/modules` ports today; `ACCOUNT_LOADER` is cited
  in none.
- The skill registry is regenerated (`catalyst-update-skill-registry`).

### D15 — Test strategy and runners

TDD for every hand-written unit; generated files (`@aurora-catalyst-generated`) are not TDD'd.

- **Pure functions** (classify, mask JSON and form, truncate on a UTF-8 boundary, header masking,
  declaration validation, `parseHttpMonitoringEnabled`): table-driven unit tests under
  `@app/auditing/http-communication/shared/`.
- **Recorder:** fake repository and fake timers. Batches of 100, a single in-flight flush, drop at
  the bounds with one warn per interval, a failed insert logged and not thrown, and a final flush on
  shutdown.
- **Axios capture:** a real `axios.create()` with a custom `adapter` fake. The result and error reach
  the caller unchanged, the serialized request body is captured, the `auth` credential is absent,
  the identity and business key come from the scope, and nothing is recorded outside a context.
- **Fetch capture:** a fake `globalThis.fetch`. The caller gets the original response before the
  clone is read, a rejection is re-thrown unchanged, a binary body stores only its size, and an SSE
  body is captured until the end.
- **Provider factory:** enabled and disabled bindings, one boot warn, invalid value throws.
- **Purge:** the data-change purge specs stay green after the extraction, and new specs cover the
  communication service.
- **Consumers:** existing specs are updated to a fake monitor. Each consumer gets one spec asserting
  its declaration (system, level, masked fields). `SapClient` keeps its insecure-TLS spec.
- **e2e** under `backend/test/acceptance/auditing/`:
  - no write route or mutation exists;
  - a read without the permission gets 403;
  - a monitored call to a local `node:http` server writes a record after a flush;
  - the purge;
  - `HTTP_MONITORING_ENABLED=false`.
- **Runners:**
  - `pnpm --filter aurora-back test src/@app/auditing/` (task runner);
  - `pnpm --filter aurora-back test src/@bridges/auditing/`;
  - scoped runs for `src/@config/mailbox/`, `src/@aurora/modules/mailbox/` and each consumer folder;
  - the e2e config with `--maxWorkers=4`;
  - frontend `ng test --include` if a component is added.

## Risks / Trade-offs

- [The buffer is lost on SIGTERM, because shutdown hooks are not enabled] → at most one flush
  interval of records; documented in `CONTEXT.md`. Enabling hooks app-wide waits for a measured
  incident.
- [`PAYLOAD` stores email content (Graph) and AI prompts, which are personal data] → the owner chose
  the levels; reads require an administrator-only permission; retention is 30 days.
- [Secrets in text that is not JSON or form, or in a URL query string] → none of the declared
  integrations sends one; the limit is documented, and a new integration declaring `PAYLOAD` must
  check it.
- [Axios response size is re-serialized, not wire bytes] → documented. The size is still the right
  order of magnitude, and the flag is exact for what is stored.
- [The cloned `fetch` body keeps the source read after the caller cancels its branch] → the
  connection is held until the body ends. The affected calls (Graph `discardBody` on error paths)
  have small bodies.
- [The no-context warning can repeat on a hot path] → that is the visible symptom of a missing
  context. It is fixed at the caller, not silenced.
- [Constants (buffer, interval, batch) are guesses] → they are named exports, revisited on a
  measured incident.

## Migration Plan

1. Scaffold contract (`@aurora/modules/http-monitor`) and the pure capture functions (TDD).
2. Blueprint rewrite, then generation of the auditing module (back and front), the migration
   (`pnpm db:generate --name add-auditing-http-communication`) and `.origin` reconciliation.
3. Recorder, adapters, bridges provider, switch, `tools.yaml` entries.
4. Retention key, purge extraction and the communication purge.
5. Consumers: SAP, northwind, AI, then the mail scaffold code.
6. Packager mirror, scaffold build check, docs, skills and registry.

Rollback: revert the merge. The new table can stay empty or be dropped by a follow-up migration. No
existing data is transformed.
