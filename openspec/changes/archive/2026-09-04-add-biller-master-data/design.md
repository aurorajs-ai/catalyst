## Context

See `proposal.md` — Why. Design-level constraints that shape everything below:

- **Solution mode.** Intent is expressed in `blueprint/biller/*.aurora.yaml` and materialized by
  `catalyst generate`. `packages/cli/` and the generation contract are out of bounds
  (`HR-MODES-001`); if something cannot be expressed in the schema, it is a schema gap to report,
  not code to hand-write.
- **The CRM is the source of truth.** In production the biller receives customers, devices,
  tariffs, promotions and one-off charges from the CRM. The PoC replicates that face inside the
  panel, which is why master-data editing screens exist at all.
- **This change models; later changes compute.** The import change maps the delivered Excel onto
  these tables, the billing change runs the monthly cycle, the invoicing change renders the
  document. Several properties exist here only to serve them; each is marked below.
- **Aggregate-level platform switches already have project conventions**: `hasOAuth: true`
  everywhere, `hasTenant: false` outside genuinely multi-tenant modules, `hasAuditing` true for
  business masters and false for high-volume technical/log tables.
- **The auditing runner is disabled project-wide.** `backend/src/@aurora/shared.module.ts` binds
  `AuditingRunner` to `AuditingRunnerDisabledImplementationService`, so `hasAuditing: true`
  produces no trail today. It is still a declaration of intent that costs nothing and becomes
  live the day the runner is bound.

## Goals / Non-Goals

**Goals:**

- One coherent data model for the seven aggregates, with the field names, types, keys and
  relationships the import and billing changes can build on without a schema rewrite.
- A generated CRM face over that model that an operator can drive live during a demonstration.
- The Excel → field mapping recorded once, here, so the import change maps rather than
  re-derives it.
- The invariants later changes depend on written down as spec requirements, not folklore.

**Non-Goals:**

- Any calculation. No fee accrual, no proration, no promotion resolution, no VAT, no invoice
  numbering. The model must be able to *hold* the inputs and outputs of those rules; it computes
  nothing.
- The invoice aggregate. Nothing here points at an invoice, because the invoice does not exist
  yet (see D7).
- Runtime parameterization of business rules (see D13).
- Excel parsing, BullMQ, PDF, SEPA, execution panel, `docker-compose`.

## Decisions

### D1 — Everything expressible in YAML is generated; exactly one file is hand-written

The seven aggregates are standard Catalyst aggregates: identity, scalar properties, enums,
many-to-one relationships and navigation collections. All of it is schema-expressible, so all of
it is generated — backend modules, Drizzle schemas, DTOs, GraphQL SDL, seed and seeder, frontend
list and detail screens, routes, navigation, icon providers, i18n key files.

The single exception is `BillerTariffSeeder` (D11): creating each missing default tariff, row by
row on its fixed id, is a boot-time behaviour, not a schema property, and the generated
`biller.seeder.ts` only seeds the IAM bounded context and permissions.

*Alternative considered:* hand-writing the aggregates for "control". Rejected — it forfeits
regeneration, `.origin` reconciliation and the whole value proposition, and it is what
`HR-MODES-001` and `HR-CODEGEN-001` exist to prevent.

### D2 — A promotion points at the device; the device does not point at a promotion

`promotion.deviceId` is a `many-to-one` to `device`. The device carries no `promotionId`.

The delivered data forces this: 11 promotion rows, `code` repeated across rows (O392 twice, O384
twice), each row carrying **its own validity window** for **its own device**. A device may
therefore accumulate several promotions whose windows overlap, and the same commercial promotion
exists as several rows.

*Alternatives considered:*

- `device.promotionId` (one promotion per device) — contradicts the data: it can hold neither
  two promotions on one device nor a per-device validity window.
- `many-to-many` with a pivot — a promotion row already belongs to exactly one device and holds
  that device's window, so there is no shared promotion entity to link. A pivot would add a table
  whose only column pair duplicates the FK we already have.

