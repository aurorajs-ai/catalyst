## Why

Bip&Drive (a Spanish toll-tag operator) is evaluating Aurora Catalyst against its current
platform by way of a proof of concept that reproduces its monthly invoicing cycle. In
production the customer, device, tariff and promotion masters live in the CRM: the biller does
not decide fees or promotions, it invoices what the CRM tells it. The PoC therefore needs a
"simulated CRM face" inside the panel before anything can be invoiced — without master data
there is no cycle to run, no invoice to render and no import target to map onto.

This change is the first of four. It creates the `biller` bounded context with its seven
aggregates and the generated CRM panel over them. The Excel import, the BullMQ billing engine,
the invoice rendering/PDF, the SEPA remittance and the execution panel are later changes; the
fields that exist here only to serve them are called out as such.

## What Changes

- **New bounded context `biller`** under `blueprint/biller/`, with `CONTEXT.md` and seven
  `*.aurora.yaml` aggregates: `customer`, `device`, `transit`, `service`, `tariff`,
  `promotion`, `charge`.
- **Generated backend surface** for the seven modules (`@api/biller/`, `@app/biller/`):
  handlers, services, repositories, Drizzle schemas, DTOs, GraphQL SDL, `biller.module.ts`,
  `biller.seed.ts` (bounded context + per-module permissions) and `biller.seeder.ts`.
- **Generated Drizzle migration** for the seven new tables.
- **Generated frontend CRM face** (`frontend/src/app/domains/admin/apps/biller/`): list and
  detail screens per module, routes, navigation entries, icon providers and the i18n key files
  `frontend/public/i18n/biller/{es,en}.json`. The Spanish values are the labels the product
  shows ("Cliente", "Dispositivo", "Tarifa", "Promoción", "Cargo puntual", …).
- **One hand-written piece of code**: `BillerTariffSeeder`, a boot-time seeder that creates each
  default tariff the table is still missing, deciding row by row on its fixed id (PRD §3.3,
  §8.4), plus its unit test. Everything else in this change is `catalyst generate` output.
- **Manual post-generation step**: the generated `biller.*` permissions are assigned to the
  demo role by hand in the IAM panel (project convention; no platform exception is requested).
- Explicitly **out of scope here**: Excel import, billing engine and BullMQ pipeline, invoice
  rendering/PDF, SEPA `pain.008` remittance, execution panel and `docker-compose`.

## Capabilities

### New Capabilities

- `biller-master-data`: the seven aggregates of the `biller` bounded context — their fields,
  types, keys, relationships and the invariants later changes depend on (annual-fee
  anniversary, promotion validity window, transit amounts stored as delivered, default tariffs
  seeded when missing).
- `biller-crm-panel`: what the generated CRM face must let the operator do — create and edit
  customers and devices, assign tariff and promotions, switch fee mode, issue one-off charges,
  toggle the simulated-failure switch, and edit the tariff and promotion masters.

### Modified Capabilities

None. No existing capability's requirements change: the `biller` bounded context is additive
and reuses the platform's existing IAM seeding, permission and navigation mechanisms without
altering them.

## Business rules affected

The catalog was consulted through `blueprint/business-rules-index.json` (80 rules, 69 active).
`biller` is a new bounded context, so it has no rules. Pass-of-grace over the bounded contexts
this change plausibly touches — `iam` (permission and bounded-context seeding), `common`
(languages / i18n), `tools` (runtime configuration), plus `o-auth`, `hub` and `dashboard`
reviewed and found unrelated:

- `BR-IAM-USER-001` — **mantiene**. Sensitive `IamUser` fields are masked on every read. It is
  the precedent weighed for `customer.iban` (see `design.md`, D4) and is not modified: the rule
  governs `IamUser`, not `BillerCustomer`.
- `BR-IAM-USER-002` — **mantiene**. Masked properties are not referenceable from `where`,
  `order` or `aggregation`. Same reasoning: consulted for the IBAN decision, left untouched.
- `BR-IAM-ACCOUNT-001` — **mantiene**. `dPermissions` is recalculated on every token issuance,
  so the new `biller.*` permissions reach a session through the existing mechanism once
  assigned to a role. Nothing in this change alters that recalculation.
- `BR-COMMON-LANG-002` — **mantiene**. `environment.lang` governs the installation's languages
  at build time. This change adds no language: it ships `biller/{es,en}.json` for the languages
  already active.

No contradiction was found, so no resolution had to be escalated.

### Nuevas

- BR-BILLER en `biller/device` — El aniversario de la cuota anual de un dispositivo es su
  `deliveredAt`, no su fecha de creación ni el alta del cliente.
