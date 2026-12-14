# Design

## Context

See `proposal.md` (Why) for motivation and `specs/request-context/spec.md` for the observable
contract. This section records only the measured state that shapes the approach.

- **No context mechanism exists.** `grep` for `AsyncLocalStorage`, `nestjs-cls` and `correlation` over
  `backend/src` and `packages/core-back/src` finds only a CSRF comment
  (`backend/src/@api/authorization-code/controllers/auth.controller.ts:91`).
- **HTTP is Express 5.2.1 under Nest.** `backend/src/main.ts:41-58` registers `json`, `urlencoded` and
  `graphqlUploadExpress` with `app.use`; there is no global middleware or interceptor beyond them.
  Apollo runs on the same Express app; its context factory returns only `{ req }`
  (`backend/src/@aurora/modules/graphql/graphql-config.module.ts:20`). No GraphQL subscriptions.
- **End-to-end tests do not run `main.ts`.** 60 files under `backend/test` build the app with
  `createNestApplication()`; 58 of them import `AppModule`, the other two
  (`acceptance/tools/custom-field-permissions.e2e-spec.ts`,
  `acceptance/storage-account/storage-account-file-manager-rest.e2e-spec.ts`) compose their own modules
  (the first imports `AuthenticationModule`; both now import `RequestContextModule` themselves, since
  they do not go through `CoreModule`). Anything registered only in `main.ts` is invisible to
  them.
- **The actor is set by the guard.** `AuthenticationJwtGuard`
  (`backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.ts`)
  short-circuits `OAUTH_STRATEGY=none` in `canActivate` (`:21-28`, `createAnonymousAccount()`, id
  `anonymous`, `dTenants: []`) and never reaches `handleRequest` (`:47-79`) in that mode. The JWT modes
  return the account from `handleRequest`. `AuthenticatedAccount`
  (`.../domain/ports/account-loader.port.ts:22-62`) carries `id`, `dTenants: string[]` and
  `impersonatedBy: string | null`; only the local adapter fills `impersonatedBy` from the `act` claim
  (`.../strategies/local-provider/local-provider.adapter.ts:74-79`); the hub adapter always sets `null`
  (`.../strategies/aurora-hub/aurora-hub-consumer.adapter.ts:131`). `@CurrentAccount` runs only on
  endpoints that declare it, so it cannot open or fill a context.
- **Background entry points** (measured with `grep` over `backend/src`, specs excluded):
  - 10 `@Processor … extends WorkerHost` classes, no common base (bpp ×7, sap-integration ×2,
    queue-manager ×1). 7 of them also have an `@OnWorkerEvent('failed')` hook.
  - 10 enqueue sites with no shared wrapper: 8 `queue.add` (bpp ×7 including the mailbox-ingestion
    cron, sap-integration `sap-ingest-handler.ts:174`) and 2 `upsertJobScheduler`
    (`sap-integration/application/consumers/sap-pull.scheduler.ts:57`, called from
    `onApplicationBootstrap` and from four `@OnEvent`; `queue-manager/shared/schedulers/queue-manager-load-sweep.scheduler.ts:16`,
    called from `onApplicationBootstrap`).
  - 6 scheduled methods: `o-auth` token retention (`token-retention.service.ts:92`), `tools` assistant
    conversation retention (`:48`), `northwind` stock scheduler (`:75`), `sap-integration` event-mesh
    `@Interval(5000)` (`:50`), bpp purchase-invoice timeout (`:69`), bpp mailbox ingestion (`:65`).
  - 17 `@OnEvent` lines in 8 classes. `@EmitEvent`
    (`packages/core-back/src/domain/decorators/emit-event.decorator.ts:34-49`) calls EventEmitter2's
    synchronous `emit`.
  - One socket.io gateway (`backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts`):
    the handshake (`server.use`, `:160-199`) keeps only `accountId` and `tokenId`; every `voice:phrase`
    goes through the private `run(client, step)` (`:279`) which reasserts the account; `voice:cancel-speech`
    writes nothing.
  - No NATS and no `@nestjs/microservices`.
- **core-back** (`@aurorajs.dev/core-back` 6.0.0, native ESM, barrel `src/index.ts`) has no peer on
  `@nestjs/core`, `express`, `bullmq` or `@nestjs/event-emitter`. The backend scaffold must carry no
  BullMQ dependency (`queue-declaration` spec, "The queue declaration ships in the scaffold without the
  BullMQ runtime"), so `backend/src/@aurora` cannot import `bullmq` either.
- Transactions travel by parameter (`repositoryOptions.transaction`) and stay that way.

Two probes were run against the repo's own `node_modules` to remove guesses (scripts kept out of the
repo):

1. Express 5.2.1: `AsyncLocalStorage.run` wrapping `next` **before** or **after** `express.json()`
   both reach the route handler with the store intact, including after an `await`.
