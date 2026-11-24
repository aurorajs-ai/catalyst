# Queue Manager

## Purpose

Stateless inspector over the BullMQ/Redis queues of the application, plus one persisted aggregate that measures how loaded each queue is over time. It lists queues, jobs and Redis stats, issues operator commands (pause, retry, remove), and answers "is a queue saturated and do I need more workers?" through the load measurement.

## Modules

| Module | Responsibility |
|--------|----------------|
| queue-load-snapshot | Persisted measurement: one row per registered queue and 5-minute bucket, written only by the load sweep (insert-only, no CRUD API). Holds jobs finished, busy time, queue wait, retries, backlog gauges and worker capacity. |
| queue | Declared in YAML but never generated. The inspector reads the queue list from the registry that `queue-manager` builds at boot from the queues each bounded context declares, not from a table. |
| job-registry | Declared in YAML but never generated. Job state is read live from Redis, never copied into a table. |

## Dependencies

- **Uses**: Redis through BullMQ, the queue declarations of the bounded contexts (`@aurora/modules/queue-declaration`).
- **Used by**: the system dashboard widgets (queue load, queue load history). Every bounded context with workers declares its queues in its own `@config/bullmq` queue module (`QueueDeclarationModule.forFeature`) and appears in the registry.

## Technical Notes

- **No permissions of its own for the aggregate**: the generated module exposes no API, and the read queries are guarded by `queue-manager.read`.
- **Regeneration**: `catalyst generate` appends a `queueManager.queueLoadSnapshot.*` permission block to `queue-manager.seed.ts` every time; revert it, the aggregate has no API.
- **Retention ceiling**: a queue that finishes more jobs in 5 minutes than its retention count loses jobs before the sweep reads them; `hasPossibleRetentionLoss` flags the row.
- **Retried attempts**: BullMQ overwrites `processedOn` per attempt, so the busy time of earlier attempts is not measured; `retryAttempts` shows how much is missing.
- **No backfill**: history starts when the sweep first runs.
- **Live reads**: everything except the load measurement reads Redis on demand; no job state is persisted.
- **Registry**: the inspectable queues are the ones the bounded contexts declare with `QueueDeclarationModule.forFeature`, collected at boot (`queue-manager-collect-queue-declarations.function.ts`); `queue-manager` keeps no list of its own. The sweep queue itself is not declared: it is the meter, not a measured workload.
- **Concurrency**: each queue declares one `<QUEUE>_CONCURRENCY` constant, carried by its declaration, used by its `@Processor` and as the capacity denominator.
- **Sweep (orchestration)**: a scheduler enqueues a job every 5 minutes (cron `*/5 * * * *`, aligned to :00, :05, ...). The worker measures each registered queue through the reader port (finished jobs of the bucket plus gauges) and inserts one `queue-load-snapshot` row per queue. After downtime the next sweep writes one row spanning the gap (the cursor is the queue's last row).
- **Current load (read model)**: takes the latest rows per queue and computes occupancy, state, pending trend and time to drain. Laws: BR-QUEUE-MANAGER-QUEUE-LOAD-SNAPSHOT-001, BR-QUEUE-MANAGER-QUEUE-LOAD-SNAPSHOT-002.
- **History (read model)**: hourly occupancy points for 1 and 7 days, daily peaks for 15 and 30 days, rolled up in SQL (`queue-manager-get-queue-load-history.service.ts`).
- **Inspect and operate**: queue summaries, job lists, metrics and Redis stats read live. The API is split into one resolver class per permission in `queue-manager.resolver.ts` (read, operate, author, destroy).