Consequence for later changes: "which promotion applies to this device on date X" is a query
over `promotion` filtered by `deviceId`, `isActive` and the window — and when more than one
matches, the choice is the billing engine's rule (PRD default: the largest discount, and
parameterizable), never a model constraint. The spec says this explicitly so the engine change
does not read the multiplicity as a data defect.

### D3 — `service.deviceCode` is free text with no foreign key

The source `pan` column of `Anticipos_Transacciones` may be empty (app-only customer, no device)
or may name a device absent from the `Panes` sheet (PRD §8.2). A foreign key would make the
import reject rows that the client considers valid, and the referential integrity would be a
promise the data cannot keep. The service is linked to its **customer** by FK — that link is
always present and is the one invoicing needs.

Cost, accepted: promotion-of-service resolution (a `SERVICE`-scoped promotion bound to a device
applies to services whose `pan` is that device) becomes a text comparison against `device.code`
instead of a join. Cheap at PoC volume, and documented here so the billing change does not
"fix" it by adding the FK.

### D4 — `customer.iban` is a plain `varchar`, deliberately not `type: secret`

The platform offers `type: secret`, which masks the value to `undefined` on **every** read path
and makes the property unreferenceable from `where` / `order` / `aggregation`
(`masked-property-query-guard`; the `o-auth` access/refresh tokens are the reference use).

That is the wrong tool here. The invoice header must print the IBAN masked **except its last
four digits** (PRD §4b.2: `********************7491`), and the SEPA remittance needs the full
value. A `secret` property returns nothing to the application layer, so both would require a
server-side exemption at a named call site — a security-surface change for a field the operator
types into a form in the first place.

Decision: plain `varchar(36)`, with masking performed at render time by the invoicing change.

*Trade-off, stated plainly:* the IBAN is returned in full to any client holding
`biller.customer.get` — **and, because every generated fragment that reads a `device`, `transit`,
`service` or `charge` expands its related `customer` in full (the platform's standard nested-read
behaviour, not something this change opts into), the same value is equally readable by any holder
of `biller.device.get`, `biller.transit.get`, `biller.service.get` or `biller.charge.get`.** The
blast radius is therefore all five read permissions, not the customer module alone. That is
acceptable for an anonymized-data proof of concept and it is **not** a pattern to carry into
production, where the right shape is a masked read plus an explicit, reviewed server-side
exemption for the remittance job — exactly the shape `BR-IAM-USER-001` / `BR-IAM-USER-002` already
impose on `IamUser`. Those two rules govern `IamUser`, not `BillerCustomer`, so nothing is
derogated; they are the precedent that says what production would need.

### D5 — Fixed-point money and rates: `decimal [12, 2]` and `decimal [5, 4]`

Every monetary property (`amount`, `baseAmount`, `discountAmount`, `netAmount`, `grossAmount`,
`feeAmount`, `ruleValue`) is `type: decimal` with `decimals: [12, 2]`; `transit.taxRate` is
`decimal` with `decimals: [5, 4]`. This matches the PRD's `numeric(12,2)` / `numeric(5,4)` and
the schema convention "never `float` for money".

Note on `ruleValue`: the same column carries a percentage (`30`) and a fixed amount (`5.00`)
depending on `ruleType`. `[12, 2]` holds both. A percentage with more than two decimals is not a
case the pilot has.

### D6 — Platform switches per aggregate

| Aggregate | `hasAuditing` | `hasTenant` | Data i18n | Why |
| --- | --- | --- | --- | --- |
| `customer` | `true` | `false` | none | Business master; who changed a fee mode or an IBAN matters |
| `device` | `true` | `false` | none | Business master; subscription lifecycle |
| `tariff` | `true` | `false` | none | Business master, edited live in the demo |
| `promotion` | `true` | `false` | none | Business master |
| `charge` | `true` | `false` | none | Business master, issued by an operator |
| `transit` | `false` | `false` | none | High-volume imported records (436 per load), wiped and reloaded wholesale — the `o-auth` token / `queue-manager` precedent |
| `service` | `false` | `false` | none | Same, 124 per load |