2. Nest 12 + Apollo: a middleware registered through a module's `configure(consumer)` with
   `forRoutes('*')` opens a store that a REST controller and an Apollo resolver both read, the
   resolver after an `await`.

## Goals / Non-Goals

**Goals:**

- One facade, one `AsyncLocalStorage`, one envelope format, owned by `packages/core-back`.
- Every entry point that exists today either opens a context or is explicitly listed as deferred.
- Failures of wiring are loud: a read outside a context throws; a job without an envelope fails.

**Non-Goals:**

- No consumer reads the context in this change (P2 and P3 do). Nothing in audit, `AuditingMeta`,
  `@Auditing` or `AuditingRunner` changes.
- No logger correlation, no outbound HTTP propagation of the correlation id (P3, T-460).
- No transaction in the context.
- No context for seeders, the REPL, `onApplicationBootstrap` hooks or `@OnWorkerEvent('failed')`
  hooks (see D10).

## Decisions

### D1 — Own facade over `node:async_hooks`, no `nestjs-cls`

`RequestContext` in `packages/core-back/src/domain/request-context/` owns a single module-level
`AsyncLocalStorage`. Every other file talks to the facade, never to the storage.

- *Why not `nestjs-cls`:* P2's reader (`DrizzleAuditingAgent`) lives in core-back; `nestjs-cls` would
  add a peer dependency on `@nestjs/core` to the framework package and route every read through DI. A
  static facade is readable from decorators and plain functions too.
- *Exit:* because callers only see the facade, its internals can move to `nestjs-cls` later without
  touching a caller.
- HR-PORTS-001: the facade imports nothing from the backend; the backend imports it from
  `@aurorajs.dev/core-back`.

### D2 — Facade surface

All static, on one class, exported from the core-back domain barrel:

| Member | Contract |
| --- | --- |
| `run(seed, fn)` | Opens a new context from `{ correlationId, actor, impersonatedBy, tenants }` and runs `fn` in it. The store is a copy of the seed; `tenants` is copied and frozen. |
| `actor` | `RequestContextActor \| null` — `{ kind, id }`, `kind` from the const map `REQUEST_CONTEXT_ACTOR_KIND` (`account`, `system`, `anonymous`). |
| `impersonatedBy` | `string \| null`. |
| `tenants` | `readonly string[]`. |
| `correlationId` | `string`. |
| `setIdentity({ actor, impersonatedBy, tenants })` | Writes into the store already open. Reserved for the authentication guard (documented in the README and the JSDoc). |
| `toJobData(data)` / `toScheduledJobData(data, systemActorId)` / `runFromJob(jobData, fn)` | The job envelope (D5). |

Every read and `setIdentity` outside an open context throw `RequestContextNotOpenError` (golden rule 2:
no default actor, no invented correlation id). No `isOpen()` is exported: it would invite exactly the
fallback the throw exists to prevent. An open context with no actor is valid (public endpoint): `actor`
and `impersonatedBy` read `null`, `tenants` reads `[]`.

`setIdentity` overwrites; GraphQL runs the guard once per protected root field of the same request,
always with the same account, so a repeated write is idempotent.

*Alternative rejected:* an immutable store with `run` nested by the guard. The guard cannot wrap the
rest of the request (`canActivate` returns before the handler runs), so the store has to be mutable at
exactly that one point.

### D3 — HTTP entry: a Nest-registered middleware in `backend/src/@aurora`

`backend/src/@aurora/modules/request-context/` holds `requestContextMiddleware` (a plain Express
function) and `RequestContextModule`, whose `configure(consumer)` applies it to every route.
`CoreModule.forRoot` imports `RequestContextModule`, like `GraphQLConfigModule`: mounting an app-wide
entry middleware is a composition concern of the `@aurora` composition root. `AuthenticationModule`
cannot import it, because HR-MODGRAPH-001 restricts its `imports` to `PassportModule`; the guard needs
only the static core-back facade, not a provider of the module. If a composition lacks the middleware,
the guard's `setIdentity` throws visibly (no fallback); a test module that composes its own modules
imports `RequestContextModule` itself.

- *Refinement of the brief (main.ts → module):* registering with `app.use` in `main.ts` would leave the
  60 end-to-end files without a context, so every `@Auth` endpoint under test would throw from
  `setIdentity`. A module registration runs in the test app too. Probe 2 proves it covers REST and
  Apollo.
- *Order:* Nest mounts module middleware during `init`, after the `app.use` parsers of `main.ts`, so
  the context opens after body parsing. Probe 1 shows the order would not matter for `express.json()`;
  opening after the parsers also removes the question for `graphqlUploadExpress`, whose `next` runs from
  a multipart stream event. Cost: a request rejected by a parser (413) gets no correlation id header.
