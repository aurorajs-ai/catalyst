## Context

BullMQ runs background work platform-wide; today only `sap-integration` has a queue (`SAP_SYNC_QUEUE`), and its Redis connection (`BullModule.forRootAsync`) lives in `@config/bullmq/sap-queue.module.ts` co-located with the queue registration — coupling global infra to one domain. There is no operator-facing view of queue depth, retries, failures or dead-letters, and no way to act on stuck jobs. This change builds a reusable `queue-manager` BC: a stateless live viewer + manager over Redis, integrated in the Aurora dashboard, plus the extraction of the global connection out of `sap-integration`.

Reference mockups (validated with the user): https://claude.ai/code/artifact/3f4eafc9-a438-4aef-bfea-4c16abb78cb0

## Goals / Non-Goals

**Goals:**
- A generic panel that observes and manages **any** registered queue, not just SAP's.
- Own the global queue connection in a dedicated BC; decouple it from `sap-integration`.
- Reuse the maintained `@bull-board/api` access layer behind our own port; build the UI from Spartan components only.
- Gate operations by blast radius with tiered permissions.

**Non-Goals:**
- Persisting queue/job history (stateless; durable audit stays in each domain, e.g. `SapEventLog`).
- Queue grouping (bull-board 8.0.1 has none).
- WebSocket/subscription live updates (Aurora uses polling, no batching).
- Reinventing tables, dialogs, or any primitive Spartan already provides.

## Decisions

**D1 — Dedicated stateless BC.** `queue-manager` lives at `@app/queue-manager` (domain port, infrastructure adapter, application services) and `@api/queue-manager` (module + GraphQL resolvers). No persistence, no aggregate — it reads Redis live and issues commands.

**D2 — Extract the global connection; no cross-BC coupling.** `BullModule.forRootAsync` moves into a `queue-manager`-owned root module. Verified: `@nestjs/bullmq` sets `global: true` on `forRoot`/`forRootAsync` (`bull.module.js:70,90`), so the connection config is app-global. `sap-integration` keeps `registerQueueAsync({ SAP_SYNC_QUEUE })` and consumes it **without importing** `queue-manager`. Therefore HR-BRIDGES-001 / HR-MODGRAPH-001 / HR-PORTS-001 do not apply (no cross-BC module import, no `@aurora ↔ app` cross-layer dep), and we do **not** mark any of our own modules `@Global` (the library handles globality). Alternative — co-locate everything like the legacy `queue-manager` with a central `appQueues` map — rejected: the global `forRoot` lets queues stay decentralized (each BC owns its own `registerQueue`), which is cleaner.

**D3 — Reuse `@bull-board/api/bullMQAdapter` behind a port.** `QueueInspectorPort` (domain, our own types) is implemented by an infrastructure adapter that wraps `@bull-board/api/bullMQAdapter` (+ `constants/statuses` + `typings`), builds a `Queue` from name + the global connection, and maps results to our DTOs. Single new dependency: `@bull-board/api` (peer `@bull-board/ui` is install-time noise, never loaded — we never import the UI or a server adapter, never call `createBullBoard`). HR-ACL-001 COMPLY: bull-board typings are mapped to our DTOs inside infrastructure; no `as unknown as`. The port makes the dependency reversible — if `@bull-board/api` is ever abandoned, only the adapter is rewritten over BullMQ's own API (each operation is 1–2 native calls).

**D4 — Explicit DI queue registry, single-source (not Redis scan).** `queue-manager` owns a single-source registry of inspectable queue names; today that list is `[SAP_SYNC_QUEUE]`. Chosen over scanning Redis `bull:*` keys (magic, fragile to prefixes, surfaces internal/transient queues) and over a central registry file (god-file). Registering a queue already touches code, so deterministic-by-code registration fits. **Per-BC contribution is deferred future work**: NestJS custom tokens have no `multi:true` equivalent, so the original design (each BC provides `QUEUE_NAMES_TOKEN` independently and `QueueManagerModule` aggregates) is unworkable as wired — the token and its consumer factory must live in the same module scope to be resolvable at bootstrap. When a second queue is added, introduce a `@Global` registry service that each BC can call at startup.

