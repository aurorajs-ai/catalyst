## Context

See `proposal.md` — Why. The constraints that actually shape the approach, all measured on
2026-09-14 in this worktree:

- **`operation` has exactly ONE consumer.** `sanitize-record.function.ts:238` —
  `if (field.createOnly === true && operation === SANITIZE_OPERATION.UPDATE)` — is the only place in
  all of `packages/core-back` that reads the value and changes behaviour. Its body pushes
  `buildCreateOnlyFieldRejectedMessage(fieldPath)` onto `errorSink` and `continue`s: it REJECTS with
  a `400` exactly like `readOnly`, it does not silently strip the field. Lines `:174` and `:184`
  forward the same scalar into the cardinality-one and cardinality-many recursion without
  recomputing it. Every other hit is a forward, a type declaration, a doc comment, or an unrelated
  homonym (`stampTimestamps`, `assertWhereSqlPresent`).
- **`sanitizeRecord`'s default is where `create` comes from.** `:150` —
  `operation: SanitizeOperation = SANITIZE_OPERATION.CREATE`.
- **Both decorators are one function with a union parameter, no TS overloads.** Measured in
  `apply-schema.decorator.ts` and `sanitize.decorator.ts` as they stood on that date, at `:7-40` and
  `:5-41` respectively — both files are shorter now that the union is gone. The array branch sets
  `{ payloadIndex: 0, operation: undefined }`; the object branch reads `payloadIndex ?? 0` and
  `operation` verbatim. `payloadIndex?` and `operation?` are both optional in `ApplySchemaOptions`
  and `SanitizeOptions`, and at the time of measurement neither options interface was exported from
  the package barrel (`type-handlers/index.ts` exported `ApplySchema`, `Sanitize`, `Format`,
  `SANITIZE_OPERATION`, `SanitizeOperation`, `sanitizeRecord`) — so a consumer could not name the
  type at all. The compile-time enforcement this change relies on is structural, at the call site,
  and does not need the named type; the change nevertheless re-exports both interfaces from that
  barrel, because a consumer writing its own wrapper has no other way to annotate its parameter.
- **The generation gate is a flat predicate.** `property-filters.ts:125` —
  `hasCreateOnlyProperties = (props) => Boolean(props?.some(isCreateOnly))`. It loads no schema and
  follows no relation. Four callers: the two backend update `.eta` files pass
  `it.schema.aggregateProperties`; the two FRONTEND form templates
  (`__module_name__-form.component.ts.eta:211`, `…-form-embed.component.ts.eta:204`) pass
  `formGroupFields` for a different purpose (which controls to lock in edit mode).
- **Call-site census.** `backend/src`: 211 decorator sites — 210 array form, 1 object form — and
  ZERO `@Sanitize` sites; every one of the 211 lives in a file carrying the
  `@aurora-catalyst-generated` header, spread over 71 modules in 13 bounded contexts.
  `packages/cli/src/templates/backend/packages/{iam,o-auth,hub}`: 55 sites (37 + 13 + 5), all array
  form. `packages/cli/src/templates/codegen/.../application/`: 7 emission points in 5 `.eta` files.
  `packages/core-back/.../decorators.spec.ts`: 5 array-form sites. Exactly ONE site in the whole
  repository passes a non-zero `payloadIndex`
  (`production-planning-create-production-order-position-event.handler.ts:62`, `payloadIndex: 1`,
  because `accountId` occupies argument 0).
- **Zero blast radius on existing data.** ZERO schemas declare `createOnly` today: 0 matches in
  `blueprint/`, 0 in `backend/src`. The capability landed with T-27 and has no consumer yet.
- **`@aurorajs.dev/core-back` is published.** `2.6.0`, not private, `publishConfig.access: public`.
  The owner has stated there are no external consumers and that the package will be republished.

## Goals / Non-Goals

**Goals:**

