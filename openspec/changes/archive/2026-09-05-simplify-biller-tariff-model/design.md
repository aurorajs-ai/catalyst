## Context

See `proposal.md` — Why, for the motivation and the client's own words. This section records only
the state of the code that shapes the approach.

The `biller` bounded context today holds seven generated aggregates. Two of them model the same
concept: `tariff` (a priced fee per `feeMode`, with a validity window) and `promotion` (a discount
rule bound to one device, with its own validity window). Both are pure Catalyst aggregates —
everything under `backend/src/@{api,app}/biller/` and
`frontend/src/app/domains/admin/apps/biller/` is `catalyst generate` output. The single
hand-written piece in the bounded context is `BillerTariffSeeder` plus its `BILLER_DEFAULT_TARIFFS`
constant and unit test (archived design D11).

Three facts about the environment constrain the plan more than the model change itself:

1. **`catalyst generate` never deletes.** Its patchers are additive or per-module reconciling; none
   of them prunes an entry for a module that no longer exists. Removing a module is therefore a
   hand operation from start to finish, and the generator's role afterwards is only to keep the
   surviving six consistent.
2. **The bounded-context-scoped files are patched in place, with no `.origin` and no warning.**
   `saveAndTrack` (`packages/cli/src/generator/engine/code-writer/code-writer.ts:1835`) formats the
   candidate, compares it against disk and calls `sourceFile.saveSync()` — it consults no lock and
   writes no `.origin`. Only `git diff` reveals what those patchers did.
3. **The demo data is disposable, the schema history is not.** `biller_promotion` holds only
   anonymized PoC rows, so dropping it costs nothing; but the drizzle journal is shared with every
   other environment, so the drop must arrive as a generated, committed migration and never as a
   hand-edited `migration.sql` or a `push`.

Downstream, nothing consumes the model yet: the Excel import, the BullMQ billing engine, the invoice
rendering and the SEPA remittance are all unbuilt. That is what makes now the cheapest possible
moment for this change.

## Goals / Non-Goals

**Goals:**

- One aggregate for the concept the business calls both "tariff" and "promotion".
- A model in which "which plan does this device bill against, and for how much" is answered by one
  foreign key and one row, with no rule evaluation and no winner selection.
- A removal that leaves no orphan behind — no dead permission block, no dead navigation entry, no
  dead icon, no dead i18n key, no dead registry entry, no dead table.
- Correct, verifiable mechanics for a module deletion, written down once so the next removal in this
  repo does not have to rediscover them.

**Non-Goals:**

- Any change to `packages/cli/` or to the generation contract. Removing a generated module by hand
  is the supported path today; automating it would be a generator change and a mode boundary
  crossing (`HR-MODES-001`).
- Modelling the assignment history of a device's plan (decision D3).
- The Excel import's own resolution logic. This change states the shape the import will read and how
  a multi-row device resolves; the import change implements it.
- Re-pricing anything. The seed's default amounts change; every other amount in the system is data.

## Decisions

### D1 — One aggregate: the tariff IS the plan

`tariff` absorbs `promotion`. The two properties that carried the promotion's identity move onto it:
`code` (the commercial plan code) and `isActive`. Everything else the promotion held —
`scope`, `ruleType`, `ruleValue`, `deviceId`, `description`, `startsAt`, `endsAt` — either
disappears with the rule-based model or already exists on the tariff under a different name
(`startsAt`/`endsAt` → `validFrom`/`validTo`).

*Alternatives considered:*

- **Keep both and make `promotion` a modifier over `tariff`** (the current model). Rejected: it
  models a domain that does not exist. The client stated a promotion IS the tariff, and withdrew the
  discount rules the model was built to express. Keeping the aggregate would force the billing
  engine to implement rule evaluation and overlap resolution for zero business cases.
- **Keep `promotion` as the only aggregate and delete `tariff`.** Rejected on naming, not on
  substance: `tariff` is the concept the invoice prints ("Cuota de Servicio"), the PRD's own §3.3
  master, and the surviving name in every other Aurora artifact. Renaming the survivor would have
  cost the same deletion work plus a rename of every reference to `BillerTariff`.
