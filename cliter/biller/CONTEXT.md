# Biller

## Purpose

Bounded context for the Bip&Drive (a Spanish toll-tag operator) invoicing proof of concept. It holds
the six master-data aggregates the monthly invoicing cycle needs — customers, devices, transits,
one-off services, tariffs and one-off charges — plus the monthly billing run itself: the execution
model that turns a period into invoices, its six queue stages, its per-customer failure and retry, its
idempotency, the runtime parameters it freezes, the invoice numbering it assigns, and the physical
reversal that makes a month billable again.

**The CRM is the source of truth for master data.** In production, the customer, device and tariff
masters live in Bip&Drive's CRM; the biller does not decide fees, it invoices what the CRM tells it.
The `customer`, `device`, `transit`, `service`, `tariff` and `charge` modules are a simulated CRM face
built inside the panel so the PoC has master data to invoice against.

**Out of scope, still**: the Excel import, the twelve calculation rules that price a device (the
billing run produces structurally complete, arithmetically empty invoices until they land), the
invoice's HTML rendering and PDF, the SEPA `pain.008` remittance file content, and the panel's
execution screens (history, stepper, error list, invoice explorer). Those arrive in later changes that
build on this model without a schema rewrite.

## Modules

| Module | Aggregate | Responsibility |
| --- | --- | --- |
| `customer` | BillerCustomer | Customer master: identity, postal address, IBAN, billing cycle and the demo-only simulated-billing-failure switch. Valid with zero devices — app-only customers still invoice one-off services. |
| `device` | BillerDevice | Toll-tag (OBE) master. One customer per device, exactly one mandatory tariff assignment, `feeMode` (ANNUAL/PAY_PER_USE) and the `deliveredAt` annual-fee anniversary. Lifecycle independent of its transits. |
| `transit` | BillerTransit | Toll transactions loaded in bulk from the concessionaire's file. Amounts stored exactly as delivered — the biller aggregates, it never revalues. No audit trail: wiped and reloaded wholesale by the import. |
| `service` | BillerService | One-off service consumption (parking, fuel, catering) loaded in bulk. References its customer by FK; the device is free text with no FK, because the source may leave it empty or name an unknown device. No audit trail, same reload semantics as `transit`. |
| `tariff` | BillerTariff | The named, coded, priced plan several devices may share — what the client calls a promotion: its price already includes any discount it carries. Base fee amount per `feeMode`, versioned by a validity window, with a unique `code` and an `isActive` flag. Each default tariff is seeded at boot when its row is still missing; the database is the sole source of truth for any row that already exists. |
| `charge` | BillerCharge | One-off charges issued by an operator against a customer, optionally a device. `billedAt` (readonly) is set only by the backend once a billing run consumes the charge, and cleared again if that run is later cancelled. |
| `billing-run` | BillerBillingRun | The monthly billing run: its seven-state machine, the account that launched it, the customer counters, the runtime parameters frozen onto it at launch, and — when it fails — the reason. The unit every stage job, invoice, invoice line, error and remittance references. |
| `billing-run-stage` | BillerBillingRunStage | One row per run and queue stage (`SYNC`/`CYCLE`/`CUSTOMER`/`INVOICE`/`PDF`/`REMITTANCE`), carrying the atomically-incremented job counters (total, completed, failed, pending) the panel's progress line reads. |
| `billing-run-error` | BillerBillingRunError | One row per dead-lettered job of a run: its stage, the customer it was processing (null for a sync or cycle job), the queue job id, the attempt count and the error, plus whether a retry has since resolved it. |
| `billing-period` | BillerBillingPeriod | The one-vigent-run-per-period registry. Taken at launch, released on failure or cancellation, stamped once the run completes — the record that tells a launch whether a period is free, in progress or already billed. |
| `invoice` | BillerInvoice | One customer's invoice for one run and period: its backend-assigned number, its synthetic idempotency key, its totals and its refund flag. |
| `invoice-line` | BillerInvoiceLine | One priced line of an invoice: concept, device count, quantity, net/tax/gross amounts and a free-text reference back to its source row. |
| `remittance` | BillerRemittance | The SEPA remittance of a run: the collectible invoices available when the invoice stage closes, flagged partial when the run had dead-lettered jobs. |