- BR-BILLER en `biller/promotion` — La ventana de vigencia de una promoción es
  `[startsAt, endsAt]` con `endsAt` nulo interpretado como vigencia abierta.
- BR-BILLER en `biller/transit` — Los importes de un tránsito llegan valorados por la
  concesionaria y el facturador los agrega sin recalcularlos.
- BR-BILLER en `biller/tariff` — El maestro de tarifas se siembra únicamente cuando la tabla
  está vacía; a partir de ahí la base de datos es la única fuente de verdad.
- BR-BILLER en `biller/customer` — `isBillingFailureSimulated` es una utilidad de demo sin
  equivalente en producción y se rotula visiblemente como tal.

These are declared here and crystallized after `/opsx:archive` via `/business-rules:promote`.

## Harness rules applicable

Governing rules resolved from `blueprint/harness-rules-index.json` (`byPath` over
`blueprint/biller/**`, `backend/src/@app/biller/**`, `backend/src/@api/biller/**`,
`frontend/src/app/domains/admin/apps/biller/**`; `byKeyword` over generated code, dev mode,
shadow module, ports). Only `active` rules are listed — `HR-BARRELS-001` is `derogated` and is
superseded by `HR-BARRELS-003`.

- `HR-CODEGEN-001` (blocking) — **COMPLY**. Every `@aurora-catalyst-generated` file is treated
  as editable and reconciled through `.origin` when a regen diverges; no generated file is
  copied into a parallel hand-written one.
- `HR-MODULES-001` (blocking) — **COMPLY**. The BC has a single composition root,
  `@api/biller/biller.module.ts`, emitted by the generator. `BillerTariffSeeder` is registered
  as a provider inside it (the `CommonLangSeeder` precedent in `@api/common/common.module.ts`),
  never in a shadow module.
- `HR-MODES-001` (informational) — **COMPLY**. Solution mode. Intent is expressed in
  `blueprint/biller/*.aurora.yaml` and generated; `packages/cli/` and the generation contract are
  not touched.
- `HR-BARRELS-003` (informational) — **COMPLY**. `BillerTariffSeeder` is exported through
  `@app/biller/shared` and imported by barrel from `biller.module.ts`, not by deep path.
- `HR-BARRELS-002` (blocking) — **COMPLY**. No `@bridges/` module barrel is added or changed,
  so its contracts-vs-adapters split is untouched.
- `HR-PERSISTENCE-001` (blocking) — **COMPLY**. No hand-written update handler is written here;
  the `Obj.diffAtomic` delta lives in generated update handlers.
- `HR-FLOWS-001` (blocking) — **COMPLY**. No hand-written protocol flow is added: all seven
  modules are Catalyst aggregates with the standard CRUD surface.
- `HR-ACL-001` (blocking) — **COMPLY**. The seeder consumes the canonical
  `BillerCreateTariffInput` from `@api/graphql`; no local interface duplicating an aggregate
  shape and no `as unknown as` double cast.
- `HR-BRIDGES-001` (blocking) — **COMPLY**. The only cross-BC dependency is the generated
  seeder consuming the existing IAM ports (`@bridges/iam/bounded-context/ports`,
  `@bridges/iam/permission/ports`). Nothing new is placed under `@app/biller/` that reaches
  into another BC.

No rule is violated, so no halt was required.

## Impact

| Area | Effect |
| --- | --- |
| `blueprint/biller/` | New: `CONTEXT.md` + 7 `*.aurora.yaml` + `.locks/` (generator-owned) |
| `backend/src/@api/biller/`, `backend/src/@app/biller/` | New generated modules, seed and seeder |
| `backend/src/app.module.ts` | Generator patches in `BillerModule` |
| `backend/src/database/drizzle/` | One new generated migration (7 tables) |
| `frontend/src/app/domains/admin/apps/biller/` | New generated bounded context (list + detail per module) |
| `frontend/src/app/domains/admin/{navigation-data,routes}.ts`, `sidebar/nav-main.ts` | Generator patches in the new BC |
| `frontend/public/i18n/biller/{es,en}.json`, `navigation/{es,en}.json` | New keys; Spanish values hand-translated |
| IAM data | New bounded context row + `biller.*` permissions (seeded); role assignment is manual |
| Dependencies | None added. No new package, no new runtime service |
| Security surface | **Untouched.** No guard, no `@Auth` wiring beyond the generated per-permission decorators, no secret, no new public endpoint, no upload, no raw query, no crypto/session handling |
