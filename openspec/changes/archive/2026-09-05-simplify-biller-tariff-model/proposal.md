## Why

The `biller` bounded context models a promotion as a **modifier over a tariff** (`promotion.ruleType`
`PERCENTAGE` / `FIXED_AMOUNT` / `FREE` / `FORCE_PAY_PER_USE` applied on top of `tariff.feeAmount`).
The client's own words say the opposite: for Bip&Drive a promotion **is** the tariff — a named,
priced, annual plan that every device carries, discount or no discount.

Evidence, from the 2026-06-16 requirements meeting (`Desarrollo Software.vtt`):

- Sol Ortega [00:06:49–00:06:59]: *"Un importe que está asociado a una promoción. Lo normal, un
  cliente que no tenga descuentos de ningún tipo ni nada, pues creo que paga 20 eur más IVA al
  año."*
- Sol Ortega [00:07:13–00:07:43]: *"Todos los dispositivos tienen asociada una promoción, porque
  promoción no quiere decir para nosotros descuento, quiere decir como la tarifa asociada a ese
  dispositivo. Hay algunos que tienen descuento... tenemos una promoción de friends and family que
  tiene un codiguito y, en base a eso, pues ese dispositivo en vez de ser 20 al año, pues es no sé,
  15 al año... todo eso lo indica la promoción asociada al dispositivo."*
- Pablo Virseda (Avvale) [00:07:53–00:08:00]: *"A nivel telecomunicaciones, la promoción es la
  tarifa, lo que pasa es que va incluida si tiene o no tiene un descuento asociado."* — Sol Ortega
  [00:08:00]: *"Eso es, y es anual."*

Two aggregates therefore model one concept. The cost of keeping both is not cosmetic: the billing
engine would have to resolve a discount rule against a base amount, pick a winner among overlapping
windows, and reconcile two validity windows per device — all of it machinery for a domain rule that
does not exist. The product owner confirmed the reading (*"las promociones son tarifas con un
nombre; si quiero una promoción de 5 € pues creo la tarifa 5 €/año — tarifa y promoción es lo
mismo"*) and **withdrew** the volume-based discount rules sketched earlier (*"me equivoqué, no hay
reglas"*).

Now, because the Excel import, the billing engine and the invoice rendering are all still unbuilt:
collapsing the model costs one migration on demo data today, and would cost a rewrite of three
changes later.

## What Changes

- **BREAKING** — the `promotion` aggregate is **removed entirely**: its Aurora YAML, its `@api` and
  `@app` backend modules, its frontend module, its i18n keys, its navigation entry and icon, its
  lock files, and its table (`biller_promotion`, dropped by a real migration).
- `tariff` absorbs the promotion's identity: it gains **`code`** (the commercial O-code of the
  source data — `O387`, `O4`, …, `index: unique`) and **`isActive`**. It keeps `name`, `feeAmount`,
  `feeMode` (`ANNUAL` / `PAY_PER_USE`), `validFrom` and the nullable `validTo` (null = open-ended).
  A tariff is now what the client calls a promotion: a named, priced plan that several devices may
  share.
- **BREAKING** — `device.tariffId` becomes **mandatory** (`nullable: false`). The client states every
  device has a plan; an unassigned device was a modelling artefact, never a business state.
- `device.promotions` (the one-to-many navigation collection) disappears with the aggregate.
- The default-tariff seed changes the annual amount from `120.00` to **`15.00`** and gives each
  default a `code`; `PAY_PER_USE` stays at `2.00`. The seeder's mechanism is untouched — it still
  creates only the defaults whose fixed id is missing, so **an existing row in a developer database
  keeps its old amount** and must be refreshed by hand (delete the row, or edit it from the panel).
- The CRM panel drops from seven module screens to **six**. The tariff screen becomes the single
  place where plans and their prices are managed.
- Two PRD assumptions become moot rather than answered: §10.2 (*reglas y porcentajes de cada
  promoción*) — there are no rules; and §10.5 (*resolución de solapamiento de promociones*) — a
  device has exactly one tariff, so nothing overlaps. §10.1 (*importe de la cuota*) is answered by
  the client's own figures.

Explicitly **not** in this change: the Excel import, the billing engine, invoice rendering, SEPA
remittance. This change only reshapes the master-data model they will read.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `biller-master-data`: the promotion requirements are removed; the tariff master requirement gains
  code identity and the promotion semantics; the device requirement makes the tariff mandatory; the
  bounded-context requirement drops to six aggregates; the default-seeding requirement carries the
  new amounts.
- `biller-crm-panel`: the promotion-management requirement is removed; the navigation requirement
  lists six modules; the tariff-assignment requirement stops offering "no tariff"; the tariff-master
  requirement covers code and active flag.

## Business rules affected

