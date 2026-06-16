## Context

The persistence layer of every Aurora Catalyst aggregate is a CLI-generated `*.repository.ts` that extends `SequelizeCatalystRepository<ModelClass, Aggregate>` from `@aurorajs.dev/core-back` (`aurora-core-back/src/infrastructure/persistence/sequelize/repositories/sequelize-catalyst.repository.ts`). The base class declares the full read/write surface (`paginate`, `find`, `create`, `updateById`, `update`, `upsert`, …) plus a post-write **hook** per write method (`createdAggregateHook`, `updatedByIdAggregateHook`, …). The default hook bodies are empty; a generated repository overrides them only when the aggregate has a many-to-many relation, to attach the related ids after the row is written.

Today the base class has a single domain generic `Aggregate`. That one type stands in for three structurally different shapes:

- the **READ** type (e.g. `OAuthApplication`) — has `rowId`; the masked-on-read field is optional (`secret?`);
- the **CREATE** input (e.g. `OAuthCreateApplicationInput`) — has the M2M ids (`clientIds`), `secret` is **required**, no `rowId`;
- the **UPDATE** inputs (`OAuthUpdateApplicationByIdInput`, `OAuthUpdateApplicationsInput`).

A generated repository overrides `createdAggregateHook(aggregate: OAuthCreateApplicationInput, …)` so it can read `aggregate.clientIds`. TypeScript checks method-override parameters **bivariantly**: an override is accepted if the parameter type is assignable in *either* direction relative to the base. Normally `OAuthApplication → OAuthCreateApplicationInput` is the direction that saves it. But the field masked on read (`secret`, governed by **BR-OAUTH-APPLICATION-001**, and the nested `user.password` on `IamAccount`) is optional in the read type and required in the create input, so that direction fails; the reverse (`CreateInput → ReadType`) already fails because the create input lacks `rowId`. With neither direction assignable, the compiler emits **TS2416**. The proof the masked field is the culprit: `OAuthSequelizeClientRepository` overrides the same hook with `OAuthClient`, has no secret, and compiles. `nest build` (SWC) skips type-checking so it never surfaced; `nest start --watch` (tsc) does, and the `feat/datetime-type` recompile exposed it.

This is **Framework mode** work: Aurora controls the base class, the generator, and every consumer repository, so the right fix is to generalize the contract once and let the generator propagate it, rather than patch the two failing files.

## Goals / Non-Goals

**Goals:**

- Eliminate TS2416 in every generated repository that overrides a write-hook with a write-input type, including the masked-field cases (`OAuthApplication`, `IamAccount`).
- Make the base class express the three write roles explicitly, with defaults that keep existing two-argument subclasses compiling unchanged (backward-compatible generalization).
- As a bonus, give the generated write-side **services** real static type safety by replacing `payload: any` with the corresponding Create/Update input type, so a mistake in the service-to-repository handoff is caught at compile time.
- Preserve all runtime behavior, especially the masking and bcrypt-hashing of `secret`/`password` (BR-OAUTH-APPLICATION-001).

**Non-Goals:**

- No change to the read-side methods (`paginate`/`find`/`findById`/`get`/`count`/`max`/`min`/`sum`) or to `delete`/`deleteById`.
- No change to the sibling class `SequelizeRepository` (the DDD/value-object variant); no catalyst module extends it.
- No change to GraphQL input/output types, field-schemas, handlers, decorators, or any runtime data flow.
- No frontend changes.
- No new business rule and no derogation of an existing one.

## Decisions

### Decision 1 — Split the conflated `Aggregate` generic into three defaulted write-input generics

The base class signature becomes:

```ts
export abstract class SequelizeCatalystRepository<
  ModelClass      extends object,
  Aggregate       extends Record<string, any> = Record<string, any>,
  CreateInput     extends Record<string, any> = Aggregate,
  UpdateByIdInput extends Record<string, any> = Aggregate,
  UpdateInput     extends Record<string, any> = Aggregate,
> { ... }
```

Each write method and its hook is re-typed against the role it actually plays:

| Method                | Hook                                | Generic        |
| --------------------- | ----------------------------------- | -------------- |
| `create`              | `createdAggregateHook`              | `CreateInput`  |
| `insert`              | `insertedAggregateHook`             | `CreateInput[]`|
| `upsert`              | `upsertedAggregateHook`             | `CreateInput`  |
| `updateById`          | `updatedByIdAggregateHook`          | `UpdateByIdInput` |
| `update`              | `updatedAggregateHook`              | `UpdateInput` (bulk) |
| `updateAndIncrement`  | `updateAndIncrementAggregateHook`   | `UpdateInput` (bulk) |

**Why this works for the masked-field case:** the generated repository now extends with five explicit arguments, e.g. `SequelizeCatalystRepository<OAuthApplicationModel, OAuthApplication, OAuthCreateApplicationInput, OAuthUpdateApplicationByIdInput, OAuthUpdateApplicationsInput>`. The base `createdAggregateHook` is now typed `(aggregate: CreateInput, …)`, so the override's `OAuthCreateApplicationInput` parameter matches the base parameter **exactly** — no bivariant assignability gamble, no TS2416.

