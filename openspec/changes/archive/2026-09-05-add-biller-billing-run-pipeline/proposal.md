## Why

The `biller` bounded context has master data and a CRM panel, but nothing that turns them into
invoices. The PoC's headline demonstration is the one thing missing: pressing "Facturar" on a month
and watching a run walk six queue stages to completion, with a per-stage progress line, a per-customer
failure that does not invalidate the month, and a repeatable "delete this month and bill it again".

That machinery — the execution model, the queue chain, the invoice and remittance records, the
control plane that launches, retries and reverts a month — is independent of the arithmetic that
prices a device. Building it first gives a pipeline that can be demonstrated end to end before a
single calculation rule exists, and gives the twelve calculation rules (CN-1 to CN-12) one narrow,
database-free seam to plug into instead of a scattering of call sites.

## What Changes

- **Seven new aggregates in `blueprint/biller/`**, all CLI-generated: `billing-run` (the execution and
  its state machine), `billing-run-stage` (per-stage counters), `billing-run-error` (per-customer
  dead-letter detail), `billing-period` (the one-vigent-run-per-period registry), `invoice`,
  `invoice-line` and `remittance`.
- **Six BullMQ queues** — `billing-sync`, `billing-cycle`, `billing-customer`, `billing-invoice`,
  `billing-pdf`, `billing-remittance` — registered against the global Redis connection that
  `QueueManagerModule` already owns, with the PRD §5.2 message contracts expressed as types. The
  database tables are the source of truth: every counter, every error and every invoice lives in
  Postgres, so the history, the per-customer retry and the deletion of a month never depend on Redis.
- **Six worker processors**, one per queue, each enqueuing the next stage and recording its outcome
  in the tables.
- **A control plane** of three endpoints on `billing-run`: launch a run for a month, retry ONE
  customer inside an existing run with the same run id, and physically delete a month's invoices,
  lines and remittance while moving the run to `CANCELLED`.
- **Idempotency on `(runId, customerId, period)`**, so a relaunch never duplicates an invoice.
- **Five runtime parameters in the `tools` key-value store** (VAT rate, VAT rounding, due days,
  invoice-number format, proration base), seeded at boot and frozen onto the run when it is launched.
- **A sequential invoice number** assigned by the backend from a Postgres sequence, never writable by
  a client.
- **The six queue names added to the queue-manager registry**, so they appear in the existing panel.
- **The read surface the execution stepper needs** — the run with its stages and its errors, queryable
  through the standard generated read operations. The panel screens themselves are a later change.
- **Invoices are produced structurally complete and arithmetically empty.** The calculator behind the
  `customer` stage returns a valid but zero-valued draft in this change. The twelve calculation rules
  CN-1 to CN-12 replace that body in the next change (3b) with no change to the pipeline.

**Explicitly out of scope**, and stated here so the boundary is not re-litigated during implementation:

- The twelve calculation rules CN-1 to CN-12 (change 3b).
- The invoice's HTML rendering and its PDF. The `billing-pdf` queue and its stage exist and close so
  the decoupling of CA-12 is structurally demonstrated; the worker produces no document.
- The SEPA `pain.008` XML content. The `remittance` record exists, is marked `GENERATED` and flags
  itself partial; writing the file does not.
- The Excel import.
- The panel's execution screens (history, stepper, error list, invoice explorer).

## Capabilities

### New Capabilities

- `biller-billing-run`: the monthly billing run — its state machine, its six queue stages and their
  counters, per-customer failure and retry, idempotency, the runtime parameters it freezes, the
  invoice numbering it assigns, and the physical reversal that makes a month billable again.

### Modified Capabilities

- `biller-master-data`: the requirement "A charge records whether it has been billed" gains the
  invariant that cancelling the run which consumed a charge returns that charge to pending — the
  behaviour that makes the deletion of a month a true reversal rather than a partial one.

## Business rules affected

Existing rules, per the catalog at `blueprint/biller/business-rules/`:

- **BR-BILLER-001** — `mantiene`. The calculator input carries `device.deliveredAt` verbatim; this
  change computes nothing from it.
- **BR-BILLER-003** — `mantiene`. The `customer` stage reads transits and hands their amounts to the
  calculator exactly as delivered; no operation added here revalues them.
- **BR-BILLER-004** — `mantiene`. The key-value seeding added here follows the same
  never-overwrite-an-existing-value policy through a different mechanism (`TOOLS_KEY_VALUE_SEEDER`).
- **BR-BILLER-005** — `extiende`. Case 2 of that rule records that "ninguna lógica de este change
  reacciona al valor — el motor de facturación que lo consumirá es una pieza futura". This change is
  that engine: the `billing-customer` worker fails a customer deliberately when the switch is on. The
  rule anticipated it, so this is an extension with a new sibling rule, not a contradiction.
- **BR-BILLER-006** — `mantiene`. The tariff in force at the period end is resolved with the closed
  window `[validFrom, validTo]` plus `isActive`; this change carries the resolved tariff, 3b decides
  with it.
