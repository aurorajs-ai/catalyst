## 1. Dependency & connection extraction (queue-connection)

- [x] 1.1 Add `@bull-board/api` to backend deps; confirm importing `@bull-board/api/bullMQAdapter` does not pull `@bull-board/ui` at runtime (peer is install-only).
- [x] 1.2 Create the `queue-manager` root module owning `BullModule.forRootAsync` (Redis connection); import it once in `app.module`.
- [x] 1.3 Remove `forRoot` from `@config/bullmq/sap-queue.module.ts`, keeping `registerQueueAsync({ SAP_SYNC_QUEUE })`; boot-verify the SAP queue still connects via the now-global connection.

## 2. Queue registry (test-first)

- [x] 2.1 Failing test: the registry aggregates queue names contributed by multiple BCs via the multi-provider token.
- [x] 2.2 Implement the registry token + provider; `sap-integration` contributes `SAP_SYNC_QUEUE`.
- [x] 2.3 Green: registry returns exactly the registered names; an unregistered queue is absent.
- [x] 2.4 **Boot-crash fix**: co-locate `QUEUE_NAMES_TOKEN` provider and `QUEUE_REGISTRY_AGGREGATOR_TOKEN` factory in `QueueManagerModule` (both must be in the same scope for NestJS to resolve); remove the stale `QUEUE_NAMES_TOKEN` provider from `SapIntegrationModule`. Rewrite the registry spec to import `QUEUE_REGISTRY_PROVIDERS` from the real module so test drift is structurally impossible. Update D4 in `design.md` and the registry requirement in `specs/queue-connection/spec.md` to describe single-source ownership; per-BC contribution noted as deferred future work.

## 3. Inspector port + bull-board adapter (test-first)

- [x] 3.1 Define `QueueInspectorPort` (domain) with Aurora-owned DTOs (no bull-board shapes).
- [x] 3.2 Failing test: the adapter maps a `@bull-board/api/bullMQAdapter` result (counts, job, redis stats) to our DTOs — no `as unknown as` (HR-ACL-001).
- [x] 3.3 Implement `BullBoardQueueInspectorAdapter`: build `Queue` by name + global connection, wrap the bull-board adapter, map to DTOs; confirm exact `attemptsMade`/state read semantics.
- [x] 3.4 Green: adapter returns correct DTOs for counts, paginated jobs, job detail+logs, redis stats, metrics.

## 4. GraphQL surface + tiered permissions (test-first)

- [x] 4.1 Seed the four IAM permissions: `queue-manager.read|operate|author|destroy`.
- [x] 4.2 Failing tests: each resolver is gated by its tier (read-only user denied all mutations; obliterate rejected unless paused; retry rejected for non-failed/completed).
- [x] 4.3 Implement read resolvers (getQueues, findQueue, paginateJobs, findJob+logs, redisStats, getMetrics) — gated by `read`.
- [x] 4.4 Implement mutation resolvers (retry/retryAll, promote/promoteAll, pause/resume → `operate`; addJob, duplicate, updateJobData → `author`; clean, empty, obliterate → `destroy`) with the obliterate-paused and retry-state guards.
- [x] 4.5 Register the module by barrel-and-spread, imported once in `app.module` (HR-FLOWS-001 / HR-MODULES-001).
- [x] 4.6 Green: scoped suite passes (`pnpm --filter aurora-back test`).

## 5. Frontend panel — Spartan UI only

- [x] 5.1 BEFORE writing any component, consult the spartan MCP (`spartan_list`/`search`/`view`) for each primitive; build the UI EXCLUSIVELY from Spartan components + Aurora's data-table composables — do NOT reinvent primitives.
- [x] 5.2 Queue list: Redis KPI tiles (`card`/`progress`) + filterable queue table (data-table) with per-status count columns, paused `badge`, borderless ⋮ (`dropdown-menu`) actions on the left.
- [x] 5.3 Queue detail: status `tabs` with counts + paginated job table; job `sheet` drawer with lifecycle timeline rail, Datos/Opciones/Registros/Error `tabs`, copy-JSON, and footer actions.
- [x] 5.4 Duplicate/edit-data `dialog`: editable Nombre/Datos/Opciones (duplicate) or Datos-only (edit) + inbox-bypass warning callout.
- [x] 5.5 Destructive actions confirmed via `alert-dialog`; action results via `sonner`; loading/empty via `skeleton`/`spinner`/`empty`.
- [x] 5.6 Live polling (~3–5 s) on KPIs + list + active tab, paused on hidden tab; nav entry and all controls permission-gated by `queue-manager.*`; texts via Transloco.

## 6. Security gate (fresh context, NOT the implementer)

- [x] 6.1 Run `/security-review` over the change diff (backend slice): new GraphQL endpoints, destructive + authoring mutations, permission gating, the obliterate/retry guards. — Fresh-context review found 1 HIGH (auth bypass: `@Auth` at method level, guard reads `getClass()` → permission tiers inert). FIXED: `@Auth` moved to class level on all 4 resolvers + regression test (`queue-manager.resolver.auth-metadata.spec.ts`, confirmed it fails if reverted). Other surfaces (arbitrary queue-name injection, secret exposure, destructive guards, ACL) reviewed CLEAN. Build exit 0; 18/18 queue-manager tests green.

## 7. Verification gate (fresh context, NOT the implementer)

- [x] 7.1 Run `judgment-day` (Complex tier — blind dual review → fix confirmed issues → re-judge); the review MUST judge test quality (would each test fail if the logic broke?) and confirm the Spartan-only constraint held (no reinvented primitives). — Two rounds of blind dual review (opus judges). Round 1: 0 CRITICALs; 2 confirmed real WARNINGs (route not permission-gated; dead `QueueListActionsCell`) + suspects (polling error-stomp, dialog seed-on-open). Fixed the robustness set with TDD (RED→GREEN proven for the 2 behavioral fixes). Round 2: both judges confirm all findings resolved and the new tests non-tautological (fail on revert); only residual is 1 WARNING (theoretical) — dialog double-seed unreachable in current usage (INFO). Test quality verified genuine. **JUDGMENT: APPROVED**.
