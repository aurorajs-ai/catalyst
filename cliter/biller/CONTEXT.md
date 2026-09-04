# Biller

## Purpose

Bounded context for the Bip&Drive (a Spanish toll-tag operator) invoicing proof of concept. It
holds the six aggregates the monthly invoicing cycle needs — customers, devices, transits,
one-off services, tariffs and one-off charges — and the generated CRM panel over them.

**The CRM is the source of truth.** In production, the customer, device and tariff masters live in
Bip&Drive's CRM; the biller does not decide fees, it invoices what the CRM tells it. This bounded
context is a simulated CRM face built inside the panel so the PoC has master data to invoice
against, before the Excel import, the billing engine, the invoice rendering or the SEPA remittance
exist.

**Out of scope for this change** (`add-biller-master-data`): Excel import, the BullMQ billing
engine, invoice rendering/PDF, SEPA `pain.008` remittance, the execution panel and
`docker-compose`. Those arrive in later changes that build on this model without a schema rewrite.

## Modules

| Module | Aggregate | Responsibility |
| --- | --- | --- |
| `customer` | BillerCustomer | Customer master: identity, postal address, IBAN, billing cycle and the demo-only simulated-billing-failure switch. Valid with zero devices — app-only customers still invoice one-off services. |
| `device` | BillerDevice | Toll-tag (OBE) master. One customer per device, exactly one mandatory tariff assignment, `feeMode` (ANNUAL/PAY_PER_USE) and the `deliveredAt` annual-fee anniversary. Lifecycle independent of its transits. |
| `transit` | BillerTransit | Toll transactions loaded in bulk from the concessionaire's file. Amounts stored exactly as delivered — the biller aggregates, it never revalues. No audit trail: wiped and reloaded wholesale by the import. |
| `service` | BillerService | One-off service consumption (parking, fuel, catering) loaded in bulk. References its customer by FK; the device is free text with no FK, because the source may leave it empty or name an unknown device. No audit trail, same reload semantics as `transit`. |
| `tariff` | BillerTariff | The named, coded, priced plan several devices may share — what the client calls a promotion: its price already includes any discount it carries. Base fee amount per `feeMode`, versioned by a validity window, with a unique `code` and an `isActive` flag. Each default tariff is seeded at boot when its row is still missing; the database is the sole source of truth for any row that already exists. |
| `charge` | BillerCharge | One-off charges issued by an operator against a customer, optionally a device. `billedAt` (readonly) is set only by the backend once a billing run consumes the charge. |

## Key Design Decisions

Full rationale in `openspec/changes/add-biller-master-data/design.md` (D1–D18); summarized here for
future edits to this bounded context.

- **D1**: All six aggregates are schema-expressible standard Cliter aggregates — everything is
  generated. The single hand-written piece is `BillerTariffSeeder` (D11), because per-row
  presence-checked seeding is boot-time behaviour, not a schema property.
- **D2**: `tariff` is the named, coded, priced plan several devices may share — what the client
  calls a promotion, because its price already includes any discount it carries. `code` is unique
  (a plan has one identity) and `device.tariffId` is mandatory, so several devices may share one
  tariff but every device references exactly one. Because `device.tariffId` carries no database
  foreign key (`avoidConstraint: true`), the write side refuses to delete a tariff still
  referenced by a device — see `simplify-biller-tariff-model`'s design D1/D2/D4 for the full
  rationale.
- **D3**: `service.deviceCode` is free text, not a foreign key. The source may leave it empty or
  name a device the device master doesn't have.
- **D4**: `customer.iban` is a plain `varchar(36)`, not `type: secret` — the invoice header and the
  SEPA remittance both need the real value, and a masked read would need a server-side exemption at
  both call sites. Accepted trade-off for anonymized PoC data. Because `device`, `transit`,
  `service` and `charge` fragments expand their related `customer` in full, the IBAN is readable
  by any holder of a read permission on those four modules too, not only `biller.customer.get`.
- **D5**: Money is `decimal[12,2]`; `transit.taxRate` is `decimal[5,4]`. Never `float`.
- **D6**: `hasAuditing: true` on the four business masters (customer, device, tariff, charge);
  `false` on `transit`/`service` — high-volume, wiped-and-reloaded-wholesale data, same precedent
  as `o-auth` tokens. `hasTenant: false` everywhere — single installation, single operator.
- **D7**: A charge records `billedAt` (nullable, `readonly: true`), not an `invoiceId` — the
  invoice aggregate does not exist yet, so a dangling foreign key would be worse than no key at
  all. The real relationship is added once the invoice aggregate exists.
- **D8**: `transit.businessLine` is `enum[HIGHWAY, OTHER]`, not the source's numeric business-line
  code — the pay-per-use rule only needs "was there a highway transit this month".
- **D9**: Identifiers are English; the Excel → field mapping (design.md D16) is the bridge to the
  Spanish source columns.
- **D10**: Navigation collections (`customer.devices`, `tariff.devices`, etc.) carry no widget —
  each child is managed from its own screen, not embedded in the parent form.
- **D11**: `BillerTariffSeeder` creates, at `OnApplicationBootstrap`, each of the two default
  tariffs the table is still missing, deciding row by row on the default's fixed id and never
  touching a row that already exists; following the `CommonLangSeeder` precedent for placement and
  failure policy (log and continue per row, never crash the boot).
- **D12**: Every module excludes the same seven operations (`count`, `getRaw`, `max`, `min`, `sum`,
  `updateAndIncrement`, `upsert`) — the panel uses `paginate`, and the Query DSL's `aggregation`
  block covers reporting.

## Dependencies

### Uses (imports from)

- `@bridges/iam/bounded-context/ports` — generated `biller.seeder.ts` registers the bounded context
  row in IAM.
- `@bridges/iam/permission/ports` — generated `biller.seeder.ts` seeds one permission per module and
  operation. Assigning those permissions to a role is a manual step in the IAM panel — the platform
  does not seed role assignments.

### Used by (potential consumers)

- None yet. `biller` is additive and self-contained; no other bounded context references it. Later
  changes (import, billing, invoicing, remittance) build directly on these six aggregates.

## Technical Notes

- No aggregate declares `isI18n` or `i18nStrategy` — the product is single-language on the data
  side. Panel labels live in `frontend/public/i18n/biller/{es,en}.json`, generated from the schema
  and hand-translated into Spanish; they are independent of any data-translation mechanism.
- No multi-tenancy: `hasTenant: false` on every module, matching the PoC's single-installation
  scope.
- `tariff.code` is `index: unique` — a plan has one identity. Two tariffs cannot share a code.
- `service.deviceCode` and `charge`'s absence of an `invoiceId` are deliberate hidden-relationship
  exceptions, each justified in design.md (D3, D7) — do not add a foreign key to either without
  re-reading the rationale first.