- Make the compiler, not a generation-time predicate, the thing that refuses a write handler with no
  declared operation.
- Make the guarantee's SCOPE equal to the runtime's recursion by construction, with no cross-schema
  resolution at generation time.
- Leave the repository compilable after every task, so no more than one task at a time can be in
  flight against a broken build.

**Non-Goals (design level):**

- Changing `sanitizeRecord`'s own signature (D6).
- Deciding the upsert operation from row existence (D4).
- Migrating aggregates that carry a create-only invariant by hand (`BR-IAM-ACCOUNT-002`).
- Touching `@Format`, `payloadIndex`'s optionality, or the `readonly` compatibility window.
- Publishing to npm. No agent publishes; the version decision and the publish are the person's.

## Decisions

### D1 — Remove the array form rather than deprecate it

The union parameter goes away entirely; `@ApplySchema(SomeFieldSchema)` stops compiling.

*Alternative considered — deprecate with a runtime warning.* Rejected: the failure mode being
removed IS a silent default. A `@deprecated` tag plus a console warning keeps every existing call
site running with `operation` undefined, so the defect survives exactly as long as anybody ignores
the warning. A compile error cannot be ignored, and the repository is the only consumer.

*Alternative considered — TS overloads that keep the array form but require the operation in the
object form.* Rejected: it preserves the array form, which is the thing that carries the implicit
`create`. It also multiplies the surface the tests must pin for no gain.

### D2 — `operation` is required; `payloadIndex` stays optional

The asymmetry is deliberate and it is the whole argument of this change. `payloadIndex` is
positional plumbing: the call site can read it off its own `main()` signature, and a wrong value
fails loudly and immediately (the wrong argument gets sanitized). `operation` is a semantic
declaration: nothing in the call site reveals it, and a wrong value fails SILENTLY — the guard
simply stops firing. Only the option whose omission is undetectable needs to be mandatory. Making
`payloadIndex` required as well would add a `payloadIndex: 0` token to 211 generated call sites and
buy nothing.

### D3 — The upsert handler declares `operation: 'update'`

*Evidence.* The upsert handler's payload type is already `Update<Module>ByIdInput`
(`upsert/…handler.ts.eta:53`) — the same type the update-by-id handler takes. That type omits every
`createOnly` property in all four places that generate it, each passing `allowCreateOnly: false`:
`update-__module_names__.dto.ts.eta:30`, `update-__module_name__-by-id.dto.ts.eta:30`,
`__module_name__.graphql.eta:165` and `:190`. Declaring `update` makes the runtime agree with the
contract already published instead of contradicting it.

*Documented limitation.* A frozen key is set through a CREATE, never through the upsert path. This is
not a new restriction: the upsert's own input type already omitted the key. It is recorded in the
`create-only-property-semantics` delta and in `TYPE-HANDLERS.md`, not left to be rediscovered.

*Why it is inert today and still correct.* The `create-only-property-semantics` capability already
REFUSES generation when an aggregate declares a `createOnly` property and does not exclude `upsert`,
so an upsert handler never coexists with a frozen key OF ITS OWN aggregate. What the declared
operation covers is the case that refusal cannot see: a frozen key reached through a RELATION of the
aggregate being upserted.