- *Correlation id:* adopt `x-correlation-id` when it is a single string matching
  `^[A-Za-z0-9._:-]{1,128}$`; otherwise (absent, repeated header, too long, any other character)
  generate `crypto.randomUUID()`. The allow-list excludes CR/LF and spaces, so the echoed value can
  never split a header or inject log lines. An invalid value is replaced, not rejected: refusing a
  request over a tracing header would break clients, and the replacement is visible in the echoed
  response header.
- The middleware sets the response header, then calls `RequestContext.run(seed, next)` with
  `actor: null`, `impersonatedBy: null`, `tenants: []`.
- core-back gets no `express` peer: the middleware is the only Express-aware piece and lives in the
  backend.

### D4 — The guard writes the identity

`AuthenticationJwtGuard` calls `RequestContext.setIdentity` in two places:

- `canActivate`, `none` branch: `{ kind: anonymous, id: 'anonymous' }`, `impersonatedBy: null`,
  `tenants: []`.
- `handleRequest`, success path: `{ kind: account, id: account.id }`, `account.impersonatedBy`,
  `account.dTenants`.

A small pure function beside the guard, `authenticatedAccountToRequestIdentity(account)`, builds the
identity from an `AuthenticatedAccount`; the voice gateway reuses it (D8). The 401 path writes nothing.
The account on `request.user` stays the source of truth.

### D5 — Job envelope: mandatory, owned by the facade, no BullMQ import

The envelope lives under the reserved key `__requestContext` of the job data:
`{ correlationId: string | null, actor, impersonatedBy, tenants }`.

- `RequestContext.toJobData(data)` snapshots the current context into the envelope (throws outside a
  context). Producers write `queue.add(name, RequestContext.toJobData(data), opts)`.
- `RequestContext.toScheduledJobData(data, systemActorId)` does NOT read the current context: it writes
  a system actor, `tenants: []` and `correlationId: null`. The two `upsertJobScheduler` sites use it. A
  job scheduler stores one template that every run copies, so a captured correlation id would be shared
  by every run forever, and `sap-pull.scheduler` would freeze the actor of whichever user last saved a
  pull source. `null` is the producer's explicit declaration "one correlation id per run".
- `RequestContext.runFromJob(job.data, fn)` validates the envelope with a type guard (HR-ACL-001: no
  double cast), opens a context from it (a `null` correlation id becomes a fresh UUID) and runs `fn`. A
  missing or malformed envelope throws `RequestContextEnvelopeMissingError` before `fn` runs: no silent
  system actor (golden rule 2). Each of the 10 workers wraps the body of `process(job)` in it.
- *Placement refinement (brief said backend `@aurora`):* the helpers take and return plain data, so
  they need no `bullmq` import and fit in core-back without a new peer. The scaffold cannot import
  `bullmq` from `@aurora` anyway (queue-declaration spec), and keeping the envelope's writer and reader
  next to the facade keeps its format in one file.
- The tenants and actor are a snapshot at enqueue time; a role change between enqueue and run is not
  reflected. That is the meaning of "the context of the producer".

### D6 — Scheduled methods: `@WithSystemContext('<bc>.<job>')`

A method decorator in core-back that replaces the method with one that runs the original inside
`RequestContext.run({ correlationId: randomUUID(), actor: { kind: system, id }, impersonatedBy: null,
tenants: [] }, …)`. Applied by hand to each of the six `@Cron`/`@Interval` methods with ids:
`o-auth.token-retention`, `tools.assistant-conversation-retention`, `northwind.stock-sync`,
`sap-integration.event-mesh-poll`, `business-partner-portal.purchase-invoice-timeout`,
`business-partner-portal.mailbox-ingestion`. The two job schedulers use
`sap-integration.sap-pull` and `queue-manager.load-sweep`.

- No discovery-based wrapping of every `@Cron` (golden rule 1: the framework never infers).
- *Decorator vs explicit `run`:* the decorator states the actor on the method signature, where the
  schedule is declared; an explicit `run` inside the body is one more indentation level in six places.
- *Gotcha handled at the source:* `@nestjs/schedule` reads its metadata from the method function; a
  wrapper applied after `@Cron` would hide it and the cron would silently never run. The wrapper copies
  every own metadata key of the original function onto itself, so decorator order does not matter; a
  core-back test proves both orders.
- `tenants: []` on a system actor means "not acting for a tenant", not "no access"; the README says so
  for P2's readers.

### D7 — Listeners inherit

No helper. `@EmitEvent` and every direct `eventEmitter.emit` call listeners synchronously, inside the
emitter's async context. Measured further: EventEmitter2's `async`/`nextTick` options defer the call
with `setImmediate`/`process.nextTick` (`eventemitter2/lib/eventemitter2.js:746-774`), which
`AsyncLocalStorage` also propagates. So the brief's caveat is refined: switching a listener to
`async: true` keeps the context; what breaks inheritance is moving the work out of the process (onto a
queue), and that path is already covered by the envelope (D5). A backend spec with a real `EventEmitter2`
pins both cases.

