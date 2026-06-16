## Why

`tsc` fails with **TS2416** in two CLI-generated repositories — `iam-sequelize-account.repository.ts:27` and `o-auth-sequelize-application.repository.ts:31` — because the base class `SequelizeCatalystRepository<ModelClass, Aggregate>` (in `@aurorajs.dev/core-back`) collapses three distinct roles — the READ type, the CREATE input, and the UPDATE input — into the single `Aggregate` generic. Each repository overrides `createdAggregateHook` with the **create-input** type to read many-to-many ids (`clientIds`, `roleIds`), and TypeScript's bivariant override check fails whenever a field is masked-on-read (the `password`/`secret` fields, optional on read but required on create), so neither assignability direction holds. The error is **pre-existing on `main`** (both files are byte-identical to `main`); `nest build` uses SWC (no type-check) so CI never caught it, and `nest start --watch` (tsc) surfaces it. The `feat/datetime-type` branch merely triggered the recompile — fixing it unblocks local development on every branch.

## What Changes

- **core-back base class** — split the conflated `Aggregate` generic into three additional **write-input generics**, all defaulting to `Aggregate` so existing two-argument subclasses keep compiling (backward-compatible):
  `SequelizeCatalystRepository<ModelClass, Aggregate, CreateInput = Aggregate, UpdateByIdInput = Aggregate, UpdateInput = Aggregate>`.
  Thread each generic through the entire write-side (method parameter + its post-write hook): `create`/`createdAggregateHook` and `upsert`/`upsertedAggregateHook` use `CreateInput`; `insert`/`insertedAggregateHook` uses `CreateInput[]`; `updateById`/`updatedByIdAggregateHook` uses `UpdateByIdInput`; `update`/`updatedAggregateHook` and `updateAndIncrement`/`updateAndIncrementAggregateHook` use `UpdateInput`. The read-side (`paginate`/`find`/`findById`/`get`/`count`/`max`/`min`/`sum`) and `delete`/`deleteById` are untouched. The sibling class `SequelizeRepository` (DDD/value-object variant) is **not** touched — no catalyst module extends it.
- **catalyst-cli generator** — the repository template emits all five type arguments on the `extends` clause (`<Model, <Read>, <Bc>Create<Module>Input, <Bc>Update<Module>ByIdInput, <Bc>Update<Modules>Input>`); the Create/UpdateById input name strings (today built only inside the M2M-import guard) are now built unconditionally. The five write-side service templates drop `payload: any` and type the payload with the correct Create/Update input (the bonus: real end-to-end type safety from service to repository).
- **catalyst backend regeneration** — regenerate the affected backend modules so the 21 generated `*.repository.ts` and ~66 write-side services adopt the new typed contract; re-run the type-check to confirm TS2416 is gone.
- No runtime behavior changes. Masking and bcrypt-hashing of `secret`/`password` are **preserved unchanged** (governed by `BR-OAUTH-APPLICATION-001`).

## Capabilities

### New Capabilities

- `repository-write-input-generics`: the type-safe write-side contract of the generated persistence layer — the base repository exposes Create/UpdateById/Update input generics (backward-compatible defaults), generated repositories satisfy the post-write hook contract without TS2416 even for masked-field aggregates, and generated write services are typed by their corresponding Create/Update input instead of `payload: any`, all while preserving the existing masking/hashing behavior.

### Modified Capabilities

- (none — there is no existing spec capability whose requirements change; this introduces a new capability)

## Business rules affected

- `BR-OAUTH-APPLICATION-001` — **mantiene**. The change is type-only and behavior-preserving: the `secret` of `OAuthApplication` stays bcrypt-hashed on write, masked to `undefined` on read, and compared but never returned legibly. The rule's masking semantics are in fact the **root cause** the type split must respect (the optional-on-read / required-on-create shape of `secret` is exactly what breaks the bivariant override). The fix tightens compile-time types and does not touch `type: 'password'`, the field-schema, the handlers, or the seeder guard the rule governs. Referenced, not modified — no derogation, no exception.

### Nuevas

None.

## Harness rules applicable

The change touches generated files under `backend/src/@app/**` (repositories and write-side services) and the upstream base class in `@aurorajs.dev/core-back` (outside this repo's `byPath` globs). Active rules whose `byPath` patterns match the touched paths:

- `HR-CODEGEN-001` (blocking) — **COMPLY**. The fix originates in the generator (template) and in upstream core-back, then regenerates the `@aurora-catalyst-generated` files; no shadow module is introduced and the generated files are not hand-edited outside the regeneration. Editing the affected backend files happens only as the regeneration output.
- `HR-MODES-001` (informational) — **COMPLY**. This is **Framework mode** work: a reusable base-class generalization plus a generator change for every consumer, not a one-off solution-mode patch.
- `HR-ACL-001` (blocking, content-blocked) — **COMPLY**. No `as unknown as` double cast is introduced. The generated repositories continue to import the canonical input types (`OAuthCreateApplicationInput`, `IamUpdateAccountByIdInput`, …) directly from `@api/graphql`; the type split removes the need for any cast, it does not add one.
- `HR-BARRELS-001` (informational) / `HR-BARRELS-002` (blocking) — **COMPLY**. No import-graph or barrel changes are made in the affected files; imports remain deep/canonical as the generator already emits them.
- `HR-FLOWS-001` (blocking) — **COMPLY**. No protocol-flow transport/dispatch is touched; this change is confined to aggregate repositories and their write services.

## Impact

- **Upstream package `@aurorajs.dev/core-back`** (`aurora-core-back`, consumed via `file:../../aurora-core-back`, imported from `dist`): the base class `sequelize-catalyst.repository.ts` gains three defaulted generics threaded through six write methods and their hooks. **Build dependency**: after editing core-back `src`, you MUST `pnpm build` core-back (`rimraf dist && tsc`) before the backend's tsc sees the new `.d.ts` — otherwise stale types produce misleading "no overload matches" errors.
- **Generator `@aurorajs.dev/catalyst-cli`** (`aurora-catalyst-cli`): the repository template and five write-side service templates (`create` single + bulk, `update-by-id`, `update` bulk, `update-and-increment`, `upsert`).
- **This repo (`aurora-catalyst/backend`)**: 21 generated `*.repository.ts` extend the base (6 override M2M hooks: IamAccount, IamRole, IamTenant, IamPermission, OAuthApplication, OAuthClient — 2 currently fail TS2416, 4 compile only by luck); ~66 write-side services regenerated; 4 bounded contexts affected (iam, o-auth, hub, library). The fix removes TS2416 and replaces `payload: any` with the real Create/Update input types.
- **Blast radius (verified, benign)**: zero hand-written direct `repository.create(...)`/`.updateById(...)` callers pass read-shaped aggregates; all hand-written service/handler callers (seeders incl. `IamBootstrapSeeder`, bridges/adapters, o-auth flow services) pass objects structurally compatible with the strict input types. Because the new generics default to `Aggregate`, only the generated repositories (which opt into the five-argument form) tighten; everything else is unchanged.
- **Cross-repo planning note**: the implementation spans three repositories (core-back, catalyst-cli, aurora-catalyst/backend), but OpenSpec planning is repo-local to `aurora-catalyst` (`allowedEditRoots` = aurora-catalyst only). The core-back and catalyst-cli edits are part of this change even though they are tracked from this repo's planning artifacts.