- **BR-BILLER-007** — `mantiene`, and it **constrains** this change. Because a device has exactly one
  tariff and no assignment history, the calculator input carries one tariff per device per run — there
  is no tariff timeline to reconstruct a mid-period change from, and the seam must not pretend there
  is one.
- **BR-BILLER-002** — derogated; not applicable.

No contradiction was found, so no user resolution is pending.

### Nuevas

- BR-BILLER en `biller/billing-run` — Una ejecución vigente por periodo: el registro de periodo se toma al lanzar y solo se libera al fallar o al anular
- BR-BILLER en `biller/billing-run` — Un periodo ya facturado no se reprocesa; hay que borrarlo primero
- BR-BILLER en `biller/billing-run` — El fallo de un cliente no invalida el mes; el reintento reutiliza el mismo identificador de ejecución
- BR-BILLER en `biller/billing-run` — Los parámetros de facturación se congelan en la ejecución en el momento de lanzarla
- BR-BILLER en `biller/billing-run-stage` — Los contadores por etapa se incrementan atómicamente y viven fuera de la transacción del cliente
- BR-BILLER en `biller/invoice` — Idempotencia por `(runId, customerId, period)`: relanzar nunca duplica una factura
- BR-BILLER en `biller/invoice` — Un cliente sin nada que facturar no genera factura y aun así cuenta como procesado
- BR-BILLER en `biller/invoice` — Una factura con total negativo se emite marcada a devolver y queda excluida de la remesa
- BR-BILLER en `biller/invoice` — El número de factura lo asigna el backend desde una secuencia y ningún cliente puede escribirlo
- BR-BILLER en `biller/charge` — Anular un mes devuelve a pendientes los cargos que esa ejecución había consumido
- BR-BILLER en `biller/customer` — El motor de facturación hace fallar deliberadamente al cliente cuyo interruptor de simulación está activo (extiende BR-BILLER-005)

## Harness rules applicable

Governing rules for the paths this change touches (`blueprint/biller/**`, `backend/src/@app/biller/**`,
`backend/src/@api/biller/**`, `backend/src/@app/queue-manager/queue-registry.providers.ts`,
`backend/src/@config/bullmq/**`, `backend/src/database/migrations/**`):

- **HR-MODULES-001** — COMPLY. The seven aggregates live inside the existing `biller` bounded context
  behind its single composition root `@api/biller/biller.module.ts`; no parallel module is created.
  The queue-registration module in `@config/bullmq/` is not a bounded-context module — it is the
  `SapQueueModule` precedent, a config-layer registration.
- **HR-FLOWS-001** — COMPLY. The three control-plane endpoints are declared as `additionalApis` on the
  aggregate, so the CLI scaffolds them; the workers register into `BillerModule` by barrel-and-spread,
  and no dispatch decision is duplicated in a controller or a resolver.
- **HR-CODEGEN-001** — COMPLY. Generated files that need an edit (the module's provider spread, the
  bounded-context seeder) are edited in place and reconciled hunk by hunk through `.origin`; no shadow
  file is created to avoid touching one.
- **HR-PERSISTENCE-001** — COMPLY. No hand-written persistence delta is computed here; every write
  goes through a generated service.
- **HR-BARRELS-002** — COMPLY. No `@bridges` module is added; the key-value ports are consumed from
  the existing `@bridges/tools/key-value/ports` sub-barrel.
- **HR-BARRELS-003** — COMPLY. Workers and services are imported through the module barrel, not by
  deep path, except where a measured require cycle forces the documented exception.
- **HR-ACL-001** — COMPLY. No `as unknown as` double cast; the calculator's input types are composed
  from the codegen types in `@api/graphql`.
- **HR-MODES-001** — COMPLY. Solution mode: nothing under `packages/cli/` is proposed for change.
- **HR-PORTS-001** — not governing: this change writes nothing under `backend/src/@aurora/**`.

No `blocking` rule is violated, so nothing halts.

## Impact

- **Schemas**: seven new `blueprint/biller/*.aurora.yaml`, plus `blueprint/biller/CONTEXT.md` updated to
  describe thirteen modules instead of six.
- **Backend, generated**: seven module trees under `backend/src/@app/biller/` and
  `backend/src/@api/biller/`, the bounded-context seeder and `biller.relations.ts` regenerated, and
  `@api/biller/biller.module.ts` regenerated with the new barrels spread in.
- **Backend, hand-written**: six worker processors, the calculator seam, the three control-plane
  handler bodies the CLI scaffolds, the key-value parameter reader, and the queue constants and
  registration module in `@config/bullmq/`.
- **Backend, edited generated file**: `backend/src/@app/queue-manager/queue-registry.providers.ts`
  gains the six queue names and their retention policies — the single edit that makes them visible in
  the queue-manager panel. Its co-located spec asserts that wiring and must be updated with it.
- **Database**: one drizzle migration for the seven tables plus the invoice-number sequence.
- **Security surface**: touched. Three new public endpoints, one of which launches a batch that writes
  fiscal documents and one of which physically deletes them. A `/security-review` pass is required
  before the change's verification gate.
- **Redis**: six new queues on the connection `QueueManagerModule` already owns; no new connection, no
  new environment variable.
- **Frontend**: none in this change.