- **Merge into a new aggregate (`plan`).** Rejected: it is the same deletion cost twice — the
  `tariff` module would also have to be removed and regenerated under a new name, with a table
  rename in the migration, for a synonym.

### D2 — `code` is unique on the tariff, which supersedes archived D2

Archived design D2 made `promotion.code` deliberately **not** unique, because the delivered data
repeats a code across device rows: 11 rows over 9 distinct codes (`O375`, `O392` ×2, `O384` ×2,
`O413`, `O327`, `O176`, `O309`, `O387`, `O4`). Verified against the PRD: §8.2 declares the
`Promociones` sheet at **11 rows**, and §8.7 enumerates exactly those codes with those
multiplicities. (§8.2 also declares `PromocionAgregador` at 9 rows; that sheet is a separate
description catalogue and does not match the promotion codes one-for-one — §8.4 notes `O309` and
`O4` have no matching description.)

Under the collapsed model, the repetition is no longer data — it is the same plan seen twice. The 9
distinct codes become **9 tariffs**, and the two duplicated codes become two devices sharing one
tariff. `code` therefore becomes `index: unique`: a plan has one identity.

The per-row validity window is the information the collapse discards. A device that the source binds
to more than one promotion row (the `O392` and `O384` cases) resolves, at import time, to **the row
in force**: the row whose `[Fecha_Inicio_Promocion_PAN, Fecha_Fin_Promocion_PAN]` window contains
the import date, with the sentinel `2099-12-31` already resolved to an open end (PRD §8.4). The
later import change owns that resolution and its tie-breaking; this change only fixes the target
shape it writes into. The delta spec says so explicitly, so the import change does not read the
multiplicity as a data defect.

### D3 — The per-device assignment history is deliberately not modelled

The model records a device's **current** tariff and nothing else. Which plan a device carried
between which dates is information this change knowingly drops.

The justification is a business fact, not a simplification: a tariff change is always aligned to the
device's fee anniversary. Emilio Calvo, 2026-06-16 [00:11:20–00:11:34]: *"Ya este año ya ha pagado
la cuota, pues al año siguiente, pues en vez de pagar la cuota actual, pues pagará la nueva, con lo
cual no hay prorrateo porque justamente hacemos este cambio en la misma fecha en que le toca cobrar
la cuota."* Because the change lands on the anniversary, the tariff a device references at billing
time is always the correct one for the period being billed — there is no window in which the engine
would need to know "what did this device carry three months ago".

This is the same reason PRD §4.1 M-1 says the annual fee is never prorated on charge, and it leaves
CN-4 (the refund on early deregistration) untouched: that refund is computed from the amount
*already charged*, which the invoice records, not from an assignment history.

*Alternative considered:* a dated `device-tariff-assignment` aggregate (device, tariff, from, to).
Rejected as speculative for the PoC — it adds a table, a screen, a lifecycle and an "which row is in
force" query to serve a case the client says does not arise. If history is ever needed (a mid-period
change with real proration, or an audit requirement), it is added then as its own aggregate; nothing
in this model blocks it, because `device.tariffId` remains the "current" pointer such an aggregate
would complement.

### D4 — `device.tariffId` becomes mandatory

`nullable: false`. The client's statement is unconditional: *"todos los dispositivos tienen asociada
una promoción"*. The previous nullability existed for a state the CRM does not have — the YAML's own
description admitted it was for "before assignment from the CRM face", which is a data-loading
artefact, not a business state.

Consequences accepted:

- The generated device form makes the tariff a required control, and the create contract rejects a
  payload without it.
- The migration must set the column `NOT NULL`, which fails on any existing row that holds a null
  (see D7).
- The import must resolve a tariff for every device row before inserting it. With `code` unique and
  a seeded default per `feeMode`, a device whose source row names no promotion falls back to the
  default plan for its `feeMode` — the import change's call, stated here only so the mandatory FK is
  not read as a blocker for it.

### D5 — Removing a generated module: what is hand work and what the generator does