**Why the defaults are safe:** every generic defaults to `Aggregate`, so an existing `extends SequelizeCatalystRepository<Model, ReadType>` subclass resolves `CreateInput = UpdateByIdInput = UpdateInput = ReadType` — identical to today's behavior. Only subclasses that opt into the five-argument form (the regenerated repositories) tighten.

**Why the internal defaults still typecheck:** the only places the base methods read a property off the write generic are the default closures `finderQueryStatement = (aggregate) => ({ where: { id: aggregate.id } })` in `create` (line ~366) and `findArguments = { id: aggregate.id }` in `updateById` (line ~473). Every `Create*Input` and `Update*ByIdInput` declares `id: string` as required, so `aggregate.id` resolves on the new generic without a cast.

**Alternative considered — relax the override type to `Aggregate` in the generated repositories and cast inside the hook.** Rejected: it would force an `as` cast to reach `clientIds`/`roleIds`, losing type safety exactly where we want it, and a double cast would VIOLATE `HR-ACL-001`. **Alternative — disable `strictFunctionTypes` or suppress with `@ts-expect-error`.** Rejected: it silences a real contract mismatch project-wide and the suppression would have to be re-applied on every regen.

### Decision 2 — Generator emits all five type arguments unconditionally; services drop `payload: any`

The repository template (`backend/@app/__module_name__/infrastructure/sequelize/__bounded_context_name__-sequelize-__module_name__.repository.ts.eta` in `aurora-catalyst-cli`) emits the full extends clause `<Model, <Read>, <Bc>Create<Module>Input, <Bc>Update<Module>ByIdInput, <Bc>Update<Modules>Input>`. The Create/UpdateById input name strings are already constructed in the template, but only inside the M2M-import guard; they must now be built **unconditionally** for the extends clause (the formula is deterministic from `boundedContextName`/`moduleName`, so this is mechanical).

The five write-side service templates replace `payload: any` with the precise input type:

| Service template                                       | Payload type                |
| ------------------------------------------------------ | --------------------------- |
| `create/...-create-__module_name__.service.ts.eta`     | `<Bc>Create<Module>Input`   |
| `create/...-create-__module_names__.service.ts.eta`    | `<Bc>Create<Module>Input[]` |
| `update/...-update-__module_name__-by-id.service.ts.eta` | `<Bc>Update<Module>ByIdInput` |
| `update/...-update-__module_names__.service.ts.eta`    | `<Bc>Update<Modules>Input`  |
| `update/...-update-and-increment-__module_names__.service.ts.eta` | `<Bc>Update<Modules>Input` |
| `upsert/...-upsert-__module_name__.service.ts.eta`     | `<Bc>Create<Module>Input`   |

**Gotcha to honor in apply:** the i18n and upsert template paths pass a module-local variable (not `payload`) into the repository call — the emitted parameter type must match whatever variable is actually passed, not blindly `payload`. The runtime decorators `@ApplySchema` / `@Format` / `@Sanitize` wrap `descriptor.value` and do not alter the static parameter type, so tightening the service signature is statically safe and changes no runtime behavior.

### Decision 3 — Regenerate, do not hand-edit, the affected backend files (HR-CODEGEN-001 COMPLY)

The two failing files and the other 19 generated repositories plus ~66 write services are `@aurora-catalyst-generated`. After the generator change, the fix reaches `aurora-catalyst/backend` by running `catalyst generate back module` for each affected module across the four bounded contexts (iam, o-auth, hub, library), then reconciling any `.origin` files. Hand-editing the generated output would fight the next regen and VIOLATE `HR-CODEGEN-001` (blocking). The only hand-written code in this change is the core-back base class.

### Decision 4 — Test strategy and runner (TDD for the hand-written core-back change)

The base-class change is hand-written logic and Complex tier, so **TDD is active** (red → green → refactor) using core-back's own test runner. Runner: `pnpm --filter @aurorajs.dev/core-back test` (core-back's `test` script; if the package name differs at apply time, resolve it from `aurora-core-back/package.json`). The failing test, written first, is a **type-level** test: a fixture repository that extends the base with a masked-field create input (mirroring `OAuthApplication`/`OAuthCreateApplicationInput`) and overrides `createdAggregateHook` — it must fail to compile (or be asserted via a `tsd`/`expectError`-style type assertion) on the old signature and compile on the new one. A behavioral guard test confirms the default two-argument form still resolves all generics to `Aggregate`. The generator templates and the regenerated catalyst files are **not** TDD'd — they are artifacts the next `catalyst generate` overwrites; their correctness is verified by the end-to-end type-check (`tsc` / `nest start --watch`) over the regenerated backend.

### Decision 5 — Cross-repo build/link ordering is part of the change