## Key Design Decisions

Master-data rationale (D1–D18) in `openspec/changes/add-biller-master-data/design.md`; billing-run
rationale (D1–D17) in `openspec/changes/add-biller-billing-run-pipeline/design.md`. Summarized here for
future edits to this bounded context.

- **D1**: All thirteen aggregates are schema-expressible standard Cliter aggregates — everything is
  generated. The hand-written pieces are `BillerTariffSeeder` (per-row presence-checked seeding is
  boot-time behaviour, not a schema property), the six queue workers, the parameter reader and the
  calculator seam the twelve pricing rules will fill.
- **D2**: `tariff` is the named, coded, priced plan several devices may share — what the client calls
  a promotion, because its price already includes any discount it carries. `code` is unique and
  `device.tariffId` is mandatory, so several devices may share one tariff but every device references
  exactly one. Because `device.tariffId` carries no database foreign key (`avoidConstraint: true`),
  the write side refuses to delete a tariff still referenced by a device — see
  `simplify-biller-tariff-model`'s design D1/D2/D4 for the full rationale.
- **D3**: `service.deviceCode` is free text, not a foreign key. The source may leave it empty or name
  a device the device master doesn't have.
- **D4**: `customer.iban` is a plain `varchar(36)`, not `type: secret` — the invoice header and the
  SEPA remittance both need the real value, and a masked read would need a server-side exemption at
  both call sites. Accepted trade-off for anonymized PoC data. Because `device`, `transit`, `service`
  and `charge` fragments expand their related `customer` in full, the IBAN is readable by any holder
  of a read permission on those four modules too, not only `biller.customer.get`.
- **D5**: Money is `decimal[12,2]`; rates (`transit.taxRate`, `invoice-line.taxRate`) are
  `decimal[5,4]`. Never `float`, anywhere in the bounded context, including the billing run.
- **D6**: `hasAuditing: true` on the four business masters (customer, device, tariff, charge);
  `false` on `transit`/`service` — high-volume, wiped-and-reloaded-wholesale data, same precedent as
  `o-auth` tokens. `hasTenant: false` everywhere — single installation, single operator.
- **D7**: A charge records `billedAt` (nullable, `readonly: true`), not an `invoiceId` — a dangling
  foreign key into a still-unbuilt aggregate would have been worse than no key at all when this field
  was added. `billedAt` is cleared back to null when the run that set it is cancelled, which is what
  makes the deletion of a month a true reversal for the charges it consumed, not only for the invoices
  it produced.
- **D8**: `transit.businessLine` is `enum[HIGHWAY, OTHER]`, not the source's numeric business-line
  code — the pay-per-use rule only needs "was there a highway transit this month".
- **D9**: Identifiers are English; the Excel → field mapping is the bridge to the Spanish source
  columns. Enumerations introduced by the billing run (state, stage) follow the same rule even though
  the product definition writes them in Spanish.
- **D10**: Navigation collections (`customer.devices`, `tariff.devices`, `billing-run.stages`,
  `invoice.lines`, `remittance.invoices`, etc.) carry no widget — each child is managed from its own
  screen or the run's own stepper, not embedded in the parent form.
- **D11**: `BillerTariffSeeder` creates, at `OnApplicationBootstrap`, each of the two default tariffs
  the table is still missing, deciding row by row on the default's fixed id and never touching a row
  that already exists; following the `CommonLangSeeder` precedent for placement and failure policy
  (log and continue per row, never crash the boot).