`hasTenant: false` everywhere: the PoC is a single installation for a single operator, and the
project convention reserves tenant scoping for genuinely multi-tenant aggregates (2 of 77
existing modules).

**No data i18n.** The product is single-language on the data side (PRD §1.2 excludes
multi-language), so no property declares `isI18n` and no `i18nStrategy` is set. This does not
mean the panel is monolingual: **labels do not live in the YAML at all**. The generator emits
`frontend/public/i18n/biller/{es,en}.json`, keyed per module and property, and the Spanish values
are the labels the product shows ("Cliente", "Dispositivo", "Tarifa", "Promoción", "Cargo
puntual", …). The English file stays as the fallback language. So "identifiers in English, labels
in Spanish" is satisfied by translating the generated `es.json`, not by a YAML label mechanism.
The navigation section key goes into `frontend/public/i18n/navigation/{es,en}.json` (`Biller` →
`Facturador`); note `Billing` → `Facturación` already exists there for an unrelated section and
must not be reused.

### D7 — A charge records `billedAt`, not `invoiceId`

The charge needs a way for the later billing engine to mark it consumed. Chosen: a nullable
`billedAt` (`dateTime`, `readonly: true`) — null while pending, set when a run takes the charge
into an invoice.

*Alternative considered:* `invoiceId` as a `type: id` with no `relationship` block. Rejected for
two reasons. It is a foreign aggregate reference with no relationship — the very "hidden
relationship" the schema conventions call a defect (no FK integrity, no Query DSL traversal, no
reporting join). And it would point at an aggregate that **does not exist yet**: the invoice
arrives with the billing change, so today the column could only ever hold a dangling value.

When the invoice aggregate lands, the billing change adds a real `many-to-one` to it. `billedAt`
remains useful on its own (it answers "is this charge pending?" without a join) and the two
coexist without contradiction.

`readonly: true` is what keeps a client from forging the marker: the property is absent from
create/update inputs and the backend's `sanitizeRecord` rejects a payload that carries it, naming
the field. It is safe alongside `nullable: true` — there is no NOT NULL column for nothing to
fill.

### D8 — `transit.businessLine` is a two-value enum, not the source's `smallint`

The dataset carries `id_linea_negocio_transaccion = 1` (highway) in every row, and the
pay-per-use fee rule keys off exactly that: a monthly fee is due only in a month with at least
one **highway** transit (PRD §4.1 M-2). Modelling the column as `smallint` would force the
billing engine to compare a magic number; modelling every business line the operator might have
would be inventing a taxonomy we have not been given.

`enum [HIGHWAY, OTHER]` with `defaultValue: HIGHWAY` expresses exactly the distinction the rule
needs and nothing more. The import maps `1 → HIGHWAY` and anything else to `OTHER`. Recorded as
assumption A2.

### D9 — Naming: English identifiers, conventions win over source-field fidelity

Identifiers are English (`customer`, `device`, `transit`, `service`, `tariff`, `promotion`,
`charge`) while the source columns are Spanish; the mapping table below is the bridge. Three
names deserve their rationale:

- `isBillingFailureSimulated` (PRD `clientes.simular_fallo`) — the boolean naming convention
  requires an `is*` / `has*` / `can*` prefix. `simulateBillingFailure` reads as a command, not a
  flag.
- `ruleType` / `ruleValue` (PRD `regla` / `valor`) — `rule` alone collides conceptually with
  Postgres' legacy `RULE` object and reads ambiguously next to `ruleValue`; the pair is
  self-documenting. Bare `value` is the kind of name that tells a future reader nothing.
- `serviceType`, `eventType`, `feeMode` — `type` alone exists elsewhere in the codebase and would
  be acceptable, but these three sit next to other enums in the same form and the qualified name
  removes the ambiguity for free.

`entry` and `route` (transit) keep the invoice-detail vocabulary of the source
(`Entrada_Transito`, `Recorrido_Transaccion`).

### D10 — Navigation collections carry no widget

