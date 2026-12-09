## Why

There is no simple way to know when to scale BullMQ worker concurrency or PM2 instances: today the Queue Manager only shows each queue's live `waiting` counter. T-161 measured the capacity (concurrency 1 → 86 400 / L docs/day/queue) and fixed **occupancy** as the scaling criterion, with the scaling point at 70 %. This change turns that criterion into a measured, persisted indicator visible on the dashboard (Backlog task T-320).

## What Changes

- **Periodic sweep (every 5 min)** in the `queue-manager` BC, scheduled with BullMQ `upsertJobScheduler` (one execution across instances). For each registered queue it reads the `completed` and `failed` sets finished since the previous sweep and sums the real job durations (`finishedOn − processedOn`); failed jobs count as busy time. No latency estimation, no worker hooks, no `QueueEvents`.
- **Occupancy** = busy time / (slots × elapsed time), where `slots = concurrency × active workers`. The "last hour" value aggregates the last 12 sweeps.
- **Load state per queue**: `Holgada` (< 70 %), `Ocupada` (≥ 70 % and pending does not grow), `Saturada` (≥ 70 % and pending grows). Pending = `waiting + prioritized`; trend = latest pending vs pending 60 min earlier. Also exposed: **time to drain** = pending × mean job duration / slots. The 70 % threshold is a constant (queueing theory: mean wait is 2.3× the service time at 70 %, 9× at 90 %).
- **Global indicator** = the worst queue (bottleneck), named — never the average.
- **New aggregate `QueueLoadSnapshot`** (BC `queue-manager`, global, no tenant), declared in `blueprint/queue-manager/queue-load-snapshot.aurora.yaml` and generated with `catalyst generate`: one insert-only row per queue per sweep (~950 k rows/year, no purge needed now). The hourly snapshot required by AC #4 is a server-side aggregation of those rows by hour.
- **Concurrency declared per queue** next to the existing retention constants, as the single source read by both each `@Processor({ concurrency })` (9 workers) and the indicator. Every value stays 1 today; no runtime behavior changes.
- **Two bespoke dashboard widgets** (new `queue-manager` widgets file):
  - "Carga de las colas": 0–100 gauge (green → red) for the worst queue with its name, state, pending and time to drain; one horizontal bar per queue with percent and state.
  - "Ocupación por hora": one line per queue with the 70 % threshold line and an in-tile range selector (1 d / 7 d / 15 d / 30 d). 1 d and 7 d plot hourly occupancy; 15 d and 30 d plot one point per day = the peak hour of the day (never the average).
- **Documentation**: the module's design note "D1 — stateless BC, no persistence" is corrected, and `blueprint/queue-manager/CONTEXT.md` documents the new aggregate and the sweep.
- **Sentry split (AC #5)**, recorded in design: Sentry's BullMQ instrumentation diagnoses an individual job (sampled spans: why slow, why failed); this indicator is the aggregated capacity and scaling signal (occupancy, queue depth). No overlap. Sentry is not installed and stays out of scope.

Non-goals: per-worker completion hooks (kept as the escape hatch if a queue ever finishes > 1000 jobs in 5 min, ~12 000/h vs ~1200/h capacity today); a configurable threshold; a generic "system metric" category; installing Sentry.

### Architectural artifact consent

The new aggregate `QueueLoadSnapshot` (first persistence in the until-now stateless `queue-manager` BC) is an architectural artifact. The human owner gave explicit consent on 2026-10-29 during `/opsx:explore`.

## Capabilities

### New Capabilities
- `queue-load-measurement`: the periodic sweep, occupancy computation from real job durations, load states and time to drain, worst-queue global indicator, persistence of `QueueLoadSnapshot` rows, and the read API (current load + hourly history).
- `queue-load-widgets`: the two dashboard widgets ("Carga de las colas" and "Ocupación por hora"), their range selector and daily peak-hour aggregation, gated by the existing `queue-manager` permissions.

### Modified Capabilities
- `queue-connection`: the queue registry gains a declared concurrency per queue (beside the name and retention entries), and every worker of a registered queue takes its concurrency from that single declaration.

## Business rules affected

Existing:
- BR-BPP-SUPPLIER-DOCUMENT-007 — mantiene (the extraction worker only gets its concurrency declared explicitly with the current value 1; retries and backoff are untouched).
- BR-SAP-EVENT-LOG-001 — mantiene (SAP workers only get their concurrency declared explicitly; attempt counting is untouched).

Nuevas:
- BR-QUEUE-MANAGER-QUEUE-LOAD-SNAPSHOT en `queue-manager/queue-load-snapshot` — La ocupación de una cola se mide con la duración real de sus trabajos terminados (completados y fallidos) sobre los huecos disponibles (concurrencia × workers) y su estado se clasifica en Holgada (< 70 %), Ocupada (≥ 70 % sin crecer lo pendiente) o Saturada (≥ 70 % creciendo lo pendiente en la última hora).
- en `queue-manager/queue-load-snapshot` — El indicador global de carga es la cola con mayor ocupación (cuello de botella) y se nombra; nunca es la media de las colas.

## Harness rules applicable

- HR-MODULES-001 — COMPLY: the new aggregate is generated into the existing `queue-manager` BC module and the sweep is registered there; no parallel module.
- HR-CODEGEN-001 — COMPLY: customizations on generated files are edited in place and reconciled through `.origin`.
- HR-FLOWS-001 — COMPLY: no hand-written flow module is added; any new resolver follows the existing barrel-and-spread `flows/` convention of `queue-manager`.
- HR-PERSISTENCE-001 — COMPLY: snapshots are insert-only; if any update handler is touched it uses `Obj.diffAtomic`.
- HR-BRIDGES-003 — COMPLY: the aggregate has no cross-BC relation; registering its Drizzle schema in the aggregator adds no cross-BC dependency, and processors read concurrency from `@config/bullmq` constants, not from another BC.
- HR-BARRELS-002 — COMPLY: no `@bridges/` module is added or changed.
- HR-BARRELS-005 — COMPLY: new assets are imported through module barrels, never by deep path to an implementation file.
- HR-ACL-001 — COMPLY: types come from `@api/graphql`; no `as unknown as` double cast.

## Impact

- **Backend**: `backend/src/@app/queue-manager/` (sweep scheduler/consumer, occupancy computation, new `queue-load-snapshot` module), `backend/src/@api/queue-manager/` (module wiring, read API, D1 note), `queue-registry.providers.ts` (concurrency per queue), `backend/src/@config/bullmq/*-queue.constants.ts` (concurrency constants), the 9 `@Processor` classes in `sap-integration` and `business-partner-portal` (one line each), `backend/src/@config/drizzle/aurora-drizzle-schema.ts`, a new Drizzle migration.
- **Schema / codegen**: new `blueprint/queue-manager/queue-load-snapshot.aurora.yaml`; `blueprint/queue-manager/CONTEXT.md`. Risk to verify in design: generating the new module must not materialize the stale, never-generated `queue` and `job-registry` YAMLs of the same BC.
- **Frontend**: new `queue-manager` widgets file with two bespoke widgets (reusing the ECharts rendering of `reporting.report-series` where possible), GraphQL documents, i18n.
- **Runtime**: one extra BullMQ repeatable job every 5 min and Redis range reads over the retained job sets; worker concurrency unchanged (1).
- **Dependencies**: none added.