**D5 — Tiered permissions.** `queue-manager.read` (view) / `.operate` (retry, promote, pause, resume) / `.author` (add, duplicate, update-job-data — create/mutate payloads) / `.destroy` (clean, empty, obliterate). `author` is separate because crafting/mutating payloads has higher blast radius than re-running existing work. Guards: obliterate requires the queue paused; retry only applies to failed/completed jobs.

**D6 — Spartan-only UI (hard constraint).** The Angular panel under `domains/admin/bounded-contexts/queue-manager` is built **exclusively** from Spartan UI components, discovered via the spartan MCP (`spartan_list`/`search`/`view`) before writing any component, and from Aurora's existing data-table composables (TanStack) for the tables. No reinvented primitives; bespoke markup/CSS only for layout. Component map: `card` (KPIs), `table` + Aurora data-table (queue/job tables), `tabs` (status + drawer sub-tabs), `badge`, `input` (filter), `button`, `dropdown-menu` (row ⋮), `alert-dialog` (destructive confirm), `sheet` (job drawer), `dialog` (duplicate/edit), `progress` (ring/memory bar), `skeleton`/`spinner`/`empty` (states), `sonner` (action toasts), `separator`, `tooltip`. Live data via Apollo polling (~3–5 s) on KPIs + list + active tab, paused on hidden tab. All controls and the nav entry are permission-gated; texts via Transloco. No queue grouping.

**D7 — SAP inbox-bypass caveat.** A job added/duplicated/edited via the panel bypasses `SapIngestHandler`, so it gets no `SapEventLog` row (no audit, no `eventId` dedupe) and the worker logs "no row found" on completion. This is inherent to injecting below the inbox; the duplicate/edit dialog must warn about it. Documented, not blocked.

**D8 — Test strategy & gates.** TDD active for hand-written backend logic. Backend runner: `pnpm --filter aurora-back test`, scoped to the new specs (adapter mapping, registry aggregation, resolver permission gating). Backend unit tests call services/handlers directly where `@Auth`/ESM blocks `TestingModule` (the documented ts-jest gotcha). Frontend: component/spec tests as the project supports. Because the diff adds new GraphQL endpoints, destructive and authoring operations, a `/security-review` runs in fresh context **before** the verification gate; the Complex tier uses `judgment-day` (blind dual review → fix → re-judge) as the gate.

## Risks / Trade-offs

- **Destructive ops cause data loss** → mitigated by the `destroy` tier, a UI confirmation (`alert-dialog`), and the paused-before-obliterate guard.
- **Authoring ops can inject malformed jobs** → mitigated by the `author` tier and the dialog's inbox-bypass warning; the SAP worker tolerates a missing EventLog row (logs, no crash).
- **`@bull-board/api` abandonment / breaking changes** → the port localizes it; swapping to a hand-written BullMQ adapter is a one-file change.
- **Polling load on Redis** → bounded interval + pause-on-hidden-tab; counts come from a single `getJobCounts` round-trip per queue.
- **`attemptsMade`/state semantics** → confirm exact values at apply (mirrors the lesson from the event-log change) so the panel shows truthful numbers.
- **SAP audit gap for injected jobs** → accepted and surfaced in the dialog; injected jobs are a power-user replay/diagnostic path, not the normal flow.

## Migration Plan

1. Add the `queue-manager` root module owning `forRootAsync`; import it once in `app.module`.
2. Remove `forRoot` from `@config/bullmq/sap-queue.module.ts`, leaving `registerQueueAsync`; ensure the queue still resolves the now-global connection (verify boot).
3. `sap-integration` contributes `SAP_SYNC_QUEUE` to the queue registry token.
4. Seed the four `queue-manager.*` permissions for IAM.
No database migration (stateless BC). Rollback: re-inline `forRoot` into the SAP queue module and remove the `queue-manager` module.

## Open Questions

- Default polling interval (3 s vs 5 s) — pick during apply based on perceived load.
- Whether to expose queue `metrics` (BullMQ metrics must be enabled per queue at construction) in v1 or defer if not enabled on `SAP_SYNC_QUEUE`.
- Exact `job.attemptsMade`/state read semantics — confirm at apply.