The inverse `one-to-many` properties (`customer.devices`, `customer.transits`,
`customer.services`, `customer.charges`, `device.transits`, `device.promotions`,
`tariff.devices`) are declared `type: relationship` with no `widget`, i.e. navigation only.

`widget.type: grid-elements-manager` (embedded child editing inside the parent form) would
require `front.embedSupport: true` on every child module and generate an embed surface nobody in
this change uses — devices, promotions and charges are each managed from their own screen. Seven
of the thirteen existing `one-to-many` declarations in the project are equally widget-less, so
this is the established shape, not a shortcut.

### D11 — The tariff seeder: the one hand-written piece

**Behaviour.** At `OnApplicationBootstrap`, read the tariff table, then decide per default —
against its fixed id — whether it already exists; create only the defaults that are still
missing. From the first row a default occupies onward the database is the only source of truth
for that row (PRD §3.3, §8.4) — an operator's live edit during a demo must survive a restart, and
the seeder never overwrites or re-creates a default that already exists. A table that
holds only one default (a previous boot partially seeded it, or an operator deleted one) is
self-healed: the missing default is created on the next boot, the existing one is left untouched,
and any other row present (custom or otherwise) never blocks this.

**Placement**, following the `CommonLangSeeder` precedent verbatim:

- `backend/src/@app/biller/shared/services/biller-tariff.seeder.ts`, exported through
  `@app/biller/shared` (both barrels: `shared/index.ts` and `shared/services/index.ts`), imported
  by barrel — never by deep path (`HR-BARRELS-003`).
- Registered as a provider in the generated `@api/biller/biller.module.ts`, next to
  `BillerSeeder`, with a `// manually maintained, re-apply after regen` comment stating why it is
  there. Editing the generated module in place is the convention (`HR-MODULES-001`); a parallel
  module is the antipattern.
- Defaults live in a plain constant beside the seeder (`biller-tariff.seed.ts`-style), not in a
  JSON file read at runtime: the PRD's `config/tarifas.json` is a container-mount convenience
  the PoC does not need, and a TypeScript constant is type-checked and diffable.

**Mechanism.** Inject the generated `BillerGetTariffsHandler` and `BillerCreateTariffHandler`. A
single `get` call reads every existing tariff up front — not `count`, which is excluded from the
generated surface (D12) — and presence is then decided per default by matching its **fixed
UUID** against the ids returned, keeping the boot at one query regardless of how many defaults
already exist. A re-created database reproduces the same ids and any later reference stays
stable.

**Failure policy.** Seeding must never take the boot down: errors are logged and the boot
continues (the `CommonLangSeeder` policy). A missing tariff is a demo inconvenience; a dead boot
is a broken environment.

**Default values.** Annual `120.00 €`, pay-per-use `2.00 €/month` — the E2E plan's values. The
client's real invoice shows `15,00 €/month` of "Cuota de Servicio"; that figure is set from the
panel during the demonstration (assumption A1), which is precisely why the seed must not fight
the database.

**Test strategy and runner.** TDD, red first: `biller-tariff.seeder.spec.ts` co-located, a Jest
`TestingModule` with both handlers mocked, covering (a) empty table → one create per default,
(b) a table holding only one default → exactly one create, for the missing default, (c) every
default already present, even alongside a custom row → zero creates, (d) a throwing `get` or
`create` handler → boot survives and the failure is logged. Runner:

```bash
pnpm --filter aurora-back test tariff.seeder.spec
```

**Gotcha, measured in this repo:** Jest matches a positional pattern against the **full path**, and
this worktree's path contains `feat+biller-master-data`. A pattern like `biller` therefore matches
the entire backend suite. Scope on `tariff.seeder.spec`, never on `biller`.

### D12 — Excluded operations

Every aggregate declares the same `excludedOperations`: `count`, `getRaw`, `max`, `min`, `sum`,
`updateAndIncrement`, `upsert`. Rationale: the panel uses `paginate` for lists and never calls the
scalar aggregation operations, and the Query DSL's `aggregation` block covers reporting needs.
This is the `production-order-header` precedent, trimmed to keep what this change needs. It does
**not** reduce the permissions an operator has to assign: the generated seed emits the fixed
six-verb permission set regardless of `excludedOperations` (tracked as a deferred generator
follow-up).