- **D12**: Every master-data module excludes the same seven operations (`count`, `getRaw`, `max`,
  `min`, `sum`, `updateAndIncrement`, `upsert`) — the panel uses `paginate`, and the Query DSL's
  `aggregation` block covers reporting. `billing-run` and `billing-run-stage` are the sole exceptions:
  they keep `updateAndIncrement` because their counters are advanced by a single atomic `UPDATE`
  statement, never a read-then-write, so several workers of the same run can complete concurrently
  without losing an update.
- **D13**: The run's execution model lives in Postgres, never in the queue backend: every counter,
  every error and every invoice is a table row, so the run history, a per-customer retry weeks later
  and the physical deletion of a month never depend on what BullMQ still happens to retain.
- **D14**: Each worker enqueues the next stage itself on success — no BullMQ flow (`FlowProducer`)
  with a parent job. A flow's parent has already resolved by the time a customer is retried long after
  the run finished, so there is nothing to re-attach a retry to without minting a second run id, which
  is exactly what the one-invoice-per-run-customer-period invariant forbids.
- **D15**: The invoice number is composed in the handler from `nextval()` on a Postgres sequence,
  never by a database trigger — the number's format is itself a runtime parameter (key-value), and a
  trigger cannot read that store without a second, parallel configuration path.
- **D16**: Idempotency on `(runId, customerId, period)` is a synthetic `idempotencyKey` column
  (`varchar(128)`, `readonly: true`, `index: unique`), not a hand-added composite index on the
  generated `.schema.ts` — the YAML grammar indexes one property at a time, and a hand-added composite
  index on a generated, per-module-locked file recurs as a silently-droppable `.origin` proposal on
  every future regeneration.
- **D17**: Deletion of a month is physical, not soft — the unique index on the invoice number and on
  the idempotency key know nothing about `deletedAt`, so a soft-deleted invoice would still occupy its
  number and refuse the re-run the deletion exists to enable.

## Dependencies

### Uses (imports from)

- `@bridges/iam/bounded-context/ports` — the bounded-context seeder registers the bounded context row
  in IAM.
- `@bridges/iam/permission/ports` — the bounded-context seeder seeds one permission per module and
  operation. Assigning those permissions to a role is a manual step in the IAM panel — the platform
  does not seed role assignments.
- `@bridges/tools/key-value/ports` — the bounded-context seeder seeds the five `biller.billing.*`
  runtime parameters at boot (`TOOLS_KEY_VALUE_SEEDER`), and the billing run's launch handler reads
  them at launch time (`TOOLS_KEY_VALUE_CONFIG`).

### Used by (potential consumers)

- None yet. `biller` is additive and self-contained; no other bounded context references it. Later
  changes (the twelve calculation rules, the invoice PDF, the SEPA file content, the Excel import, the
  execution panel screens) build directly on these thirteen aggregates.

## Technical Notes

- No aggregate declares `isI18n` or `i18nStrategy` — the product is single-language on the data side.
  Panel labels live in `frontend/public/i18n/biller/{es,en}.json`, generated from the schema and
  hand-translated into Spanish; they are independent of any data-translation mechanism.
- No multi-tenancy: `hasTenant: false` on every module, matching the PoC's single-installation scope.
- `tariff.code` and `customer.code` are `index: unique` — each identity is a natural key. So is
  `billing-period.period` — it is also the concurrency control that stops two simultaneous launches of
  the same period from both succeeding.
- `service.deviceCode` and `charge`'s absence of an `invoiceId` are deliberate hidden-relationship
  exceptions, each justified in the master-data design doc — do not add a foreign key to either
  without re-reading the rationale first.
- Every relationship in the bounded context, including the seven billing-run modules, carries
  `avoidConstraint: true` — no foreign key reaches Postgres, and referential integrity lives in the
  application layer. A dangling reference (e.g. a `billing-run-error.customerId` naming a deleted
  customer) is accepted: the error row is a historical record, and a dangling name there is better than
  a cascade that would erase the history.
- `invoice.number` and `invoice.idempotencyKey` are both `readonly: true` and `index: unique` — no
  client can set either, and the backend's own write service fills them inside the same transaction
  that composes the invoice.