*Alternative considered — declare `'create'` on upsert.* Rejected: it would contradict the payload
type the generator itself emits, and it would reopen the exact hole on the nested path (a parent
upsert accepting a child's frozen key).

### D4 — Deciding the operation in the repository layer is rejected, and recorded as a possible future change

The architecturally purer answer is that only the persistence layer knows whether the row exists, so
only it can call an upsert an insert or an update. That would let a frozen key be set on the INSERT
half of an upsert. It is rejected here for two reasons: it exceeds the consented scope, and it moves
a validation concern into persistence, which would have to report a `400` upward from a layer that
today reports none. Recorded as a possible future change, not a deferred task of this one.

### D5 — `backend/src` is REGENERATED; the CLI's `packages/` templates are MIRRORED; neither is hand-edited

The 211 sites in `backend/src` are changed by
`catalyst generate back module --name=<bc>/<module> --force`, module by module. Hand-editing them is
not merely against `HR-CODEGEN-001`'s spirit — it is self-defeating: the lockfile stores a skeleton
hash per file, so a hand edit diverges 211 files and guarantees an `.origin` pair for every one of
them on the NEXT regen, forever.

`--force` is MANDATORY, not an optimisation:
`packages/cli/src/generator/engine/file-writer.ts:75` skips EVERY existing file without it
(`[INFO] <file> exist`), so a plain regen would write nothing at all in an existing module.

**Correction to the task's acceptance criterion #5.** The 55 sites under
`packages/cli/src/templates/backend/packages/{iam,o-auth,hub}` are NOT hand-authored. They are a
byte-identical MIRROR of `backend/src`, produced by `scripts/packager/backend/{iam,o-auth,hub}.mjs`
(each script copies `backend/src/@api/<bc>`, `@app/<bc>`, `@bridges/<bc>` and named bridge providers
into `packages/cli/src/templates/backend/packages/<bc>`). Verified by diffing
`backend/src/@app/iam/tag/application/update/iam-update-tag-by-id.handler.ts` against its mirrored
copy: identical. Their 55 sites are the iam (37) + o-auth (13) + hub (5) subset of the 211, so they
are already covered by the regeneration; the mirror is then REFRESHED by running the three packager
scripts. The dispatcher enforces the same conclusion mechanically — `close.ts`'s
`MIRROR_OUTPUT_PREFIX` treats a hand write anywhere under `packages/cli/src/templates/` as a hard
scope violation.

### D6 — `sanitizeRecord`'s own default is left in place

`sanitizeRecord(payload, schema, timezone?, pathPrefix = '', errorSink = [], operation = CREATE)`.
Its `operation` is the SIXTH positional parameter, behind three other defaulted ones, so making it
required would force every direct caller to spell out `undefined, '', []` first. The consented scope
is the decorators' options types, and the decorators are the supported entry point — the pipeline
documentation already warns against calling the functions directly. The delta spec therefore
requires `TYPE-HANDLERS.md` to say explicitly that the remaining default lives there and only there.

*Consequence accepted:* a hand-written direct call to `sanitizeRecord` can still omit the operation.
That surface is one function in one package, with no production caller, versus 211 decorator sites.

### D7 — `hasCreateOnlyProperties` survives; only the backend `.eta` gates go

The predicate keeps two legitimate callers — the two frontend form templates use it to decide which
controls to lock in `edit` mode, which is a genuinely conditional question about the aggregate's own
properties. Deleting it to "finish the job" would break both. What is removed is its use as the
backend decorator-form gate, and its doc comment, which today describes exactly that use, is
corrected so the next reader does not reintroduce it.

*Alternative considered — make the predicate resolve relations at generation time (the "option A"
recorded on the task).* Rejected on measured grounds: `schema-loader.ts` + `cross-schema-resolver.ts`
could do it, but the predicate would stop being pure and start doing I/O; it would need depth
bounding and cycle breaking (A relates to B, B relates to A); and a module's emitted code would
depend on files the module does not declare, so editing a child schema would silently change the
parent's output without regenerating the parent. Declaring the operation always achieves the same
scope with none of that.

### D8 — Test strategy: TDD on the hand-written half, template-level tests for the generated half

The hand-written half is `packages/core-back` (the two decorators, their spec) and `packages/cli`
(5 `.eta` files, 2 test files, 1 doc comment). Both get red-first tests.

- Runner for `packages/core-back`: `pnpm --filter @aurorajs.dev/core-back test` — jest, and
  `packages/core-back` IS a workspace member so `--filter` reaches it. Scope it to a file
  (`… test decorators`), never the whole suite.
- Runner for `packages/cli`: `pnpm cli:test` from the root, or `pnpm test` from inside
  `packages/cli`. `pnpm --filter` does NOT reach `packages/cli` (deliberately not a workspace
  member) — it prints "No projects matched the filters" and exits 0 having run nothing. Its runner is
  mocha + chai (`expect(...).to.include(...)`), not jest.
- `packages/cli` needs its own install once per worktree: `pnpm --dir packages/cli install`.
- Generated output under `backend/src` is NEVER tested directly: it carries the
  `@aurora-catalyst-generated` header and the next regen overwrites it. The contract is pinned at the
  `.eta` template level, which is what both rewritten CLI test files already do.

**The compile-time requirements need a compile-time test.** Three scenarios in the `schema-pipeline`
delta assert that something does NOT compile, and no runtime assertion can express that. The
expression must be `@ts-expect-error` on a deliberately wrong call inside the spec file: the
annotation FAILS the build when the line it guards compiles, which is exactly the assertion.

### D9 — Artifact language

The change's own artifacts are English, per the project's language contract for generated technical
artifacts. `openspec/specs/schema-pipeline/spec.md` is written in Spanish (it predates that
contract), so the delta's replacement requirements are English inside a Spanish host spec. This is
deliberate: the contract is explicit that OpenSpec specs default to English, so the delta moves the
file toward the standard rather than entrenching the exception. The one Spanish requirement TITLE
this change keeps is renamed to English in the same delta, so no mixed-language heading survives.
Scenario NAMES that already exist are preserved VERBATIM inside `MODIFIED` blocks — `openspec
validate` treats a renamed scenario as a dropped one and fails the change.

## Risks / Trade-offs

- **[The regeneration is the risk, not the type change.]** 71 modules across 13 bounded contexts,
  `--force`, for a one-line change per handler. Every diverged file becomes an `.origin` pair, and
  unrelated template drift rides in with the wanted change if the triage is sloppy. This is not
  hypothetical: on 2026-08-24 a bulk `catalyst origin accept` adopted, alongside a wanted rename, a
  rewrite of every intra-module import to the module's own barrel — it closed a require cycle and
  broke NestJS DI at boot while `tsc` compiled clean. → **Mitigation**: one bounded context per task
  group; `catalyst origin diff <path>` per file, one file at a time, never a directory-wide
  `accept` (the PostToolUse hook blocks that form anyway); relevance decided per hunk BEFORE
  authorship, per the `catalyst-cli` skill; and the app-boot probe after each BC, because `tsc` does
  not catch a DI cycle.
- **[The BC-scope seed has no lockfile.]** Three files belong to the whole bounded context rather
  than to a module and therefore no lock protects them; they are rewritten from a PARTIAL view when
  one module is regenerated and produce NO `.origin` and NO warning, showing up only in
  `git status`. Of the three, only `backend/src/@app/<bc>/<bc>.seed.ts` is in play here
  (`config.ts:47`) — `<bc>.navigation.ts` and `<bc>-icons.providers.ts` are frontend targets and
  this change runs no front regen. Measured consequence for the seed: an appended permissions block
  for a module that already had one, four names duplicated with different ids, and the backend dead
  at boot with Postgres `21000` (`ON CONFLICT DO UPDATE command cannot affect row a second time`),
  because every permission is inserted in ONE statement with `ON CONFLICT` on `name`. Thirteen
  bounded contexts each carry this same one-statement seed, so the exposure multiplies by thirteen,
  not by the module count — one bad regen per BC is enough to trip it, regardless of how many
  modules that BC holds. → **Mitigation**: revert the seed after every regen unless the change there
  is provably ours; the `catalyst-regen-review.ts` hook BLOCKS on duplicate permissions; scope any
  duplicate search to the `permissions` array (a plain `grep 'name:'` over a seed is useless —
  `common.seed.ts` legitimately repeats hundreds of country names); check
  `git log -S '<added line>'` before accepting any revived entry.
- **[Published BREAKING change.]** `@aurorajs.dev/core-back@2.6.0` → MAJOR. Any consumer outside
  this repository stops compiling on upgrade. → **Mitigation**: the owner has stated there are no
  external consumers; the version decision and the publish belong to the person, and the release
  note must lead with the removal rather than bury it. In-repo, `backend/package.json` uses
  `workspace:*` and adopts instantly, while
  `packages/cli/src/templates/backend/application/package.json` pins a range into every scaffolded
  app: it carried `^2.5.0`, which a `3.0.0` would never satisfy, so the same change bumps it to
  `^3.0.0`.
- **[A window where the repository does not compile.]** The moment the decorators lose the array
  form, the 211 generated sites and the 55 mirrored ones are invalid. → **Mitigation**: the task
  sequence in `tasks.md` is ordered so each group closes its own window — core-back type change and
  its own spec first, then the templates, then the regeneration BC by BC, then the packager mirror —
  and the backend type-check is the gate at the end of the regeneration group, not at the end of the
  change.
- **[Documentation that would teach a form that no longer compiles.]** The skill files under
  `backend/.claude/` and `.claude/` documented the array form as the general case, and two
  capabilities (`catalyst-handler-composer-skill`, `catalyst-backend-testing`) require a skill
  example copied from disk — so leaving them alone would have an agent write a handler the compiler
  then refuses. → **Mitigation**: the skill SOURCES are corrected inside this change and both
  capabilities carry a delta spec, so the instruction moves with the decorator instead of drifting
  from it; `proposal.md` — Impact enumerates the files. The edits go to the sources under
  `backend/.claude/**` and `.claude/**` only:
  `packages/cli/src/templates/backend/application/.claude/**` and
  `packages/cli/src/templates/monorepo/.claude/**` are packager mirrors, refreshed by
  `node scripts/packager/backend/application.mjs` and `node scripts/packager/monorepo.mjs`, and must
  never be edited directly.
- **[A test that passes with the bug.]** The nested-relation scenario (acceptance criterion #4) is
  the one test that must fail if the guarantee breaks. A version of it that decorates the parent
  handler with `operation: 'update'` by hand proves only that the pipeline recurses — which was never
  in doubt. → **Mitigation**: the runtime test pins the pipeline (core-back), and a SEPARATE
  template-level test pins that the generator emits `operation: 'update'` unconditionally
  (`packages/cli`). Neither alone covers the defect; the tasks require both, and require each to be
  verified by mutation (break the branch, see the test go red).

## Migration Plan

1. **`packages/core-back` first, alone.** The type change plus its own spec. At the end of this step
   `packages/core-back` compiles and its tests pass; nothing else in the repo does.
2. **`packages/cli` templates and tests.** The 5 `.eta` files and the 2 rewritten suites. At the end
   of this step `pnpm cli:test` passes and the generator emits valid code.
3. **`pnpm cli:build`.** The global `catalyst` binary is a symlink to `packages/cli` and runs
   `packages/cli/dist/`, so "dist exists" is not "dist is current" — a regen against a stale `dist`
   silently reverts the template change.
4. **Regenerate `backend/src`, one bounded context at a time**, reconciling `.origin` per file and
   reverting the three BC-scope files. The backend type-check closes this step.
5. **Refresh the CLI's mirrored packages** by running the three packager scripts.
6. **Documentation**: `TYPE-HANDLERS.md`, the `createOnly` doc comment, the
   `hasCreateOnlyProperties` doc comment.
7. **Version and publish** — the person's decision, outside this change.

**Rollback**: steps 1-3 and 5-6 revert with `git revert`. Step 4's regeneration reverts the same way
(the generated tree is reproducible from the templates); what does not revert automatically is a
`.origin` triage decision, which is why each BC is its own commit.

## Open Questions

None. The upsert operation was the only open design question and D3 closes it.