Kept deliberately: `create` **and `createBatch`** (the import change loads 436 transits and 124
services in bulk), `delete` and `deleteById` (the import wipes domain data before reloading),
`update` and `updateById`, `find`, `findById`, `get`, `paginate`.

### D13 — Runtime business parameters are not in this change

Proration base (monthly vs daily), VAT rounding (per line vs per total), payment-due days,
promotion-overlap resolution and the invoice-number format are all "parameterizable in the demo"
per the PRD, and all of them are inputs to calculations that do not exist yet. They belong in the
`tools` key-value store (seeded at boot with `value: null` through `TOOLS_KEY_VALUE_SEEDER`, the
`business-partner-portal` pattern), declared by the change that first reads them. Adding the keys
now would ship configuration nothing consumes.

### D14 — Frontend presentation metadata

| Module | Icon | `detailMode` | `dialogWidth` | `displayField` | `gender` |
| --- | --- | --- | --- | --- | --- |
| `customer` | `lucideUsers` | `view` | — | `{code} - {name} {surname}` | masculine |
| `device` | `lucideNfc` | `view` | — | `{code} - {serialNumber}` | masculine |
| `transit` | `lucideRoute` | `view` | — | `externalId` | masculine |
| `service` | `lucideSquareParking` | `view` | — | `requestId` | masculine |
| `tariff` | `lucideBadgeEuro` | `dialog` | `md` | `name` | feminine |
| `promotion` | `lucidePercent` | `dialog` | `lg` | `code` | feminine |
| `charge` | `lucideReceipt` | `dialog` | `md` | `concept` | masculine |

`view` (full-route screen) for the four field-dense modules; `dialog` for the three short forms,
sized up front rather than after the dialog feels cramped. `gender` drives the Spanish
grammatical agreement in generated copy — "la tarifa" / "el dispositivo". Every icon name was
verified to exist in the installed `@ng-icons/lucide`.

### D15 — What is generated, what is patched, what is hand-written

| Artifact | Origin |
| --- | --- |
| `@api/biller/**`, `@app/biller/**` (handlers, services, repositories, Drizzle schemas, DTOs, GraphQL SDL, barrels) | generated |
| `@api/biller/biller.module.ts` | generated, then patched by hand with the seeder provider |
| `@app/biller/biller.seed.ts`, `@api/biller/biller.seeder.ts` | generated (bounded context + permissions) |
| `@app/biller/shared/services/biller-tariff.seeder.ts` + its spec + defaults constant | **hand-written** |
| `backend/src/app.module.ts` | patched by the generator |
| Drizzle migration | generated by `pnpm db:generate` |
| `frontend/.../apps/biller/**` (list, detail, columns, graphql, configs, resolvers, routes, navigation, icons) | generated |
| `domains/admin/{navigation-data,routes}.ts`, `sidebar/nav-main.ts` | patched by the generator |
| `frontend/public/i18n/biller/{es,en}.json` | generated keys, Spanish values hand-translated |
| `frontend/public/i18n/navigation/{es,en}.json` | one key added by hand |

Two of those are patched **without** a `@aurora-catalyst-generated` header and **without** an
`.origin` on divergence — `biller.seed.ts` and the frontend navigation/icon aggregators are
bounded-context-scoped, so regenerating one module rewrites them from a partial view. They are
reviewed in `git status` after every regen (see Risks).

### D16 — Excel → field mapping (for the import change)

Source: the delivered `Excel_datos_anonimizado_avvale.xlsx`, contract in PRD §8.2. Columns not
listed here are ignored (system-of-origin audit columns, ~55 in `Transacciones`). Column names are
compared exactly after trimming; the literal string `NULL` is a null.

**`Cliente` → `customer`** (7 rows)

