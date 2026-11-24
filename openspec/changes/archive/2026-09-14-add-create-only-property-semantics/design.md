## Context

See `proposal.md — Why` for the motivation. This section records only the measured state the
approach has to fit into. Every line below was verified in this worktree (base `a8ccbcf4a`); the
line numbers are from that base.

1. **The flag's runtime enforcement is operation-blind.**
   `packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.ts:86` runs
   `if (field.readonly === true) { errorSink.push(...); continue; }` inside the per-field loop, after
   the `continue` that skips absent keys and BEFORE the type-handler lookup. `sanitizeRecord` has no
   parameter carrying the operation, and neither `@Sanitize` nor `@ApplySchema`
   (`decorators/sanitize.decorator.ts`, `decorators/apply-schema.decorator.ts`) knows one:
   `ApplySchemaOptions` is `{ schema, payloadIndex? }`.
2. **The write contracts are produced by ONE predicate.** The three GraphQL input blocks
   (`backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta`
   lines 140 / 165 / 190) and the three write DTOs all call
   `it.filters.isAllowProperty(..., { allowAutoIncrement: false, allowReadonly: false, ... })`.
   `isAllowProperty` is `packages/cli/src/generator/domain/property-mappers.ts:446-476`; the
   `readonly` gate is one line (`:471`).
3. **The form emits the whole model.**
   `.../frontend/module/__module_name__/features/__module_name__-form.component.ts.eta:499` is
   `this.save.emit(this.model() as unknown as <aggregate>)`. The component already receives the mode
   (`:321`, `readonly mode = input.required<'new' | 'edit'>()`) and already emits a conditional
   `disabled()` statement inside the `form()` schema callback (`:454`).
4. **Upsert reuses the update-by-id input.**
   `.../application/upsert/…upsert-__module_name__.handler.ts.eta:53` types its payload
   `Update<Module>ByIdInput`. `upsert` IS an accepted `excludedOperations` value
   (`packages/cli/src/generator/utils/path-allowed.ts:109`).
5. **The flag's spelling has three consumers, not one.** `packages/cli/src` reads
   `property.readonly` in 7 real places (`sheets/transformers/property-transformer.ts:101,133`,
   `generator/domain/property-predicates.ts:32`, `property-mappers.ts:471,700`,
   `property-validators.ts:33,84`), plus 3 template sites
   (`partials/form/field-label.eta:5,29`, `partials/fields/enum-field.eta:18`,
   `.../domain/…field-schema.ts.eta:43`). The two `.readonly` hits in
   `generator/utils/code-gen.ts:105,119` are the TypeScript `readonly` MODIFIER, not the flag.
   `packages/core-back/src` declares it once (`shared/type-handler.types.ts:65`). This repo's
   `blueprint/**/*.aurora.yaml` carries 33 occurrences, and 7 generated `*.field-schema.ts` under
   `backend/src` carry the emitted key.
6. **The CLI does not read the official grammar.**
   `packages/cli/src/generator/domain/schema-loader.ts:83-108` (`validateSchema`) checks seven
   required top-level keys, the `front` block and the property types, then casts. `aurora-2.0.json`
   lives in a separate repository and declares `"additionalProperties": false`.
7. **Inherited decisions that constrain this change** (from
   `openspec/changes/archive/2026-08-20-non-editable-field-codegen/design.md`): **D4** — exclusion,
   not "optional", in the write inputs; **D14** — reject, never discard in silence; **D15** — the
   enforcement point is `sanitizeRecord`, not a pipe, a guard, an interceptor or the generated
   handler; **D17** — `core-back` is a published shared library: additive public surface, inventoried
   consumers, an explicit version bump, and publishing is the user's step.

## Goals / Non-Goals

**Goals:**