### Existentes

- **deroga BR-BILLER-002** — *"La ventana de vigencia de una promoción es el intervalo cerrado
  `[startsAt, endsAt]`…"*. The rule governs `biller/promotion`, an aggregate that ceases to exist,
  so its subject is gone and the rule cannot survive as written. Derogation follows
  `business-rules-guard` Workflow C.2: the rule file is kept (never deleted), its `Estado` becomes
  `derogated`, `Origen` records *"derogada por <new id>"*, and a `### Derogación` section is
  appended with the date and reason. The identifier `BR-BILLER-002` is **never reused**. Its
  surviving substance — a closed validity interval whose null end means open-ended — is re-declared
  on the surviving aggregate under a NEW identifier (see *Nuevas*).
- **mantiene BR-BILLER-004** — *"En cada arranque, el sembrador crea cada tarifa por defecto que
  falte en la tabla…"*. The rule is about the **mechanism** (row-by-row presence check against a
  fixed id, never overwrite an existing row, log-and-continue on failure), not about which amount a
  default carries. Its `Enunciado`, its cascade diagram and all five rows of its case table stay
  true verbatim after the collapse and after the amount change; no case's *result* changes, so no
  derogation is due (`workflow.md`, *"Edits permitidos en sitio sin derogar"* vs *"Cambios que
  requieren derogación obligatoria"*). Two in-place, non-semantic edits are owed: refresh
  `last_updated`, and update the `### Reglas relacionadas` pointer that currently names
  BR-BILLER-002.
- **mantiene BR-BILLER-001** — *"El aniversario de la cuota anual de un dispositivo es su fecha de
  entrega (`deliveredAt`)…"*. Untouched in substance: case 4 (*"edición de `licensePlate`,
  `tariffId` o `status` tras el alta → `deliveredAt` no cambia"*) stays true when `tariffId` becomes
  mandatory. Same two in-place edits as above: `last_updated`, and the `### Reglas relacionadas`
  pointer to the derogated BR-BILLER-002.

BR-BILLER-003 (`biller/transit`, amounts stored as delivered) and BR-BILLER-005 (`biller/customer`,
`isBillingFailureSimulated`) are **not touched** — verified against `blueprint/business-rules-index.json`,
which holds exactly five rules for this bounded context and no cross-BC rule referencing `promotion`
or the tariff seeding.

### Nuevas

- BR-BILLER en `biller/tariff` — La tarifa ES la promoción: un plan con nombre, código comercial único y
  precio, cuya ventana de vigencia es el intervalo cerrado `[validFrom, validTo]` con `validTo` nulo
  = vigencia abierta (sustituye a la derogada BR-BILLER-002).
- BR-BILLER en `biller/device` — Todo dispositivo factura contra exactamente una tarifa, y el cambio de
  tarifa se alinea siempre al aniversario de la cuota, por lo que no hay prorrateo ni histórico de
  asignación.

The prefix is declared explicitly above: `/business-rules:promote` infers a prefix only from an
identifier of four segments (`BR-<BC>-<AGGREGATE>-<NNN>`), and this bounded context uses the
three-segment `BR-BILLER-<NNN>` shape, which the inference skips.

## Harness rules applicable

Paths this change touches, resolved through `blueprint/harness-rules-index.json` `byPath` (and
`byKeyword` for the generated-code and dev-mode concepts):

| Rule | Severity | Verdict | Justification |
| --- | --- | --- | --- |
| `HR-CODEGEN-001` | blocking | **COMPLY** | The promotion module's generated files are deleted, and the surviving BC-scoped generated files (`biller.seed.ts`, `biller.module.ts`, `biller.navigation.ts`, `biller.routes.ts`, `biller-icons.providers.ts`, `biller.relations.ts`, the field-schema registry, the i18n JSONs) are edited **in place**. No parallel structure is created to avoid touching a `@aurora-catalyst-generated` header, and any `.origin` a `--force` regen leaves is reconciled per hunk, one file at a time. |
| `HR-MODULES-001` | blocking | **COMPLY** | `@api/biller/biller.module.ts` is edited directly to drop the promotion controllers and resolvers. No shadow module, no parallel barrel. Its hand-added `BillerTariffSeeder` provider is preserved (the file is in the generator's `AVOID_OVERWRITING_FILES`, so `--force` never re-emits it from the template). |
| `HR-BARRELS-002` | blocking | **COMPLY** | No `@bridges/` surface changes; the promotion module exposed no cross-BC contract or adapter. |
| `HR-BARRELS-003` | informational | **COMPLY** | Imports of the surviving modules keep going through module barrels (`@app/biller/tariff`, `@app/biller/device`); removing the promotion import lines introduces no deep-path import. |
| `HR-FLOWS-001` | blocking | **COMPLY** | No hand-written protocol flow is added or removed; the six surviving modules keep the generated per-operation controller/resolver shape and the barrel-and-spread registration in `biller.module.ts`. |
| `HR-PERSISTENCE-001` | blocking | **COMPLY** | No update handler is hand-written; the generated update handlers keep using `Obj.diffAtomic`, unchanged by this change. |
| `HR-ACL-001` | blocking | **COMPLY** | Content-blocked rule (`as unknown as`). No double cast is introduced anywhere; the seed keeps importing the canonical `BillerCreateTariffInput` from `@api/graphql`. |
| `HR-MODES-001` | informational | **COMPLY** | Solution mode. The fix is scoped to the affected aggregates — no defensive generalization, and **no change to `packages/cli/`** or to the generation contract. Regenerating the packager mirror under `packages/cli/src/templates/{backend,frontend,monorepo}` is packager *output* required by the `cli-template-drift-check` CI gate, not a generator edit; the generator's own source (`packages/cli/src/templates/codegen/**`, the `.eta` templates) is untouched. |

Not governed: `blueprint/biller/**` (the Aurora YAMLs), `backend/src/database/**` (the drizzle
migration) and `backend/src/@config/**` (the field-schema registry) match no `byPath` pattern in the
active catalog. `HR-BARRELS-001` is `derogated` (superseded by `HR-BARRELS-003`) and therefore does
not govern. `HR-BRIDGES-001`, `HR-PORTS-001` and `HR-MODGRAPH-001` govern paths this change does not
touch.

No rule is violated, so nothing halts. No Harness Rule is derogated by this change.

## Impact

**Schemas (`blueprint/biller/`)**

- `tariff.aurora.yaml` — `code` and `isActive` added; description rewritten to state the
  tariff-is-the-plan semantics.
- `device.aurora.yaml` — `tariffId` becomes `nullable: false`; the `promotions` navigation
  collection is removed.
- `promotion.aurora.yaml` — deleted, together with `.locks/back/promotion.lock.json` and
  `.locks/front/promotion.lock.json`.
- `CONTEXT.md` — the module table drops to six rows; design decision D2 (*a promotion points at the
  device*) is superseded and the "seven aggregates" wording corrected.
- `business-rules/promotion.md` — BR-BILLER-002 derogated in place (file kept, per catalog policy).

**Backend**

- Deleted: `@api/biller/promotion/**`, `@app/biller/promotion/**`.
- Hand-edited: `@api/biller/biller.module.ts`, `@app/biller/index.ts`,
  `@app/biller/biller.relations.ts`, `@app/biller/biller.seed.ts` (the `biller.promotion.*`
  permission block), `@config/drizzle/aurora-field-schemas.ts` (the `BillerPromotion` entry).
- Regenerated: the six surviving modules (`tariff` and `device` change shape; the other four are
  regenerated only so the BC-scoped patch targets and `@api/graphql.ts` are consistent).
- Changed: `@app/biller/shared/services/biller-tariff.seed.ts` (amounts and codes) and its unit test.
- New: one drizzle migration that drops `biller_promotion`, adds `biller_tariff.code` /
  `.is_active`, and sets `biller_device.tariff_id` `NOT NULL`.
- **Stale data, deliberately left**: the `biller.promotion.*` permission rows already inserted in a
  developer's `iam_permission` table survive — the BC seeder upserts on `name` and never prunes.
  Harmless for the PoC (they gate no endpoint); removable from the IAM panel.

**Frontend**

- Deleted: `apps/biller/promotion/**`.
- Hand-edited: `biller.navigation.ts`, `biller.routes.ts`, `biller-icons.providers.ts`
  (`lucidePercent`), `public/i18n/biller/{es,en}.json` (the `promotion` key block),
  `public/i18n/navigation/{es,en}.json` (the `Promotions` key).
- Regenerated: `aurora.types.ts` (via `graphql-codegen`, which reads the backend `.graphql` files
  from disk — no running server needed).

**Tooling / CI**

- The packager mirror (`packages/cli/src/templates/{backend,frontend,monorepo}`) must be regenerated
  with `node scripts/packager/publish.mjs` and committed, or `cli-template-drift-check` fails the
  PR. `scripts/packager/backend/application.mjs` already strips `BillerModule` from the scaffold's
  `app.module.ts` (lines 152-154, verified), so **no packager edit is due**.
- `schema-drift-check` requires the new migration to be committed alongside the `*.schema.ts`
  deletions.

**Security surface: untouched.** No authentication or authorization path, no guard, no
`@Auth`/permission wiring semantics, no secret or SOPS config, no new public endpoint, no upload, no
raw query and no crypto/token/session handling is modified — permissions change only by one
generated block being removed from a seed array. No `/security-review` is therefore scheduled.