| Field | Source column |
| --- | --- |
| `code` | `id_cliente` (`C1`..`C7`) |
| `name` | `Nombre_Cliente` |
| `surname` | `Apellidos_Cliente` |
| `taxId` | `NIF_CIF_Cliente` |
| `address` | `Direccion_Cliente` |
| `postalCode` | `Codigo_Postal_Cliente` |
| `city` | `Poblacion_Cliente` |
| `country` | *(not in the file)* — defaulted at import (assumption A3) |
| `iban` | `Iban_BD_Cliente` |
| `billingCycle` | `Ciclo_Facturacion_Cliente` (`C01` for every row) |
| `status` | `id_estado_cliente` (numeric → `ACTIVE` / `INACTIVE`, assumption A4) |
| `registeredAt` | `Fecha_Alta_Cliente` |
| `deregisteredAt` | `Fecha_Baja_Cliente` |
| `email` | `Email_Cliente` |
| `isBillingFailureSimulated` | *(not in the file)* — `false` for every row on import |

**`Panes` → `device`** (18 rows)

| Field | Source column |
| --- | --- |
| `code` | `id_obe_PAN` (`A1`..`A18`) |
| `customerId` | `id_cliente` → resolved against `customer.code` |
| `feeMode` | `id_tipo_pago_obe_PAN` (`1` → `ANNUAL`, `0` → `PAY_PER_USE`, assumption A5) |
| `serialNumber` | `Numero_Serie_PAN` (the PAN printed on the invoice) |
| `licensePlate` | `Matricula_PAN` (nullable) |
| `status` | `id_estado_PAN` (`1` → `ACTIVE`, `0` → `INACTIVE`) |
| `deliveredAt` | `Fecha_Entrega_PAN` — **the annual-fee anniversary** |
| `deregisteredAt` | `Fecha_Baja_PAN` (nullable) |
| `payPerUseFrom` | `Fecha_Inicio_PxU` |
| `payPerUseTo` | `Fecha_Fin_PxU` (nullable) |
| `tariffId` | *(not in the file)* — assigned from the CRM face |
| — | `PxU_Activo` ignored: null in every row, carries no information |

**`Transacciones` → `transit`** (436 rows)

| Field | Source column |
| --- | --- |
| `externalId` | `id_transaccion` (right-padded in the file → trim before comparing) |
| `deviceId` | `id_obe_PAN` → resolved against `device.code` |
| `customerId` | `cod_cliente` → resolved against `customer.code` |
| `eventType` | `id_tipo_evento_transaccion` (`1` → `CHARGE`, `3` → `CREDIT`) |
| `businessLine` | `id_linea_negocio_transaccion` (`1` → `HIGHWAY`, else `OTHER`, D8) |
| `occurredAt` | `Fecha_Transaccion` |
| `description` | `Descripcion_Transaccion` |
| `baseAmount` | `Importe_Base_Transaccion` |
| `discountAmount` | `Importe_Del_Descuento_Transaccion` |
| `taxRate` | `Tasa_Impuesto_Transaccion` |
| `netAmount` | `Importe_Sin_Impuesto_Transaccion` |
| `grossAmount` | `Importe_Con_Impuesto_Transaccion` |
| `entry` | `Entrada_Transito` |
| `route` | `Recorrido_Transaccion` |
| — | `id_tipo_transaccion`, `Mes_factura`, `id_factura_transaccion` ignored: the origin's billing state is deliberately discarded so every transit loads as pending (PRD §8.4) |

**`Anticipos_Transacciones` → `service`** (124 rows)

| Field | Source column |
| --- | --- |
| `requestId` | `req_id` |
| `customerId` | `cod_cliente` → resolved against `customer.code` |
| `deviceCode` | `pan` — kept as text, no FK (D3) |
| `serviceType` | `tipo_servicio` (`ORA` / `EESS` / `REST`) |
| `occurredAt` | `fecha` (`AAAAMMDD`) + `hora` (`HHMM`) combined into one instant |
| `amount` | `importe_servicio` |
| `discountAmount` | `importe_descuento` |

**`Promociones` + `PromocionAgregador` → `promotion`** (11 rows / 9 descriptions)