`aurora-catalyst/backend/package.json` consumes core-back as `"@aurorajs.dev/core-back": "file:../../aurora-core-back"` and imports from `dist` (`main`/`types` point at `./dist/...`). Therefore the apply order is fixed: (1) edit + build core-back (`rimraf dist && tsc`, or its `build` script) so the new `.d.ts` is published to `dist`; (2) edit the catalyst-cli templates; (3) regenerate the backend; (4) type-check. Skipping the core-back build step leaves stale `.d.ts` and produces misleading "no overload matches" errors that look unrelated to this change. OpenSpec planning is repo-local to `aurora-catalyst` (`allowedEditRoots` = aurora-catalyst), but the core-back and catalyst-cli edits are first-class parts of this change.

### Decision 6 — Business rule BR-OAUTH-APPLICATION-001 is referenced, not modified

The change is type-only. The masked/optional-on-read shape of `secret` is the *cause* the new generics must accommodate, not something the change alters. Hashing on write, masking to `undefined` on read, and compare-only semantics stay exactly as the rule mandates. The trade-off is trivial (referenced, no derogation, no exception), so no further analysis is needed beyond recording the security re-check in tasks.

## Risks / Trade-offs

- **[Stale core-back `dist` masks the fix]** → Build core-back before the backend type-check (Decision 5); make it an explicit, ordered task so apply cannot skip it.
- **[A generated write service passes a non-`payload` variable, so a blind `payload`-typed signature would not compile]** → Decision 2 gotcha: type the parameter against the variable actually passed (notably i18n/upsert paths); verify by type-checking the regenerated output, not by inspecting the template alone.
- **[A hand-written caller relies on the old loose `Aggregate` typing and now fails to compile]** → Verified benign in the proposal's blast-radius analysis: zero direct callers pass read-shaped aggregates; service/handler callers pass structurally compatible inputs; defaults `= Aggregate` keep every non-regenerated subclass unchanged. The full backend type-check is the safety net.
- **[Regeneration drift]** → Some generated backend files may have drifted from the current template (a known catalyst hazard). Reconcile `.origin` files per the catalyst-cli workflow rather than accepting blindly; flag any non-mechanical divergence.
- **[Security regression hidden behind a type-only change]** → Although behavior-preserving, the change touches files under BR-OAUTH-APPLICATION-001's `paths`. A `/security-review` pass after regeneration confirms masking/hashing semantics are untouched (recorded as a task).

## Migration Plan

1. **core-back (TDD):** write the failing type-level test, see it fail, implement the five-generic split threaded through all six write methods + hooks, see it pass; refactor. Run `pnpm --filter @aurorajs.dev/core-back test`.
2. **core-back build:** `rimraf dist && tsc` (or the package `build` script) so `dist/*.d.ts` carries the new signature.
3. **catalyst-cli:** update the repository template (unconditional five-arg extends clause) and the five write-side service templates (typed payloads). No TDD on templates; covered by the end-to-end type-check.
4. **aurora-catalyst/backend:** regenerate the affected modules across iam, o-auth, hub, library; reconcile any `.origin` files.
5. **Verify:** run the backend type-check (`tsc` / `nest start --watch`) — TS2416 must be gone in `iam-sequelize-account.repository.ts` and `o-auth-sequelize-application.repository.ts` and nowhere reintroduced.
6. **Gates:** `/security-review` (masking/hashing untouched), then `judgment-day` dual review before archive.

**Rollback:** revert the core-back commit and rebuild `dist`; revert the catalyst-cli template commit; regenerate the backend from the prior templates. Because the generics are additive with defaults, reverting is a clean reversal with no data or API migration.

## Open Questions

None — the design is locked. The single apply-time lookup (core-back's exact `test`/`build` script names and package name) is resolved from `aurora-core-back/package.json` at implementation time.

## Outcome (as applied)

Rolled out to all **17 standard modules** (5-generic repos + typed write services). core-back + catalyst-cli changes landed; gates passed (`/security-review` PASS — masking/hashing intact, no casts; `judgment-day` APPROVED — both judges empirically proved the type-level test is a real compile-gate, not tautological). Backend `tsc` clean; core-back 77/77 and account 24/24 jest green.

**4 modules deferred as documented exceptions** — non-standard shapes where mechanical `catalyst generate` breaks. All are backward-compatible at 2 generics (the `= Aggregate` defaults), so they compile cleanly and lose only the *added* type-safety:

- `hub/app` — heavily customized (favorites / reorder / preferences with bespoke inputs); regen sidelines the customized repo to `.origin` and desyncs service↔repo.
- `hub/app-account` — has no own `aurora.yaml` (generated via `hub/app`); not independently regenerable.
- `library/book` — custom upsert handler passes `UpdateByIdInput` to an upsert that now expects `CreateInput`.
- `o-auth/credential` — write-API-excluded (internal-only create service; no public `OAuthCreateCredentialInput`).

Completing the rollout for any of these later requires hand-reconciling its customizations against the new template output, not a mechanical regen.

## Operational note (PR)

After bumping core-back, run `pnpm --filter @aurorajs.dev/core-back test` with a clean ts-jest cache (`npx jest --clearCache`) — a stale transform cache reports a false TS2416 that the change actually fixes. Backend consumes core-back via `link:` (live), consistent with `core-common`.