### D8 — Voice gateway

Inside the private `run(client, step)`, after a successful reassert, the step runs as
`RequestContext.run({ correlationId: randomUUID(), ...authenticatedAccountToRequestIdentity(account) },
() => step(account))`. One fresh correlation id per turn; the per-socket lock and the reassert are
untouched (`BR-TOOLS-ASSISTANT-USAGE-010`, HR-FLOWS-001: the single frame stays single).
`voice:cancel-speech` writes nothing and gets no context.

### D9 — Known limitation: no impersonator on the voice channel

The handshake stores `accountId` and `tokenId` only, and `assertLive` returns the cached account whose
`impersonatedBy` is `null` by design (cache purity). So `impersonatedBy` is always `null` on this
channel. Fixing it means reading `act.sub` in the handshake like the local adapter does. Not done: no
consumer reads it yet (YAGNI). Flagged for P2.

### D10 — Out of scope, recorded for P2

- Seeders, the REPL, `onApplicationBootstrap` hooks (including `sap-pull.scheduler`'s first reconcile,
  which writes nothing audited) and the 7 `@OnWorkerEvent('failed')` hooks run without a context. In
  P1 nothing reads it, so nothing throws. P2 must open a context in every one of them that writes audited
  data, or its reads will throw. For the failed hooks, P2 also decides what a hook does when the job
  failed precisely because its envelope was missing: a throw from an async worker-event handler would
  surface as an unhandled rejection.
- NATS (does not exist), logger correlation, outbound HTTP propagation (P3/T-460), audit writer and
  `AuditingMeta` (P2/T-459), transaction in the context.

### D11 — Documentation

`packages/core-back/src/domain/request-context/README.md`: what the context holds and does not hold
(no transaction, no business data), the throw-outside-a-context rule, and one recipe each for a new
worker, producer, job scheduler, cron, listener and gateway. The catalyst-authored inventory of
`backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md` gains two rows pointing at it (delta spec
`catalyst-nestjs-primitives`), and its "no custom middleware exists" sentence goes. Editing the skill
requires running `catalyst-update-skill-registry`.

### D12 — Test strategy and runners

TDD, failing test first per piece.

- **core-back** — `pnpm --filter @aurorajs.dev/core-back test`, specs beside the facade: run/read,
  throw outside a context, isolation of concurrent `run`s across `await`, `setIdentity`, the three
  envelope functions (snapshot, scheduled `null` correlation, missing/malformed envelope throws before
  `fn`), `@WithSystemContext` (fresh id per call, metadata preserved in both decorator orders).
- **backend unit** — `pnpm --filter aurora-back test -- <file>` (scoped): middleware (valid, absent,
  repeated, too long, CR/LF header), guard in both modes (opens a context in the spec; asserts the
  identity), listener inheritance with a real `EventEmitter2` (sync and `async: true`), gateway (two
  turns, two correlation ids, reasserted actor), and per migrated site: each producer's job data carries
  the envelope, each worker rejects a job without envelope without calling its service, each cron reads
  its declared system actor when called with no context open.
- **backend e2e** — `backend/test/acceptance/request-context/`, supertest: REST and GraphQL responses
  echo a valid header and replace an invalid one; a test-only REST controller declared in the suite
  returns the context read inside an `@Auth` endpoint to prove the guard's write reaches the handler.
- Specs that never touch the context keep running with no context open.

## Risks / Trade-offs

- [Jobs enqueued before the deploy have no envelope and fail] → Drain the queues (no `waiting` or
  `delayed` jobs) before deploying; the job schedulers re-upsert their templates at boot, so repeatable
  jobs pick up the envelope by themselves. Stated in the release notes.
- [A producer reachable from a path with no context now throws] → Every producer call site is traced to
  its entry point during implementation (task 5.1); today all of them are reached from a request, a
  worker, a listener or a cron.
- [The scaffold mirror references a core-back symbol not yet published] → Bump core-back to 6.1.0 and
  raise the packager floor in `scripts/packager/backend/application.mjs` in the same change; publishing
  the release precedes any project upgrade.
- [A client chooses its own correlation id and can collide with another's] → Accepted: the id is a
  trace key, never an authorization input. The security review checks it stays that way.
- [`tenants: []` on a system actor read as "no access"] → README states the meaning; P2 decides how a
  system write is scoped.
- [The 413 path has no correlation id] → Accepted (D3).

## Migration Plan

1. Release core-back 6.1.0 with the facade.
2. Before deploying the backend, pause producers or wait for every queue to have no `waiting`/`delayed`
   job.
3. Deploy. Rollback: redeploy the previous backend; jobs enqueued by the new code carry an extra key the
   old workers ignore.