| Field | Source column |
| --- | --- |
| `code` | `producto_id_promocion_PAN` (trim: `'O4  '` → `'O4'`) — not unique |
| `deviceId` | `id_obe_PAN` → resolved against `device.code` |
| `description` | `PromocionAgregador.BYD_DescriptionTxt__c`, joined on `BYD_GroupingCodeTxt__c`; empty when there is no match (e.g. `O309`, `O4`). `Descripcion_Particular_Promocion_PAN` is not used |
| `startsAt` | `Fecha_Inicio_Promocion_PAN` |
| `endsAt` | `Fecha_Fin_Promocion_PAN`, with `2099-12-31` → null ("no end") |
| `isActive` | `Indicador_Promocion_Activa_PAN` |
| `scope`, `ruleType`, `ruleValue` | *(not in the file)* — defaults applied per code by the import change (PRD §3.3: `O387` −30 % fee, `O384` second device free, `O392` force pay-per-use, `O413` fee free first year, `O327` −30 % services); everything else `scope: DEVICE`, `ruleType: PERCENTAGE`, `ruleValue: 0` until edited in the panel |

**`tariff`** — no source sheet. Default tariffs are seeded when missing (D11); an import never touches it.

**`charge`** — no source sheet. Issued from the CRM face (PRD CN-6).

### D17 — Migration

`pnpm db:generate` diffs the new `*.schema.ts` files against the last snapshot and emits one
migration for the seven tables; it is applied at boot by the migrations runner. Two known traps
for the reviewer: drizzle-kit can emit index names that Postgres cannot accept, and a hand-edited
`migration.sql` without a regenerated snapshot desynchronizes the journal permanently. Read the
migration before it is applied and never hand-edit it — regenerate. The rename-hint flow does not
apply here: every table is new.

### D18 — Assumptions carried forward

Five assumptions are baked into the model. Each is a decision taken now so the change can be
built, with the evidence that supports it; none blocks this change, and each is confirmable
later without a schema rewrite.

| # | Assumption | Evidence / basis | If it turns out wrong |
| --- | --- | --- | --- |
| A1 | Default tariffs are annual `120.00 €` and pay-per-use `2.00 €/month` | The E2E plan's values; the client's real invoice shows `15,00 €/month` (PRD §10.1) | Change the amount in the panel — the seed never overwrites the database (D11) |
| A2 | `businessLine` needs only `HIGHWAY` vs `OTHER` | Every delivered row is `id_linea_negocio = 1`; the pay-per-use rule only asks "was there a highway transit" (PRD §4.1 M-2) | Add enum options; the import mapping absorbs the new codes |
| A3 | The customer's country is not in the file and is defaulted at import | `Cliente` has no country column in the §8.2 contract, although PRD §3.2 lists `pais` as an invoice-header field | The import fills it from a new column; the property already exists |
| A4 | `id_estado_cliente` / `id_estado_PAN` map onto `ACTIVE` / `INACTIVE` only | The delivered extract carries `0` and `1`; PRD §3.2 marks `id_estado_PAN` as "to validate" | Add enum options; no relationship or key changes |
| A5 | `id_tipo_pago_obe_PAN = 1` → `ANNUAL`, `= 0` → `PAY_PER_USE` | PRD §4.1 and §10.6: 14 of 18 devices are `1`, and device A12 carries the "switch to pay-per-use" promotion with `id_tipo_pago = 0` | Invert the mapping in the import; the model is unaffected |

## Risks / Trade-offs

- **A regen of one module rewrites the bounded-context-scoped files from a partial view.**
  `biller.seed.ts`, `biller.navigation.ts` and `biller-icons.providers.ts` belong to the whole BC
  but are protected by no per-module lock: no `.origin`, no warning. Measured consequence
  elsewhere: a duplicated permissions block killed the boot with Postgres `21000`, and a
  deliberately deleted navigation entry came back. → Generate the seven modules in one session,
  then read `git diff` over those three files before anything else, checking specifically for
  duplicated permission names inside the `permissions` array.
