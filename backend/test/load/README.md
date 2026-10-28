# Load measurements (`backend/test/load/`)

Volume and throughput measurements of the business-partner-portal: how fast the invoice list answers
at volume, and whether the queues drain the daily peak. They produce numbers, not verdicts.

## What belongs here

- A spec that answers "how long / how many" with a statistic (p50, p95, max, drain time).
- Specs named `*.load-spec.ts`, grouped by bounded context like `test/acceptance/`.
- Pure helpers of the harness itself (statistics, seeding, scenarios) with a colocated `*.spec.ts`;
  those run with the normal `pnpm test`.

## What does not belong here

- Behaviour tests (what a feature does, what it rejects): those are unit specs or
  `test/acceptance/<bc>/*.e2e-spec.ts`.
- Anything that must pass or fail CI. **CI never runs this directory**: `vitest.config.load.ts` is
  only reachable through `pnpm test:load`, and the default `vitest.config.ts` only picks up the
  helpers' `*.spec.ts`, never a `*.load-spec.ts`.

## The specs

| Spec                                                             | Measures                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `business-partner-portal/purchase-invoice-list.load-spec.ts`     | The GraphQL query the frontend list sends (`businessPartnerPortalPaginatePurchaseInvoiceHeaders`), at `LOAD_INVOICE_COUNT` rows: default page, filter by state, by legal entity, by invoice date range, by amount range, free-text search (the 24 searchable columns) and a deep page. 3 warm-up runs, 30 timed runs each. Also prints `EXPLAIN (ANALYZE, BUFFERS)` of the SQL behind the default page (best effort: it replays the statements Drizzle sent). |
| `business-partner-portal/document-extraction-queue.load-spec.ts` | `LOAD_PEAK_DOCUMENTS` documents received in one burst through the real reception service: pipeline drain time, and per queue (extraction, step two, processing, send, archive) the job wait (`processedOn - timestamp`) and processing time (`finishedOn - processedOn`) as p50/p95/max, plus failed jobs.                                                                                                                                                    |

The app boots with the real `AppModule`. Three providers are replaced with `overrideProvider` (the
product bindings are untouched): the OCR port by `SimulatedInvoiceOcrService`, the step two port by
`SimulatedExtractionStepTwoService`, and the storage file manager by an in-memory fake that returns
a few fixed bytes (the extraction worker reads the document file and a load document has none).

## Isolation: both specs refuse to run against shared infrastructure

Each spec starts with `assertLoadInfrastructure`: it throws unless `REDIS_PORT` is set to something
other than `6379`, and `DATABASE_SCHEMA` (the database name) ends in `_load`. The guard checks the
effective values, the ones the app will connect with: `backend/.env` is merged into the environment
without overriding variables already set, so the shell wins over `.env`. It refuses 6379 or a
non-`_load` database regardless of where the value came from.

The list spec seeds thousands of tagged rows and deletes exactly its own at the end (`LOAD-<runKey>`
tag). The queue spec leaves its documents and invoices in the throwaway database: recreate the copy
whenever you want a clean state.

### 1. Throwaway Redis

```bash
docker run --rm -d --name aurora-redis-load -p 6390:6379 redis:7.0.9-alpine
# when done:
docker stop aurora-redis-load
```

### 2. Throwaway database copy

The dev Postgres runs in the container `aurora-prostgres`. Replace `<user>` with `DATABASE_USER` and
`<db>` with the current `DATABASE_SCHEMA` of your `backend/.env`:

```bash
docker exec aurora-prostgres createdb -U <user> <db>_load
docker exec aurora-prostgres pg_dump -U <user> <db> | docker exec -i aurora-prostgres psql -q -U <user> <db>_load
# to start over:
docker exec aurora-prostgres dropdb -U <user> --if-exists <db>_load
```

`createdb -T <db>` is faster but fails while anyone is connected to `<db>`, hence the dump.

### 3. Run

```bash
cd backend
DATABASE_SCHEMA=<db>_load REDIS_PORT=6390 pnpm test:load
# one spec only:
DATABASE_SCHEMA=<db>_load REDIS_PORT=6390 pnpm exec vitest run --config ./vitest.config.load.ts purchase-invoice-list
```

Host, user and password still come from `backend/.env`. Add `REDIS_HOST=...` if your throwaway Redis
is not on `127.0.0.1`. The harness sets `BPP_MAILBOX_INGESTION_ENABLED=false` and
`NORTHWIND_SCHEDULER_ENABLED=false` itself; if `SAP_CONNECTION_ID` is set in your `.env`, unset it for
the run so the SAP schedulers stay idle. The database copy boots with migrate-on-boot, so pending
migrations of the branch apply to the copy only.

## Knobs (environment)

| Variable                   | Default   | Meaning                                                                                                                          |
| -------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `LOAD_INVOICE_COUNT`       | `5000`    | Invoices the list spec seeds. The table grows about 60000 per year (archiving copies, never deletes): raise it to project ahead. |
| `LOAD_PEAK_DOCUMENTS`      | `500`     | Documents of the burst in the queue spec (the agreed daily peak).                                                                |
| `LOAD_OCR_LATENCY_MS`      | `2000`    | Simulated OCR time per document.                                                                                                 |
| `LOAD_STEP_TWO_LATENCY_MS` | `3000`    | Simulated step two time per document.                                                                                            |
| `LOAD_QUEUE_TIMEOUT_MS`    | `3600000` | How long the queue spec waits for the pipeline to drain.                                                                         |

No worker sets a concurrency, so BullMQ runs one job at a time per queue: with the defaults, 500
documents take about 500 x (2 s + 3 s) of simulated provider time before any real work is counted.
The result file records the concurrency actually in effect.

## What the list data looks like

The seeder creates its own reference rows (5 legal entities, 12 business partners with their
tenants, 3 fiscal positions) instead of reusing what the copy holds, so a run does not depend on the
copy's contents. Invoices spread over the 24 months before today with skewed legal entity, partner
and state choices (a few big ones, a long tail), varied amounts, and one supplier document each (the
list searches `supplierDocument.documentNumber`). The invoice number is left to its database
trigger. Positions and taxes are not seeded: the list neither loads nor filters by them.

The queries mirror the frontend by hand (`purchase-invoice-list-scenarios.ts` lists its sources);
when the frontend list changes, mirror it there. The search clauses of custom-field columns are not
reproduced.

## Result files

Besides the table, each spec writes `backend/test/load/results/<spec>-<ISO timestamp>.json`
(git-ignored; colons in the timestamp become dashes). The shape is the exported `LoadResultFile<T>`
of `shared/load-results.ts` (`schemaVersion` 1): `spec`, `metadata` and `results`
(`PurchaseInvoiceListLoadResults` or `DocumentExtractionQueueLoadResults`). `metadata` records the
git commit, date, hostname, OS and architecture, CPU model and count, total memory, Node version,
Postgres `version()`, the volume and simulated latencies, and the queue concurrency. Compare runs by
reading two files of the same `spec`; bump `LOAD_RESULT_SCHEMA_VERSION` when the shape changes.
