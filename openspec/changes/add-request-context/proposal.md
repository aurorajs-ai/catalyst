# Proposal

## Why

The data-audit writer (P2, T-459) and the outbound-call monitor (P3, T-460) of PRD doc-17 need to know
who acts (`actor`, `impersonatedBy`), on which tenants, and under which correlation id — from any layer
and without threading those values through every signature. Today nothing carries them: there is no
`AsyncLocalStorage` or correlation id in `backend/src` or `packages/core-back/src`, and background work
(BullMQ workers, crons, listeners) runs with no context at all, which
`add-biller-billing-run-pipeline/design.md` D9 already records as the reason background writes carry no
auditing meta. P1 builds that context so P2 and P3 have something to read.

## What Changes

- New framework facade `RequestContext` in `packages/core-back` that owns one `AsyncLocalStorage`. It
  opens a context (`run`), exposes typed reads (`actor`, `impersonatedBy`, `tenants`, `correlationId`)
  and one setter reserved for the authentication guard. Reading outside an open context throws.
- The actor distinguishes three kinds: `account`, `system` and `anonymous` (`OAUTH_STRATEGY=none`). An
  open context with no actor (public endpoint without `@Auth`) is valid and reads `null`.
- Every inbound REST and GraphQL request opens a context with a correlation id taken from a valid
  `x-correlation-id` header or generated, and echoes it in the response header.
- `AuthenticationJwtGuard` writes the actor, `impersonatedBy` and the tenant list into the open context.
  The account stays the source of truth.
- BullMQ: producers write a reserved context envelope into the job data through one helper; each worker
  opens its context from that envelope; a job without the envelope fails. Repeatable job schedulers
  declare a system actor and get a fresh correlation id per run.
- The six `@Cron`/`@Interval` methods declare a system actor explicitly with a decorator.
- `@OnEvent` listeners inherit the emitter's context; no helper is added.
- The voice gateway opens a context per `voice:phrase` turn with the reasserted account.
- A `README.md` beside the facade and a pointer from the `catalyst-nestjs-primitives` skill document
  the mechanism for the next developer.
- **BREAKING** (operational, not API): a BullMQ job enqueued before the deploy carries no envelope and
  fails when a new worker takes it. Queues must be drained before deploying.

### Architectural Artifact Gate

The facade, the request middleware, the job envelope and the system-context decorator form a new
cross-cutting convention every future worker, cron and gateway must follow. The gate's five steps were
presented to the human (reason, overlap with existing mechanisms, impact, documentation for future AI
executions) and **explicit consent was given** for: the facade in `packages/core-back`, the middleware,
the mandatory enqueue helper with a failing worker on a missing envelope, the declared system actor on
crons, and the `README.md` plus the skill pointer (D11).

## Capabilities

### New Capabilities

- `request-context`: the per-request and per-process asynchronous context — what it holds, how each
  entry point (HTTP, BullMQ worker, cron, event listener, WebSocket turn) opens or inherits it, and how a
  read behaves inside and outside an open context.

### Modified Capabilities

- `catalyst-nestjs-primitives`: the catalyst-authored inventory of the skill grows from five rows to
  seven (the request-context middleware and the system-context decorator), because the skill must not
  keep claiming that no custom middleware exists.

## Processes affected

None

## Business rules affected

No rule is contradicted. The change touches code that implements these rules without changing their
behavior (the enqueue call gains an envelope; the worker body runs inside a context):

- `BR-BPP-SUPPLIER-DOCUMENT-009` — mantiene (the reception service still enqueues extraction only for
  `UPLOADED`).
- `BR-BPP-PURCHASE-INVOICE-HEADER-050` — mantiene (`APPROVED` still enqueues the send).
- `BR-BPP-PURCHASE-INVOICE-HEADER-053` — mantiene (`EXTRACTED` still enqueues processing).
- `BR-BPP-PURCHASE-INVOICE-HEADER-055` — mantiene (the hourly timeout cron keeps its logic; it gains a
  declared system actor).
- `BR-SAP-EVENT-LOG-001` — mantiene (attempt counting is unchanged; a job without envelope fails before
  any processing attempt).
- `BR-TOOLS-ASSISTANT-USAGE-010` — mantiene (the per-socket lock and the reassert are unchanged; the turn
  runs inside a context).
- `BR-OAUTH-CREDENTIAL-006` — mantiene (the impersonation audit row is unchanged; `impersonatedBy` is
  only copied into the context).

### Nuevas

None

## Harness rules applicable

- `HR-PORTS-001` — COMPLY: the facade lives in `packages/core-back` and imports nothing from the
  backend; `backend/src/@aurora` imports the facade from `@aurorajs.dev/core-back` and nothing from
  `@app`, `@api`, `@bridges` or `@config`.
- `HR-BARRELS-002` — COMPLY: no `@bridges` barrel is touched.
- `HR-BARRELS-005` — COMPLY: consumers import the facade and the helpers from the
  `@aurorajs.dev/core-back` barrel and the middleware module from its `@aurora` module barrel.
- `HR-CODEGEN-001` — COMPLY: every touched file (workers, producers, schedulers, guard, gateway) is
  edited in place, generated or not; no shadow module.
- `HR-FLOWS-001` — COMPLY: the voice gateway keeps its single `run(client, step)` frame; the context is
  opened inside it, not in a parallel handler.
- `HR-ACL-001` — COMPLY: the envelope is read with a type guard, never with an `as unknown as` cast.
- `HR-PERSISTENCE-001` — COMPLY: no persistence delta is computed by this change.

## Impact

- `packages/core-back/src/domain/request-context/` (new): facade, errors, job-envelope helpers,
  `@WithSystemContext`, `README.md`; exported from the domain barrel. Needs a core-back release before
  scaffolded projects can use it.
- `backend/src/@aurora/modules/request-context/` (new): Express middleware and the Nest module that
  registers it; imported by `AuthenticationModule`.
- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.ts`.
- Ten BullMQ workers, ten enqueue sites (eight `queue.add`, two `upsertJobScheduler`) and six
  `@Cron`/`@Interval` methods across `business-partner-portal`, `sap-integration`, `queue-manager`,
  `o-auth`, `tools` and `northwind`.
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts`.
- `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md` and `.claude/skills/REGISTRY.md`.
- The CLI template mirror under `packages/cli/src/templates/` (regenerated by the packager).
- No new dependency: `node:async_hooks` and `node:crypto` are Node built-ins.