- Express "editable only at creation" once, in the YAML, and have the generator produce BOTH the
  form lock and the update guard with no hand-written code (T-27 AC #3 and AC #4).
- Keep the runtime enforcement in the one place that already owns it (`sanitizeRecord`), extended
  with the minimum information it lacks: the operation.
- Rename the flag to `readOnly` without ever letting a consumer silently lose a write guard.
- Leave every already-generated module byte-for-byte unchanged when it declares neither flag.

**Non-Goals:**

- Migrating the three hand-written guards (`iam/account`, `hub/app`, `tools/custom-field-*`). See
  D9.
- Making `upsert` work with a `createOnly` property. See D6 — it is refused at generation time.
- Conditional or state-machine immutability ("frozen once the order is confirmed"). No YAML
  declaration can see the record; those stay hand-written.
- Closing the mass-assignment gap. `sanitizeRecord` is still not a whitelist
  (`sanitize-record.function.ts` shallow-clones the payload); that is a separate change, unchanged
  here.
- Regenerating any module in this repo. See D11.
- Publishing `@aurorajs.dev/core-back@2.5.0` or the SchemaStore entry. Both are user release steps.

## Decisions

### D1: a NEW property `createOnly`, not a variant of `readonly`

The anti-proliferation filter (T-27 AC #2) was run mechanism by mechanism. None of the existing ones
expresses the intent:

| Mechanism | Verdict | Why |
| --------- | ------- | --- |
| `readonly: true` | No | Rejects the key in EVERY write, create included (`sanitize-record.function.ts:86`). The field could never be created. |
| `readonly` widened to an enum (`true \| 'create'`) | No | 7 truthy checks in the CLI would read `'create'` as "never writable" and break create. It also breaks the sheets round trip: `parseBooleanValue` (`property-transformer.ts:133`) coerces the cell to a boolean. |
| `nullable` / `defaultValue` / `autoIncrement` / `primaryKey` / `index` | No | They shape the COLUMN, not who may write it. |
| Existing `FieldSchema` keys and `@ApplySchema` options | No | None of them knows the operation — that is precisely the missing information, added in D3. |
| `widget.*` | No | UI only. The API would keep accepting the change, which is the worse half of the bug. |
| `conflictUpdateFields` | Partial, rejected | Upsert-only, and it expresses a SILENT discard, which D14 forbids. |
| `excludedOperations` | Partial, rejected | It removes the whole update operation, not one field. An aggregate with one frozen field and ten editable ones would lose its update endpoint. |
| `excludedFiles`, `.origin`, business rules, harness rules | No | None of them changes what the generator emits for a property. |

The archived change `non-editable-field-codegen` neither studied nor deferred this variant, so there
is no prior decision to honor or reverse.

Alternative rejected: **no new flag, document the hand-written recipe instead.** That is the status
quo, and the status quo has already produced three incompatible implementations of one invariant
(see `proposal.md — Why`). Documenting a recipe does not make the fourth implementation consistent
with the first three.

### D2: semantics A — the key stays in create, disappears from update

Chosen and consented: the key is present in the create input, in the create-many input and in the
create DTO; absent from the update-by-id input, from the bulk update input and from both update
DTOs. This follows **D4** of the archived change (exclusion, not "optional"): the public schema must
not advertise as modifiable something that is never accepted.

Alternative rejected: **keep the field optional in the update inputs and reject it at runtime only.**
It would keep the SDL smaller to diff, but it leaves the published contract lying — a client reading
the schema would believe the field is modifiable, and would find out otherwise only at runtime. That
is the exact incoherence D4 removed for `readOnly`.

### D3: the operation reaches the pipeline as an ADDITIVE option on the decorator, defaulting to `create`

`sanitizeRecord` gains an operation parameter, supplied by `@Sanitize` / `@ApplySchema` through a new
optional `operation?: 'create' | 'update'` on their options object. Absent ⇒ `'create'`.

Why that default, and not `'update'` or a required argument:

- It is the only value that makes the change INERT for every already-generated module. A schema with
  no `createOnly` entry behaves identically under either value, and one with a `createOnly` entry
  reaching an undecorated-operation handler is by construction a create handler.
- A required argument would be a breaking signature change on a published package's public surface,
  for a feature nobody uses yet (D17's bar: additive and backward compatible).

Why the decorator and not a heuristic: inferring the operation from the payload (for example "it has
an `id`, so it is an update") is exactly the kind of runtime guess that produces a silent wrong
answer; upsert, create-with-client-supplied-id and bulk create all break it.

This keeps **D15** intact: the enforcement point is still `sanitizeRecord`. The alternatives D15
rejected (a global `ValidationPipe`, a REST guard or interceptor, validation inside the generated
handler) are rejected again here for the same reasons, and the handler one doubly so: emitting a
guard into every update handler of every aggregate is precisely the hand-written duplication T-27
exists to remove.

### D4: the generator emits the object form of `@ApplySchema` on the two update handlers only

`backend-module-generator` requires the array form with no `payloadIndex`. Passing the operation
needs the object form, so that requirement is narrowed rather than silently broken: the array form
stays the default everywhere, `payloadIndex` is still never emitted, and the object form appears on
exactly two handlers of exactly the aggregates that declare a `createOnly` property.

Alternative rejected: **a second decorator, `@ApplySchemaUpdate`.** It avoids touching the existing
requirement, but it doubles the decorator vocabulary for one boolean and leaves two decorators that
must be kept in lockstep forever.

### D5: `readOnly` and `createOnly` together is a LOAD-TIME error, not a precedence rule

Picking a winner (for example "readOnly wins") would silently change the contract the author wrote,
and the author would never learn which of their two declarations was ignored. The loader fails,
naming the file and the property, before any file is written — the same shape as the existing
unknown-type rejection (`schema-loader.ts:111-121`), which was introduced for the same reason.

The runtime keeps a defensive fallback (apply the stricter `readOnly` and warn) for a hand-authored
`FieldSchema` that never passed through the loader, but that path is a safety net, not the contract.

### D6: `createOnly` + a non-excluded `upsert` FAILS at generation time

Measured (Context 4): the upsert handler types its payload with the update-by-id input. Once
`createOnly` is removed from that input, upsert becomes structurally unable to set the field on the
INSERT half of its own operation — and for a `nullable: false` column with no default, upsert could
never create a row at all.

Three options were weighed:

1. **Give upsert a create-shaped input.** The correct long-term answer, and out of scope: upsert's
   payload type, its service, its resolver and its controller all change, and its semantics ("the
   same input describes both halves") is exactly what makes an asymmetric field hard. It is a change
   of its own.
2. **Emit it anyway and let it break at runtime.** Rejected: a generated module whose upsert cannot
   populate its own column is a silent trap, and the failure surfaces far from its cause.
3. **Refuse at generation, with a remedy in the message.** Chosen. `excludedOperations: [upsert]` is
   an existing, documented escape hatch (`path-allowed.ts:109`), so the remedy is one line of YAML
   and costs the author nothing when they were not using upsert — which is the common case.

### D7: the form disables in edit mode with `disabled()`, and the payload drops the key

Two separate emissions, both needed:

- **`disabled(path.<field>, { when: () => (this.transportMode() ?? this.mode()) === 'edit' })`**
  inside the `form()` schema callback, beside the conditional `disabled()` the generator already
  emits at `:490`. `transportMode` is the optional create/update transport input described in
  `specs/frontend-module-generator/spec.md`, falling back to `mode()` when unbound. A read-only
  marker is NOT used: it was measured in this project that the read-only marker is silently dropped
  on non-native controls, which would leave the field editable with no error at all.
- **Key removal from the emitted payload in edit mode.** The template emits the whole model
  (`:499`), and the update input no longer declares the field, so an edit that still sent it would
  fail GraphQL validation. The emitted shape is a destructure-and-rest of the model, mirroring the
  pattern the template already uses for embedded i18n fields (`:480`), with the key omitted — never
  set to `null`, which the pipeline would reject on a `nullable: false` field.

The property STAYS in the model and in the visible field list, unlike a `readOnly` property, which is
filtered out of both (`property-filters.ts:433,488`). That is what makes the current value visible in
edit mode and the control required in create mode.

Alternative rejected: **emit a second, edit-only form component.** It doubles the surface the
`.origin` reconciliation has to merge and forks the hand-written form body region in two.

### D8: the compatibility window lives in BOTH layers, and the runtime layer is the load-bearing one

A window in the CLI loader alone would be a trap. The key does not stop at the YAML: the CLI writes
it into every generated `*.field-schema.ts`, and the runtime reads it back at
`sanitize-record.function.ts:86`. Seven such files in THIS repo carry `readonly: true` today, and an
external project's count is unknown by construction. If `core-back` read only `readOnly`, a consumer
who upgrades the package without regenerating keeps the old key, the branch never matches, and **the
guard stops firing with no error anywhere** — the field silently becomes writable. A write guard that
disappears quietly is strictly worse than one that never existed, because the contract still says it
is there.

So:

| Layer | Canonical | Deprecated alias | On the alias |
| ----- | --------- | ---------------- | ------------ |
| YAML → CLI loader | `readOnly` | `readonly` accepted | normalized in memory; ONE warning naming file + property + remedy |
| `FieldSchemaScalar` → `sanitizeRecord` | `readOnly?` | `readonly?` kept, marked `@deprecated` | effective value: the canonical key alone, or the deprecated key alone; when BOTH are declared and DISAGREE, the STRICTER value wins (`true` if either says `true`) — never the canonical spelling unconditionally, which would let a `readOnly: false` + `readonly: true` entry silently become writable; ONE deduplicated warning per field path either way |
| Emitted `*.field-schema.ts` | `readOnly` only | never emitted | — |

**Who warns**: the CLI at generate time for the author, and the runtime at first use for the
operator of a project that upgraded without regenerating. Two audiences, two moments, because the
author cannot fix the runtime's problem and the operator does not run the CLI.

**When it closes**: the next MAJOR of BOTH artifacts — `@aurorajs.dev/core-back@3.0.0` and the next
`@aurorajs.dev/catalyst` major — never on a minor or a patch. That is recorded in
`TYPE-HANDLERS.md`, in `.claude/skills/catalyst-schema/types-reference.md` and in the
`aurora-2.0.json` key descriptions, so the answer is found without reading a changelog. Removing the
alias is its own change; this one only deprecates it.

**Why the alias is not rejected**: D14 ("reject, never discard in silence") governs CLIENT PAYLOADS.
A schema authored or generated before the rename is not a client payload. Rejecting it would break
every un-regenerated consumer at boot instead of warning them.

**Why deduplicate the runtime warning**: `sanitizeRecord` runs on every write. An undeduplicated
warning would produce one log line per write per field, which trains operators to filter the channel
the warning needs.

### D9: `iam/account` COEXISTS — no migration, no follow-up task (T-27 AC #5)

`BR-IAM-ACCOUNT-002` and the `409 ConflictException` at
`backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:72` stay exactly
as they are. Three reasons, in order of weight:

1. **The error codes differ on purpose.** `createOnly` answers `400 BadRequest` through the pipeline;
   the account rule deliberately answers `409` with a translated message and placeholders. Adopting
   the flag would change a documented public error code and a translated message for no functional
   gain.
2. **The hand-written guard already covers more.** It fires on the bulk update as well as by-id, and
   it compares against the PERSISTED value, so sending the SAME type is accepted. `createOnly`
   rejects the key's mere presence — a client that echoes the unchanged value back would start
   failing.
3. **Nothing is duplicated by coexisting.** The account keeps one implementation, not two; the flag
   is simply not adopted there.

`hub/app` and `tools/custom-field-definition` / `custom-field-option` coexist for the same reason,
plus a sharper one for `hub/app`: `BR-HUB-APP-013` mandates a SILENT strip, and adopting the flag
would turn it into a `400` — a real behavior change for its clients, which needs that rule derogated
and replaced in a change of its own.

### D10: `core-back` is a published shared library — additive surface, `2.5.0`, published by the user

Per **D17**. Current version `2.4.0` (`packages/core-back/package.json`). The change is a MINOR:

- Type change: additive and backward compatible (`readOnly?`, `createOnly?` are optional; `readonly?`
  is retained).
- Runtime change: new behavior that is inert for any schema declaring no `createOnly` entry, and
  identical for any schema declaring `readonly` or `readOnly`.

Consumers inventoried: `backend/package.json` uses `workspace:*` and sees the bump immediately; the
CLI scaffold template (`packages/cli/src/templates/backend/application/package.json:32`) declares
`^2.4.0` and is raised to `^2.5.0`, because a project scaffolded on `^2.4.0` could resolve a runtime
that lacks the `operation` option while its generated handlers pass it; external consumers cannot be
inventoried, which is the case this decision states explicitly rather than assuming "only this app".

**Publishing `2.5.0` is a release step for the user, not for this change.** Raising the scaffold floor
is only a valid contract once the version is actually on the registry; until then a freshly
scaffolded project cannot install. Flagged as blocking in `tasks.md`.

### D11: this repo renames its YAML and its emitted keys, and regenerates NOTHING

The 33 `blueprint/**/*.aurora.yaml` occurrences are renamed, and the `readonly:` key is renamed IN PLACE
in the 7 generated `*.field-schema.ts` files that carry it. No module is regenerated.

- A regen of seven modules is a blast radius this change does not need to prove anything, and it
  collides with T-21's in-flight regeneration of the cross-BC modules.
- Editing a generated file directly is exactly what `HR-CODEGEN-001` prescribes (generated files are
  editable; `.origin` reconciles), and the structural fix is going to the generator regardless.
- Renaming the emitted key by hand rather than leaving it keeps this repo off the deprecation warning
  while still exercising the compatibility window for every EXTERNAL consumer, which is where the
  risk actually lives.

Alternative rejected: **leave the emitted keys alone and rely on the alias in-repo too.** It would
prove the window works, at the cost of a permanent warning in this repo's own logs and tests — noise
that trains everyone to ignore the channel (see D8).

### D12: test strategy and runners

TDD is mandatory (red → green → refactor) for every hand-written change.

| Area | Runner | Scope |
| ---- | ------ | ----- |
| `packages/cli` | `pnpm cli:test` (= `pnpm --dir packages/cli test`; `pnpm --filter` does NOT work — the package is deliberately not a workspace member) | loader validations, predicates, mappers, and codegen assertions over the emitted text |
| `packages/core-back` | `pnpm core:test` (= `pnpm --filter @aurorajs.dev/core-back test`) | `sanitize-record.function.spec.ts` beside its subject, plus the decorator options |
| `aurora-json-schema` | that repo's own `npm test` | positive and negative ajv fixtures |

Codegen behavior is tested at the `.eta`/generator level, never over a regenerated file: a
`@aurora-catalyst-generated` artifact is overwritten by the next `catalyst generate`, so a test over
it asserts nothing durable. The existing `packages/cli/test/codegen/{backend,frontend}/readonly-*.test.ts`
files are the pattern to follow.

Each new test must fail for the RIGHT reason before its implementation exists — a test that would
pass with the bug in place (for example asserting that a string contains `createOnly` when the
fixture never declares it) is a defect to fix, not coverage.

### D13: the official grammar is a SEPARATE branch and PR in `aurora-json-schema`

`aurora-2.0.json` lives in `git@github.com:avvale/aurora-json-schema.git`, not in this repo, and it
is not on this worktree's edit path. Its change — add `createOnly`, rename `readonly` to `readOnly`
while keeping the old key accepted and marked deprecated, and add positive and negative fixtures —
is declared as a task here and executed there.

It is NOT a blocker for the feature: measured, the CLI never loads the file (Context 6). It IS a
blocker for the authoring experience, because `additionalProperties: false` makes an editor flag both
new keys as errors. Publishing the updated grammar to SchemaStore is a further, separate step.

## Risks / Trade-offs

- **[A consumer upgrades `core-back` without regenerating and loses the guard]** → The entire reason
  the window exists in the runtime layer (D8). Mitigated by keeping `readonly?` readable, by the
  deduplicated warning, and by a test that asserts a schema declaring ONLY the deprecated key still
  produces the `400`.
- **[The deprecation warning is ignored and the window never actually closes]** → The removal target
  is written in three documents rather than in a changelog, and the alias is marked `@deprecated` in
  the type so every consumer's editor surfaces it at the call site.
- **[An aggregate adopts `createOnly` and its existing REST clients start getting `400`]** →
  Declared as BREAKING-on-adoption in `proposal.md`. No aggregate adopts it in this change, so the
  first adopter owns the announcement. The `.origin` diff of that adoption makes the removed input
  fields visible in review.
- **[The object-form `@ApplySchema` on two handlers drifts from the array form elsewhere]** →
  Narrowed in the `backend-module-generator` delta spec with an explicit scenario on BOTH sides (the
  two handlers that change and the ones that must not), so a regression is a failing spec scenario
  rather than a code-review opinion.
- **[`isAllowProperty` gains a fourth boolean and becomes hard to read]** → It already carries
  `allowAutoIncrement`, `allowReadonly` and the relationship allowances; one more sibling is
  consistent with the shape rather than a new pattern. The alternative — a separate predicate per
  surface — would fork the six call sites that must stay in lockstep.
- **[Renaming `Property.readonly` breaks a caller outside the 10 known sites]** → The rename is done
  by the type: removing `readonly?` from `Property` turns every missed reader into a TypeScript
  error, not a silent `undefined`. `pnpm cli:build` is the gate, and the `--noEmit` check is part of
  the task list because a passing test run does not prove compilation of untested files.
- **[The i18n / sheets round trip loses the flag]** → `property-transformer.ts:101,133` is the only
  round-trip site; it is renamed in the same commit and covered by an existing sheets test file.
- **[The skill documentation cannot be written by a dispatched frontier worker]** → Measured
  constraint: the frontier lane's settings do not grant edits under `.claude/`. The documentation
  task is marked in `tasks.md` as local-lane / interactive only, so a headless attempt does not end
  in `needs-guidance`.

## Known limitations and deferred work

Gaps kept out of this change's scope, either tracked as their own Backlog task or accepted as
pre-existing, unfixed behavior.

- **T-76 — the `operation` gate does not follow relation recursion.** An aggregate with no
  `createOnly` property of its own, but with a relation to an aggregate that does, emits its own
  update handlers in array form (`operation` stays at its `'create'` default). `sanitizeRecord`
  (`sanitize-record.function.ts`) already threads `operation` correctly through the RUNTIME
  recursion into a nested relation; the gap is at the GENERATOR, which never decides that a parent's
  update handler should declare `operation: 'update'` because a RELATED schema carries `createOnly`.
  The nested aggregate's `createOnly` key is therefore accepted when written through the parent's
  update, even though the nested aggregate's OWN update handler rejects the same key directly — an
  asymmetry against the recursion the runtime actually performs. Deciding the correct scope (mirror
  the relation graph vs. keep the guarantee aggregate-local) changes the SHAPE of a generation-time
  guarantee, so it is gated behind the Architectural Artifact Gate and needs explicit human consent
  before implementation. Tracked as T-76.
- **T-77 — `readOnly` + embedded `isI18n` is not rejected at load time.** `isAllowProperty`
  (`property-mappers.ts`) returns early on the `property.isI18n && i18nStrategy !== 'table'` branch,
  BEFORE it ever reaches the `readOnly` gate, so a property declaring both stays in the create input,
  both update inputs and all three DTOs, while `makeScalarEntry` still emits `readOnly: true` on the
  field-schema entry — every write is then rejected by the runtime with a `400` on a key the public
  contract advertises as writable. This is PRE-EXISTING: this change adds the equivalent load-time
  rejection for `createOnly` + `isI18n` (`schema-loader.ts`), but the sibling `readOnly` + `isI18n`
  gap was never gated and is not closed here. Tracked as T-77.
- **`readOnly` + `autoIncrement` is inert — pre-existing, not fixed here.**
  `buildFieldSchemaEntries` (`property-mappers.ts:550`) skips every `autoIncrement` property before
  it reaches `makeScalarEntry` unconditionally — the same skip this change relies on to justify
  refusing `createOnly` + `autoIncrement` at load time also silently strips `readOnly` from an
  `autoIncrement` property's emitted entry, with no equivalent load-time rejection. This predates the
  change; it is not introduced by it, and it is not fixed in this change.
- **No generation-time `core-back` version check.** Nothing in the CLI verifies that the target
  project's installed `@aurorajs.dev/core-back` actually supports the `operation` option before
  emitting the object-form `@ApplySchema`/`@Sanitize`. Measured with TypeScript 5.9.3: a type-checked
  build against a `core-back` older than 2.5.0 fails with TS2353 on the object-form
  `@ApplySchema({ schema, operation: 'update' })`; only a transpile-only build ignores the option
  silently. Accepted per D10: publishing `core-back@2.5.0` is the user's release step, not a
  generation-time guarantee this change makes.
- **The sheets pull discards pivot-row edits when a pivot already exists — pre-existing, not
  introduced here.** `sheet-to-yaml.ts:281-284`: `mergePivotsIntoProperties` silently drops edits to
  a pivot sheet row whenever the owning many-to-many property already carries a `relationship.pivot`
  block in the YAML being merged into. `validatePropertyFlags`'s recursion into pivot
  `aggregateProperties` validates whatever ends up written to disk, so a discarded pivot edit is
  simply never seen by the `createOnly`/`readOnly` rules — a pre-existing gap in the pull merge,
  unrelated to this change.
- **T-81 — from the sheet alone, a new module cannot keep `createOnly`.** `readModuleSheet` validates
  the final schema with `validatePropertyFlags` and takes `excludedOperations` only from the existing
  YAML (`existingSchema?.excludedOperations`). A new module has no existing YAML, and a pivot that
  exists only in the sheet has no `excludedOperations` either; the sheet has no column for that key.
  So any `createOnly` row there is refused under the `createOnly` + `upsert` rule. The printed remedy
  offers two options: add `upsert` to `excludedOperations`, or drop the flag. Only dropping the flag
  can be done from the sheet; keeping `createOnly` requires editing a YAML file. Tracked as T-81.
- **"The persisted row carries the value" is verified only at the pipeline level.** The
  `create-only-property-semantics` spec's "Creating a record supplies the value" and "Create-only
  field is accepted on a create" scenarios are covered by `sanitizeRecord` unit tests asserting the
  sanitized payload keeps the key — there is no end-to-end test that a real repository write actually
  persists it. Consistent with the rest of the `FieldSchema` pipeline (persistence is the Drizzle
  column's own concern, unrelated to this flag), but it means the "persisted row" language in that
  spec is proven only up to the boundary `sanitizeRecord` itself owns.

## Migration Plan

1. `core-back` first (type + effective-value read + operation gate + decorator option + docs), with
   its tests. It is additive; nothing depends on the CLI yet.
2. CLI loader and model (rename, normalization, the two load-time errors, the upsert refusal), with
   its tests. The type-level rename is what surfaces every remaining reader.
3. CLI templates (write contracts, field-schema emission, update-handler decorator, form lock and
   payload exclusion), with codegen tests.
4. This repo's YAML rename and the in-place key rename in the 7 emitted `*.field-schema.ts`.
5. `aurora-json-schema` branch and PR.
6. Documentation, skill registry regeneration and the packager mirror.

**Rollback**: cheap and total. Dropping the flag from a YAML and regenerating restores the update
inputs; the runtime flag does nothing when no schema declares it; the deprecated alias means a
rollback of the CLI alone does not break a runtime that already shipped. What survives a rollback is
the `operation` option on the decorator and the upsert/`createOnly` rule, both additive.

## Open Questions

- Whether upsert eventually gets a create-shaped input, which would let D6's generation-time refusal
  be lifted. Deferrable: the refusal is a fail-fast, so lifting it later is purely additive and
  changes no requirement written here.
- Whether the deprecated `readonly` alias should also be removed from the CLI in the same major as
  `core-back@3.0.0`, or one major earlier. Deferrable: both spellings are accepted for the whole
  current line either way, and the answer changes no spec in this change.