- **`catalyst` on PATH runs `packages/cli/dist`, which can be older than `src`.** A stale `dist`
  silently reverts recent generator features. → `pnpm cli:build` before each generate session,
  every time. "dist exists" is not "dist is current".
- **A regen that aborts mid-emission leaves silent gaps**, and a clean `git status` is not
  evidence of completeness. → After generating, verify per module that the expected files exist
  rather than trusting the exit line.
- **`--force` is required to propagate a later YAML edit** to any file already touched, and it
  turns every diverged file into an `.origin` pair to reconcile one by one, hunk by hunk (never
  `accept` over a directory). → Budget for the triage; get the schema right before the first
  generate to keep the first pass `.origin`-free.
- **The IBAN is readable in full by any holder of a `biller.<module>.get` permission for
  customer, device, transit, service or charge** (D4), because those modules' generated
  fragments expand the related `customer` in full. → Accepted for anonymized PoC data; the
  production shape is written down in D4 so it is not silently inherited, and a platform-level
  mitigation is tracked as a deferred follow-up.
- **`transit` and `service` carry no audit trail** (D6). → Deliberate: they are wiped and
  reloaded wholesale by the import; the import log is their trail.
- **Jest positional patterns match this worktree's path**, which contains the word `biller`
  (D11). → Scope test runs on the file name, not the BC name.
- **The frontend's `tsc --noEmit` compiles zero files here** — it is a false green. → Verify the
  frontend with `pnpm --filter aurora-front build`, and do not pipe the command through `tail`,
  which masks the exit code.
- **Seven modules of permissions have to be assigned to a role by hand** before anything is
  visible in the panel. → An explicit task, not a footnote; a reviewer finding "empty panel"
  should check this first.

## Migration Plan

Additive only: seven new tables, one new IAM bounded-context row with its permissions, one new
frontend bounded context. Nothing existing is altered, so there is no data migration and no
compatibility window.

Rollback: revert the branch and drop the seven `biller_*` tables. The migration is not applied to
any shared environment before the change is merged, and no other bounded context references
`biller`.

## Open Questions

These are inputs to calculations that do not exist yet, so none of them changes this change's
model, specs or tasks. They are recorded as PRD assumptions pending client confirmation and are
resolved by the changes that first read them.

- The real fee amounts (annual and monthly pay-per-use). The panel sets them; the seed only
  provides a starting point (A1).
- The rule and value behind each promotion code beyond the PRD's defaults — a data question for
  the import change, which the model already accommodates.
- Proration base, VAT rounding, due days, promotion-overlap resolution, invoice-number format —
  all deferred to `tools` key-value (D13).
- Whether `id_estado_cliente` / `id_estado_PAN` carry values beyond `0` and `1` in a future
  extract. Today the two-value enum covers the delivered data (A4).

## Deferred follow-ups

- **Promotion window semantics.** `[startsAt, endsAt]` (inclusive, null end = open) is declared
  on the model here, but ENFORCED by the billing-engine change, which is where it is evaluated —
  no code in this change reads or evaluates the window.
- **Route-level permission guards on generated routes.** The platform convention is
  nav-gating plus API denial (see `biller-crm-panel` spec); a generator-level `canActivate`
  would be a Framework-mode change to `packages/cli`, out of scope here.
- **Unreachable `upsert` permission in the generated seed.** The seed emits
  `biller.<module>.upsert` for all seven modules although every YAML excludes the `upsert`
  operation — harmless today (43 permission names, all unique) but 7 of them guard an operation
  that does not exist. Generator follow-up, Framework mode.
- **No acceptance tests for the generated biller endpoints yet**
  (`backend/test/acceptance/biller/`); the only executing test is the tariff seeder spec.
  Candidate for the billing-engine change, which will need the same fixtures anyway.
- **IBAN exposure through nested `customer` fragments (D4).** Trimming what a nested fragment
  expands, or introducing a masking type that still reveals the last four digits, is a
  generation-contract change to `packages/cli` — Framework mode, out of scope here.