`catalyst generate` has no "remove module" operation and no patcher that prunes. Verified in
`code-writer.ts`: `addSeedPermissions` returns early when the module tag is already present and
otherwise appends (it never removes another module's block); `generateFrontNavigation` appends a
child if its url is absent; `generateFrontRoutes` reconciles only the routes of the module being
generated; `registerModuleInFieldSchemaRegistry` is documented "ADDITIVE ONLY … does not prune,
reorder or repair entries it did not write". So the removal is:

**Deleted by hand** (nothing regenerates or prunes these):

| Path | What it is |
| --- | --- |
| `blueprint/biller/promotion.aurora.yaml` | the schema |
| `blueprint/biller/.locks/{back,front}/promotion.lock.json` | the module's integrity locks |
| `backend/src/@api/biller/promotion/**` | controllers, resolvers, DTOs, `.graphql` |
| `backend/src/@app/biller/promotion/**` | handlers, services, field schema, drizzle schema and repository |
| `frontend/src/app/domains/admin/apps/biller/promotion/**` | list, form, columns, configs, resolvers |

**Hand-edited** (the generator patches these additively; it will not remove the promotion lines):

| Path | Lines to remove |
| --- | --- |
| `backend/src/@app/biller/index.ts` | the `./promotion` import and its three spreads |
| `backend/src/@app/biller/biller.relations.ts` | the `billerPromotionTable` import, its `billerSchema` key and its relations block |
| `backend/src/@app/biller/biller.seed.ts` | the whole `/* #region biller.promotion */ … #endregion */` permission block |
| `backend/src/@api/biller/biller.module.ts` | the `./promotion` import and its controller/resolver spreads |
| `backend/src/@config/drizzle/aurora-field-schemas.ts` | the `BillerPromotionFieldSchema` import and its registry entry |
| `frontend/src/app/domains/admin/apps/biller/biller.navigation.ts` | the `Promotions` `NavItem` |
| `frontend/src/app/domains/admin/apps/biller/biller.routes.ts` | the resolver import and the three promotion routes |
| `frontend/src/app/domains/admin/apps/biller/biller-icons.providers.ts` | `lucidePercent` (or leave it — see below) |
| `frontend/public/i18n/biller/{es,en}.json` | the `promotion` key block |
| `frontend/public/i18n/navigation/{es,en}.json` | the `Promotions` key |

**What the generator then does for the surviving six.** A regen re-emits each module's own files
from the templates and re-runs the patchers. Two things follow that are easy to get wrong:

- `biller-icons.providers.ts` is a **full rewrite derived from `biller.navigation.ts`** — the
  patcher collects every `lucide*` referenced in the navigation file and rewrites the aggregator from
  that set. So removing the nav entry first makes the icon removal automatic; editing the aggregator
  before the navigation would be undone.
- The BC-scoped append targets `@app/biller/index.ts`, `@app/biller/biller.seed.ts`,
  `@api/biller/biller.module.ts`, `biller.navigation.ts`, `biller.routes.ts`,
  `apps/biller/index.ts` and the two i18n bundles are listed in the generator's
  `AVOID_OVERWRITING_FILES` (`packages/cli/src/generator/domain/config.ts:45`), so on `--force` the
  template emission **skips** them entirely and only the additive patchers touch them. This is why
  the hand-added `BillerTariffSeeder` provider in `biller.module.ts` survives a `--force` regen —
  correcting that file's own comment ("manually maintained, re-apply after regen"), which describes
  a risk the generator no longer carries. Verify it in the diff regardless.
- `backend/src/@api/graphql.ts` and `frontend/src/app/aurora.types.ts` are neither locked nor
  patched: they are regenerated wholesale from the `.graphql` files on disk (`pnpm
  back:graphql:types`, run by `catalyst generate` unless `--noGraphQLTypes`; and `graphql-codegen`,
  which the frontend's `prebuild` runs and which reads `../backend/src/**/*.graphql` — no running
  server needed). Deleting the promotion `.graphql` is what removes the types.

**Correction to the archived design.** `add-biller-master-data`'s Risks section states that
`biller.seed.ts`, `biller.navigation.ts` and `biller-icons.providers.ts` "belong to the whole BC but
are protected by no per-module lock: no `.origin`, no warning". Measured on this bounded context,
that is only true of the icons aggregator. Every per-module lock in `blueprint/biller/.locks/` lists
the BC-scoped files: the back locks carry `@app/biller/biller.seed.ts`, `@app/biller/index.ts`,
`@api/biller/biller.module.ts` and `@api/biller/biller.seeder.ts`; the front locks carry
`biller.navigation.ts`, `biller.routes.ts`, `biller.types.ts`, `apps/biller/index.ts` and both i18n
bundles. What is genuinely unprotected — no lock entry, no `.origin`, in-place write — is
`biller-icons.providers.ts`, `@app/biller/biller.relations.ts`,
`@config/drizzle/aurora-field-schemas.ts`, `@api/graphql.ts` and `frontend/src/app/aurora.types.ts`.
The practical instruction is unchanged and still binding: **read `git diff` over all of them before
anything else**, because the AST patchers write in place whether or not a lock exists.

### D6 — Stale permission rows are left in the database, and that is acceptable here

Removing the permission block from `biller.seed.ts` removes the rows from the *seed*, not from the
database. `BillerSeeder` calls `permissionSeeder.seedAll(..., { conflictTarget: ['name'] })` — an
upsert with no pruning pass — so an existing development database keeps six orphan
`biller.promotion.*` rows in `iam_permission` forever.

Accepted for the PoC: a permission whose module no longer exists gates no endpoint, so it grants
nothing. It is cosmetic clutter in the IAM panel, deletable from there by hand. Adding a pruning
mechanism would be a platform change (the seeder is generated and shared by every bounded context)
and is out of scope; if it is ever wanted, it belongs in the generator's seeder template, not here.

*Alternative considered:* a `tools`-BC data migration deleting the six rows by name. Rejected as
disproportionate — it would ship a permanent, versioned SQL artefact to tidy six rows in developer
databases that are recreated freely.

### D7 — The migration: generated, destructive, and made unattended with hand-added `DELETE`s

Flow, per `catalyst-schema-migrations`:

```
1. delete/edit the *.schema.ts files (via the module deletion + the regen of tariff and device)
2. pnpm db:generate --name simplify-biller-tariff-model     # offline; --name is mandatory
3. read migration.sql end to end before it is ever applied
4. hand-add four leading DELETEs (this section) — DML, no re-generation needed
5. pnpm db:migrate                                          # or let the boot runner apply it
6. pnpm db:check                                            # must exit 0 (what CI runs)
```

The generated DDL is three things: `DROP TABLE biller_promotion`, two `ADD COLUMN` on
`biller_tariff` (`code`, `is_active`) with a unique index on `code`, and
`ALTER COLUMN tariff_id SET NOT NULL` on `biller_device`.

**The drop is destructive and that is the intent.** `biller_promotion` holds only anonymized demo
rows loaded for the PoC; there is no production instance and no data to preserve. `drizzle-kit
generate` is offline — it diffs the `*.schema.ts` files against the last `snapshot.json` and never
opens a connection — so the drop is authored without touching any database and reviewed in the PR
before it is applied anywhere.

**Ambiguity hints.** `drizzle-kit` exits with code 2 and prints hints instead of guessing when a
diff is ambiguous — typically one table/column removed and another added in the same diff, which it
cannot tell from a rename. This diff should not be ambiguous (one table deleted and none created; two
columns added to `biller_tariff` and none deleted), but if `db:generate` does exit 2, the exit is
**not** an interactive prompt: the JSON payload the error prints is passed back via `--hints`, and
the answer must never be "create" where a rename would preserve data. Archived design D17 recorded
the same mechanism from the other side ("the rename-hint flow does not apply here: every table is
new").

**Applying it to a populated `biller_tariff` will fail, by design of Postgres.** `ADD COLUMN … NOT
NULL` with no default is rejected on a table that already has rows, and the new column has no value
to backfill an existing row with — `code` is a business identifier the migration cannot invent for a
row it does not recognize.

**Rejected alternative: nullable → backfill → `SET NOT NULL`.** This is the textbook-correct pattern
for adding a mandatory column to a table with real data, and it is the pattern to reach for the day
`biller_tariff` holds operator-created rows worth preserving. It was rejected *here* because it still
needs a `code` value for every pre-existing row, and at this point in the project the table holds
nothing but the two seeded demo rows — there is no operator-created tariff to invent a code for, so
the backfill step would be inventing data to satisfy a migration for rows nobody needs kept.

**Decision taken: the migration clears `biller_tariff`, and everything that would dangle if it did
so alone, and the boot seeder immediately refills the tariff defaults.** Clearing `biller_tariff`
alone would leave every `biller_device` row pointing at a `tariff_id` that no longer exists — the
exact state D4's mandatory, unconstrained FK must never allow. So the DELETE is not one statement but
four, in child-to-parent order, each hand-added ahead of the generated DDL:

```sql
DELETE FROM "biller_charge";
DELETE FROM "biller_transit";
DELETE FROM "biller_device";
DELETE FROM "biller_tariff";
```

No `biller` table declares a foreign key (`avoidConstraint: true` throughout every relationship in
this bounded context), so nothing enforces this order at the database level — it is imposed by the
application's own reference columns: `biller_charge.deviceId` and `biller_transit.deviceId` point at
`biller_device`, and `biller_device.tariffId` points at `biller_tariff`. Clearing depth-first (leaves
before roots) means no statement ever leaves a dangling pointer behind it, even transiently between
two statements of the same migration.

**Two tables are deliberately left out of the clearing list, on two different grounds.**

- **`biller_customer` is out because nothing this migration clears is referenced BY it.** The
  reference direction in this bounded context always points from a child row at its parent
  (`device` → `tariff`, `charge`/`transit` → `device`), never the reverse, so a customer can never
  hold a dangling pointer into what this migration removes. A customer left with no devices is a
  valid state on its own.
- **`biller_service` is out because its only id-shaped reference is to `biller_customer`, which this
  migration preserves.** `biller_service.customerId` is a real (if `avoidConstraint`-only) FK to
  `biller_customer`; `biller_service.deviceCode` is declared free text, not a foreign key —
  `blueprint/biller/service.aurora.yaml` states outright that the source `pan` column "may be empty for
  an app-only customer or may name a device absent from the device master... a value matching no
  device is still a valid record." A `biller_service` row whose `deviceCode` stops matching any
  `biller_device` row after this migration is the same, already-tolerated state the schema was
  designed for, not a new dangling pointer this migration introduces. Clearing it would destroy data
  the migration has no structural reason to touch, so it is not in the list.

**The cost, stated plainly.** A developer who had created additional tariffs from the panel loses
them, along with every device, transit and charge row in this bounded context (`biller_service` and
`biller_customer` rows survive). The fix for the tariffs is to re-create them after the seeder
repopulates the two defaults; there is no equivalent recovery for the cleared device/transit/charge
rows short of re-importing them. Measured at the time this migration was written: the table held
exactly the two seeded tariff rows, `biller_device` held no rows at all (so the four DELETEs execute
against empty or near-empty tables), and no real customer data existed in this bounded context — the
deletion's blast radius was, in practice, zero rows of real consequence.

**Why `snapshot.json` still needed no regeneration.** The hand-added statement is DML (`DELETE`,
not `ALTER`/`CREATE`/`DROP`): it changes no schema, so the snapshot `drizzle-kit generate` produced
from the `*.schema.ts` diff remains an accurate baseline for the next `generate`. Editing
`migration.sql` by hand is safe *only* under this condition. A hand edit that changed the schema
(added/renamed a column or table, for instance) would desynchronize the journal for the whole team —
that edit would have required deleting the folder and regenerating per the resync procedure in
`catalyst-schema-migrations`, not a targeted hand patch.

### D8 — The seed changes its amounts and gains codes; the seeder's mechanism does not change

`BILLER_DEFAULT_TARIFFS` becomes an annual plan of `15.00` and a pay-per-use plan of `2.00`, each
with its own `code`, keeping their fixed ids so a recreated database reproduces the same rows.

`15.00` is the figure the example invoice prints as "Cuota de Servicio", and PRD acceptance criterion
CA-11 needs that amount to reproduce the client's own invoice. It sits alongside the client's spoken
figures rather than contradicting them: `20 €/año` is the standard plan and `15 €/año` the
friends-and-family plan (Sol Ortega, 00:06:59 and 00:07:34). Note that PRD §10.1 and the CA-11 row
write the invoice line as "15 €/**mes**", which contradicts §4.1 M-1 (the annual fee, charged once a
year on the anniversary, never prorated). The client's words settle it: *"y es anual"* (00:08:00).
The seed's annual default is therefore an annual amount; §10.1 is answered, not carried forward.

`BillerTariffSeeder` itself is untouched: it still reads the table once, decides presence per default
against the fixed id, creates only what is missing, and logs-and-continues on failure — the contract
`BR-BILLER-004` documents, which is why that rule is `mantiene` and not derogated (the rule is about
the mechanism, and no row of its case table changes its result).

**The corollary the spec must not overstate:** because presence is decided on the id alone, a
database that already holds the annual default keeps `120.00`. Nothing in this change rewrites it. A
developer refreshes it either by deleting that row (the next boot re-creates it at `15.00`) or by
editing the amount from the tariff panel. The delta spec carries a scenario asserting exactly this,
so nobody later reads the change as an in-place data update.

### D9 — Test strategy and runner

Almost nothing in this change is hand-written, and the exceptions decide the test plan.

- **Hand-written with logic to test:** `biller-tariff.seed.ts` (a constant) and
  `biller-tariff.seeder.spec.ts`. The existing spec asserts the seeder's *mechanism* and never
  asserts an amount, so the amount change is invisible to it today. TDD applies here: add the
  assertions for `15.00` / `2.00` and for each default carrying a distinct `code` **first**, watch
  them fail against the current `120.00`, then change the seed.
- **Everything else is CLI-generated** (`@aurora-catalyst-generated`) or a deletion. Per the project
  rule, generated output is never TDD'd — the next `catalyst generate` overwrites it, and the logic
  belongs to the `.eta` templates, which this change does not touch.

Runner: `pnpm --filter aurora-back test`. **Scope it by an anchored file-name pattern, never by the
word `biller`** — this worktree's own path contains `biller`, so a `biller` pattern matches the whole
repository path and Jest runs the entire backend suite. Use
`pnpm --filter aurora-back test -- --testPathPatterns 'biller-tariff\.seeder\.spec\.ts$'`, and
remember that `pnpm` swallows bare flags after `--` inconsistently: if the pattern appears to be
ignored, run Jest from `backend/` directly instead of debugging the wrapper.

Builds are the other net, and one of them is a no-op trap: `tsc --noEmit` compiles zero files in this
frontend and reports success regardless. The real gate is `pnpm --filter aurora-front build` (which
runs `graphql:types` first via `prebuild`) plus `pnpm --filter aurora-back build` and a boot smoke —
a boot is the only thing that proves the NestJS DI graph still resolves after a module left
`@app/biller/index.ts` and `biller.module.ts`.

### D10 — The packager mirror must be regenerated, and no packager edit is due

`packages/cli/src/templates/{backend,frontend,monorepo}` is a committed mirror of `backend/`,
`frontend/` and the workspace root, produced by `node scripts/packager/publish.mjs`.
`cli-template-drift-check` fails any PR whose mirror no longer matches what the packager would emit,
and its `paths:` trigger includes `backend/**`, `frontend/**` and `blueprint/business-rules-index.json`
— all of which this change touches. So the mirror is regenerated and committed as part of this
change.

The claim that no packager edit is due is verified: `scripts/packager/backend/application.mjs:152-154`
already strips `BillerModule` from the scaffold's `app.module.ts` (`removeImport` +
`removeDecoratorProperty`), with the comment "reference-app invoicing PoC BC, not part of the base
template". Nothing there enumerates biller *modules*, so removing one needs no packager change.

Observed while verifying, and deliberately left alone: the packager strips `BillerModule` from
`app.module.ts` but not the biller entries from the mirrored
`@config/drizzle/aurora-field-schemas.ts` and `aurora-drizzle-schema.ts`, nor the biller migration
folder. That inconsistency predates this change and is a `scripts/packager/` concern (Framework
mode); this change only keeps the mirror byte-consistent with the source it mirrors.

### D11 — What is deliberately not added

- **No `description` property on `tariff`.** The promotion carried one, resolved from the Excel's
  `PromocionAgregador` sheet. For the PoC the plan's `name` holds what a human needs to read. If the
  import turns out to need the aggregator's long description separately from a short plan name, the
  import change adds the property then — a new nullable column on an aggregate is a trivial addition,
  and inventing it now with no consumer is not.
- **No foreign-key constraint between `tariff.feeMode` and `device.feeMode`.** Unchanged from the
  current model: the match is the billing engine's rule, deliberately not a model constraint, so a
  device can be moved between modes without a referential dance.
- **No unique constraint over `(code, validFrom)` or similar.** `code` alone is the plan's identity;
  a re-priced plan for a new year is a new tariff with its own code, which is exactly how the
  business names them.
- **No changes to the other four aggregates.** `customer`, `transit`, `service` and `charge` are
  regenerated only so the BC-scoped patch targets and the GraphQL types stay consistent; their YAML
  is untouched.

## Risks / Trade-offs

- **A regen touches bounded-context files from a partial view, in place, with no `.origin`.** The
  patchers cannot see the whole BC; the icons aggregator is rewritten from the navigation file, and
  the seed/module/relations/registry files are appended to. → Regenerate all six modules in one
  session, then read `git diff` over the ten BC-scoped files in D5 *before* anything else. Check
  specifically for a revived navigation entry, a duplicated permission block (two rows sharing a
  `name` in one `INSERT … ON CONFLICT` kills the boot with Postgres `21000`) and a re-added
  promotion import.
- **A `--force` regen produces `.origin` files for every module file anyone has ever edited.** →
  Reconcile one file at a time, per hunk, relevance before authorship (`catalyst-cli` →
  `references/origin-conciliation.md`). Never `catalyst origin accept` over a directory; the
  PostToolUse hook blocks it, and the reason it blocks it is a barrel-import rewrite that once broke
  NestJS DI at boot while `tsc` stayed green.
- **A pending `.origin.graphql` silently breaks GraphQL type generation.** The NestJS type loader
  globs the schema directory and reads the `.origin.graphql` as a second, duplicate schema; the
  failure names the duplicated type, not the file, and `catalyst generate` reports only
  `Warning: GraphQL type generation failed`. → Reconcile `.graphql` origins first, then re-run the
  type generation by hand.
- **The generated migration cannot be applied to a populated `biller_tariff`** (D7). → The migration
  itself now clears `biller_tariff` and the tables that would otherwise dangle if it did
  (`biller_charge`, `biller_transit`, `biller_device`) with four hand-added `DELETE`s, and the boot
  seeder refills the two tariff defaults immediately after — no manual cleanup step is owed to anyone
  applying it.
- **Worktrees share the dev database and migrate-on-boot defaults to true.** Booting this branch
  applies its unmerged, destructive migration to the shared dev database immediately. → Treat that as
  a fact of the environment: know it before booting, and do not assume the dev database reflects
  `main`.
- **Information is deliberately lost** (D3): the per-device promotion windows in the source data have
  no target field after the collapse. → Accepted on the client's statement about anniversary-aligned
  changes; the escape hatch is a dated assignment aggregate, addable later without touching this
  model.
- **Two aggregates' worth of screens become one.** An operator who used the promotion list to see
  "which devices have a discount" now answers that from the device list filtered by tariff. → No
  mitigation needed for the PoC; the panel's list filtering already covers it, and the question is
  better asked of the device list anyway.
- **`drizzle-orm` matches an applied migration by folder NAME, not by content.** Measured in
  `backend/node_modules/drizzle-orm/migrator.utils.js`: `getMigrationsToRun` filters local
  migrations against `dbMigrations.map((m) => m.name)` — the stored hash is written to
  `drizzle.__drizzle_migrations` but never compared. Consequence: a database where a *previous*
  version of this migration's folder already applied successfully will never re-run the corrected
  statements, even after a fix lands — a repair there needs a brand-new migration folder, not an
  edit to this one. **Not moot.** The shared development database already has this folder recorded
  in `drizzle.__drizzle_migrations`: it ran, and `biller_device` reads back empty *because* that
  run's `DELETE FROM "biller_device";` already executed there — not because no database had run this
  folder yet. This round of fixes changes only prose in D7 above plus one DML statement (dropping
  the unexplained `DELETE FROM "biller_service";`, see the migration's own comment) — on the
  development database, which already applied this folder under its previous content, that removed
  statement will never be un-run: `migrate()` will not touch this folder there again regardless of
  what its SQL says now. Any `biller_service` rows that database held before its first boot on this
  branch are already gone, and this fix does not bring them back. A database that has not yet applied
  this folder gets the corrected, four-statement version directly on its first (and only) run of it.
  If a retroactive repair of the development database is ever needed, the remedy is a follow-up
  migration folder, never a hand edit to this folder's `migration.sql`.

## Migration Plan

1. Schemas first: edit `tariff.aurora.yaml` and `device.aurora.yaml`, delete
   `promotion.aurora.yaml` and its two lock files.
2. Delete the promotion module by hand across backend, frontend and i18n, and remove its lines from
   the ten BC-scoped files (D5). Do the navigation entry before the icons aggregator.
3. `pnpm cli:build`, then regenerate the six surviving modules with the worktree's own CLI
   (`node packages/cli/bin/run.js`) — the `catalyst` on `PATH` is the published npm package and does
   not carry this repo's generator.
4. Reconcile `.origin` files one at a time; audit `git diff` over the BC-scoped files.
5. `pnpm db:generate --name simplify-biller-tariff-model`, read the SQL, hand-add four leading
   `DELETE`s in child-to-parent order (`biller_charge`, `biller_transit`, `biller_device`,
   `biller_tariff` — D7, DML only, no `snapshot.json` regeneration needed), apply, `pnpm db:check`.
6. Seed test first, then the seed constant.
7. Builds, boot smoke, i18n sweep, mirror regeneration.

**Rollback.** Before the migration is applied anywhere but a developer database, rollback is
`git checkout` of the branch — no artefact has left the repository. After it is applied to a
developer database, rollback is recreating that database from the previous migration set; there is
no down-migration in this project and no data worth reversing. There is no production instance of
the biller bounded context, so there is no deployment to roll back.

**Post-archive.** `/business-rules:promote` materializes the BR-BILLER-002 derogation and scaffolds
the two new rules declared in the proposal; their Spanish bodies are written by hand afterwards, and
`pnpm br:generate && pnpm br:validate` must pass before committing.

## Deferred follow-ups

- **The boolean field initialiser ignores the YAML `defaultValue`.** `TariffFormComponent`'s
  `model` linkedSignal fell back to `init?.isActive ?? false`, hardcoded, while
  `tariff.aurora.yaml` declares `defaultValue: true` for `isActive`. A new tariff created from the
  panel would arrive inactive unless the operator ticked the switch — fixed here to `?? true`.
  This is a generator defect, not a hand-authoring mistake: the codegen emits `?? false` for every
  boolean property regardless of its YAML `defaultValue`; `customer-form.component.ts`'s identical
  shape is only accidentally correct because that aggregate's boolean default happens to be
  `false`. The boolean field partial should read the property's `defaultValue` instead of
  hardcoding `false`. Framework-mode follow-up, `packages/cli/` — out of scope here. Until the
  generator is fixed, the next `catalyst generate --force` of `biller/tariff` reverts this
  hand-patch to `?? false` and leaves a `.origin` file to reconcile back to `?? true`.
- **The tariff delete guard is hand-written business logic inside a generated handler.**
  `BillerDeleteTariffByIdHandler.main()` and `BillerDeleteTariffsHandler.main()` now call
  `BillerGetDevicesService` before deleting, and reject with `ConflictException` when at least
  one device still references the tariff (D4's mandatory, unconstrained `device.tariffId`
  otherwise allows a delete that leaves a device pointing at a row that no longer exists). This
  is editing-the-generated-file territory, not a shadow module: the next
  `catalyst generate --force` of `biller/tariff` overwrites both handlers and leaves a `.origin`
  file for each to reconcile the guard back in.

## Open Questions

- Does the import fall back to the seeded default plan for a device whose source row names no
  promotion, or does it refuse the file? Deferrable: it changes neither this model nor these specs —
  `device.tariffId` is mandatory either way — and it is the import change's own acceptance criterion.
- Should the two seeded defaults carry the client's standard figures (`20.00` annual) rather than the
  example invoice's `15.00`? Deferrable by construction: the seed never overwrites an existing row,
  so the answer is a value an operator types in the panel, not a schema decision. `15.00` is the
  default because CA-11 reproduces the client's own invoice with it.
