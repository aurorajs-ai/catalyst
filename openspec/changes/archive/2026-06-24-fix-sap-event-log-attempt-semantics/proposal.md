## Why

`SapEventLog` is the durable record of each SAP event's processing outcome, and it will back the upcoming BullMQ monitoring panel. Today two of its fields misreport reality: `attempts` is always `0` or `1` (a dead-letter flag in disguise) no matter how many times BullMQ actually retried, and `lastAttemptAt` stays `NULL` even for successfully processed events. A panel built on this data would mislead operators — showing `attempts: 1` for an event that retried five times, or "never attempted" for one that processed successfully. The recording semantics must be fixed now, before the panel consumes them.

## What Changes

- `attempts` stores the **real** BullMQ `job.attemptsMade`, captured at **both** terminal transitions — success (`markProcessed`) and exhaustion (`markDeadLettered`) — instead of a `+1` flag written only on dead-letter. This makes "succeeded on attempt 3" (a soft-failure health signal) observable for the first time.
- `lastAttemptAt` is written at **both** terminal transitions (today only on dead-letter). After this change, `NULL` means exactly "`RECEIVED`, no terminal attempt completed yet".
- `status` (`RECEIVED` / `PROCESSED` / `DEAD_LETTERED`) remains the **sole** success-vs-dead-letter discriminator. **No new column** is added — a `deadLettered` boolean would duplicate `status`.
- The YAML field descriptions of `attempts` ("se incrementa en cada reintento") and `lastAttemptAt` ("NULL = aún no intentado") are reconciled with the actual terminal-snapshot behaviour.
- An index on `status` is added (evaluating a composite with `connectionId` / `entityType`) to back the panel's status filters, via manual migration — consistent with the deferred composite-unique note already present in `sap-sync-state`.
- `job.attemptsMade` is threaded `process(job)` → `dispatch()` → `markProcessed` / `markDeadLettered` as a parameter with a default, preserving the direct-call test seam.

**Non-goals:** the live BullMQ queue panel itself (a separate, larger change); per-retry DB writes (the terminal-snapshot frontier with BullMQ — no drift — is deliberately preserved).

## Capabilities

### New Capabilities

_(none)_

### Modified Capabilities

- `sap-event-ingestion`: the requirement covering how the worker records an event's processing outcome to `SapEventLog` changes — the attempt count MUST be the real BullMQ `attemptsMade` captured at the terminal transition (both success and dead-letter), and the last-attempt timestamp MUST be set on both terminal transitions, not only on dead-letter.

## Business rules affected

None — no active Business Rule governs the `sap-integration` bounded context.

### Nuevas

- BR-SAP-EVENT-LOG en `sap-integration/sap-event-log` — El registro durable de un evento refleja el número real de intentos de procesamiento y el instante del último intento terminal; el campo `status` es el único discriminador del resultado (procesado vs dead-letter).

## Harness rules applicable

- **HR-BARRELS-001** (`informational`) — COMPLY: edits keep the existing barrel import form; no deep-path imports introduced.
- **HR-BARRELS-002** (`blocking`) — COMPLY: no `@bridges` barrel surface is touched.
- **HR-MODES-001** (`informational`) — COMPLY: a targeted fix on the affected fields (YAGNI), no generic machinery added.
- **HR-CODEGEN-001** (`blocking`) — COMPLY: the YAML edit regenerates the `sap-event-log` module via `catalyst generate`; generated files are edited directly and `.origin` reconciles — no shadow module.
- **HR-FLOWS-001** (`blocking`) — COMPLY: modifies the existing event-mesh flow's worker and services (parameter threading) without restructuring the flow, adding a `<flow>.module.ts`, or duplicating dispatch.
- **HR-ACL-001** (`blocking`) — COMPLY: no `as unknown as` double cast; the services consume the canonical `@api/graphql` enums.

## Impact

- **Code (hand-written):** `backend/src/@app/sap-integration/application/workers/sap-sync-worker.ts`, `backend/src/@app/sap-integration/application/services/event-log.service.ts`.
- **Schema:** `blueprint/sap-integration/sap-event-log.aurora.yaml` (description reconciliation + `status` index) → requires `catalyst generate` of the `sap-event-log` module.
- **Migration:** manual migration for the `status` index (and optional composite) — YAML does not support composite indexes declaratively.
- **Tests (TDD active):** `sap-sync-worker.spec.ts` and `EventLogService` unit tests (`markProcessed` / `markDeadLettered` now assert real `attempts` and `lastAttemptAt` on both terminal paths).
- **Apply-time verification (do not assume):** confirm the exact moment BullMQ increments `job.attemptsMade` (possible off-by-one depending on read timing) so the stored count reads as a human expects ("3 attempts" = 3).
- **No security surface** (no auth/secrets/new endpoints) → `/security-review` not required for this change.
