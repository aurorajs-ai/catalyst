## Context

See `proposal.md` — Why. Five facts were re-measured on this branch and shape everything below.

1. **The decision lives in one line, not in a template.** `buildFieldSchemaImports` (`packages/cli/src/generator/domain/property-mappers.ts:705-716`) builds the specifier as `` `@app/${entry.targetModulePath}` ``. The `.eta` only spreads the result (`…/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta:12`: `...it.mappers.buildFieldSchemaImports(entries)`). No template edit is needed — which also keeps the diff clear of `packages/cli/src/templates/`, the packager's own regenerated output.
2. **The `domain` sub-barrel exists everywhere and is a leaf everywhere.** 76 `domain/index.ts` files under `backend/src/@app`; 73 export a `*.field-schema.ts`; **not one of them imports anything outside `./`**. Across all 47 distinct relation targets in use today, every one has a `domain/index.ts`, every one exports its field schema, and none is non-leaf. Measured over every non-spec `.ts` under a `domain/` folder in `backend/src/@app`: zero imports of a module root barrel (`@app/<bc>/<mod>`); the non-relative specifiers are `@aurorajs.dev/core-back` (73, the `FieldSchema` type in every field schema), the 111 `@app/<bc>/<mod>/domain` relation imports this change emits, 13 value imports of NestJS exception classes in `o-auth/flows/domain/errors/*` (a module that emits no field schema and is never a relation target), and type-only imports in `o-auth/flows/domain/impersonation-privilege-denylist.ts` (a port sub-barrel, `Logger`) and `storage-account/file-manager/domain/*` (`node:stream`). None reaches a root barrel, which is the property AC #2 needs. The design therefore holds for all 73 field-schema files, not only for the two that motivated the task (AC #2).
3. **The root barrel is heavy, by design.** `@app/iam/account/index.ts` reaches 11 services, 16 handlers, the repository and the Drizzle table. That is correct for a module barrel — it is the module's public surface — and it is exactly why a file that needs one symbol behind a thunk must not name it.
4. **The thunk is already lazy and is not the defect.** `target: () => <Aggregate>FieldSchema` is dereferenced only at request time, in `packages/core-back/src/modules/type-handlers/functions/format-record.functions.ts:55` and `sanitize-record.function.ts:56`. What drags the module graph is the STATIC import at the top of the file, which runs at module-evaluation time whatever the thunk does.
5. **There is a SECOND emitter of the same convention.** `registerModuleInFieldSchemaRegistry` (`packages/cli/src/generator/engine/code-writer/code-writer.ts:1803`) writes `@app/<bc>/<module>` into `backend/src/@config/drizzle/aurora-field-schemas.ts` — 73 imports today — and its own docstring cites the derogated `HR-BARRELS-003` as the reason. That file is loaded from `app.module.ts` at boot.

Constraint from the task and the owner: **option A is decided, not open**. This design records why B and C lose, and why the April 2026 decision that mandated the opposite is superseded.

## Goals / Non-Goals

**Goals:**

- No generated `*.field-schema.ts` opens a barrel-to-barrel edge to a module it relates to (AC #3).
- The chosen specifier is verified against all 73 field-schema files and all 47 relation targets, not against a sample (AC #2).
- The 20 hand-written deep-path exceptions T-54 registered to route around this defect are retired, and the exceptions that remain are named with their real, different reason.
- The backend reaches the new form by REGENERATION, so the integrity locks stay consistent and the next `catalyst generate` is a no-op (`HR-CODEGEN-001`).

**Non-Goals:**

- Changing the thunk, the entry shape, deduplication, ordering, or anything else the field-schema emitter produces. Only the specifier string changes.
- Relocating field schemas (alternative C) or introducing any new directory, barrel kind or convention. Nothing here reaches the Architectural Artifact Gate: `domain/index.ts` already exists in every module and `HR-BARRELS-004` already sanctions importing it.
- Clearing the remaining `HR-BARRELS-004` findings that have nothing to do with field schemas — the `business-partner-portal` repository cycle (2 backend findings) and the 3 frontend findings. Naming them is in scope; fixing them is not.
- Touching `packages/cli/src/templates/`, `packages/core-back/`, any runtime API, any database column.

## Decisions

### D1: emit `@app/<modulePath>/domain` — and the April 2026 decision that forbade it is superseded

**Chosen (A):** the target module's public `domain` sub-barrel.

This is a REVERSAL of a live decision, and it must be recorded as one. `openspec/changes/archive/2026-04-24-emit-relation-field-schema-entries/design.md:192-206` (Decisión 5) chose the root barrel and listed `@app/<modulePath>/domain` as *"Alternativa descartada 1"*, with this reason: *"Técnicamente funciona … pero rompe la convención del repo"*. The requirement it produced (`openspec/specs/field-schema-generator/spec.md`, *Import path derivation and deduplication*) still says *"alias 'closest-to-root' … no el sub-barrel `/domain`"*.

That decision was not wrong on the evidence it had; it was decided on a CONVENTION argument, with no measurement of the module graph, five months before the graph was measured. What is available now and was not then:

- The DI cycles are real and were paid for. T-54 found 28 backend `HR-BARRELS-004` findings whose only reason is this import form, every one with an in-situ comment naming the field-schema line it routes around. A convention that costs 28 deliberate violations of another convention is not being honoured — it is being bought out.
- The "repo convention" premise is narrower than it reads. Measured: `@app/<bc>/<module>/domain` appears 631 times in `backend/src`, but 629 of those are a module's own files naming their own `domain` through the alias — the generator already emits that form everywhere. Only 2 are cross-module (`storage-account/azure/infrastructure/*.service.ts` → `@app/storage-account/file-manager/domain` and `…/shared-access-signature/domain`). So the specifier is not new syntax in this backend, but using it as the CROSS-module relation form is genuinely new, and the honest argument for it is not "everyone already does this" — it is `HR-BARRELS-004` case 2 plus the `HR-MODGRAPH-001` precedent below.
- `HR-BARRELS-004` — which did not exist in April — settles the form question outright: case 2 sanctions a public sub-barrel, and its `### Enunciado` states that the narrower sub-barrel is sometimes OBLIGATORY, citing `HR-MODGRAPH-001` and `@aurora/modules/authentication/domain/ports` as the precedent. The generated field schemas are the same shape of problem.

**Rejected (B) — deep path to the field-schema file** (`@app/<bc>/<module>/domain/<bc>-<module>.field-schema.ts`). It is the narrowest possible specifier and it would work. It is rejected because it is precisely the form `HR-BARRELS-004` case 3 forbids: a specifier naming an implementation FILE of another module. Adopting it would not remove the 111 findings, it would MOVE them — from "these 28 deep paths are justified exceptions" to "the generator emits 111 of them". A generator that mass-produces the violation its own repo lints for is worse than the cycle, because the lint stops meaning anything.

**Rejected (C) — relocate field schemas** so no module barrel ever carries one (a shared registry, or a `@app/<bc>/field-schemas/` tier). It is the only option that removes the coupling structurally rather than by convention. It is rejected on cost and on the Architectural Artifact Gate: it is a new CATEGORY of location applied to 73 modules, it changes where `catalyst-project-structure` says domain artifacts live, it breaks every `file:line` citation in the Business Rules catalog, and it buys exactly what a six-character suffix buys. A structural change is justified when a suffix cannot do the job; here it can.

### D2: cross-BC governance is unchanged — this is a FORM change, never a legitimacy change

A relation target is frequently in ANOTHER bounded context (`iam/user` → `iam/account` is intra-BC; `biller/customer` → `iam/tenant` is not). `HR-BARRELS-004` case 5 is explicit that the barrel form never authorises a cross-BC import, and `HR-BRIDGES-001` requires cross-BC collaboration to go through a port in `@bridges/`. Nothing in this change relaxes that: a field schema that names another BC's module names it today and will name it tomorrow, with a narrower specifier.

The reason that is not a new violation is that `backend/eslint.config.mjs:41-53` exempts `domain/` from the cross-BC boundary rule, and the new specifier is still under `domain/` on both ends — the importing file and the imported surface. The lint verdict is therefore unchanged by construction; that it is unchanged in FACT is a task (`pnpm --filter aurora-back lint` before and after), not an assumption.

### D3: the masked-property registry follows the same specifier, and its comment is corrected

`registerModuleInFieldSchemaRegistry` is the generator's other emitter of this convention. Three reasons to move it in the same change rather than leave it:

1. **Its stated justification dies with this change.** `backend/src/@config/drizzle/aurora-field-schemas.ts:20-24` says the root barrel is used because *"importing the narrower `domain` sub-barrel buys no isolation, because the field schema behind it imports its relation targets by module barrel anyway (measured: `iam-user.field-schema.ts` imports `@app/iam/account`)"*. After this change that measurement inverts: the sub-barrel is a closed, leaf-only surface and the isolation is real. A comment left standing would be a measured claim that is now false.
2. **It is the worst instance of the pattern, not a minor one.** This single `@config` file names EVERY aggregate in the application — 73 root barrels — and `app.module.ts` loads it at boot, before any NestJS module is constructed. The contract test that loads it has to run in a CHILD PROCESS precisely because of what it drags (`scripts/contracts/masked-property-guard.test.ts:410-444`, whose comments warn about an import cycle resolving to `undefined` at runtime).
3. **Consistency has a cost when it is absent.** Two emitters of the same convention diverging means the next reader must reconstruct why — and the docstring at `code-writer.ts:1745-1752` already cites a DEROGATED rule (`HR-BARRELS-002/003`) as its authority.

The registry's public contract is untouched: same keys, same per-aggregate shape, same idempotency, same additive-only guarantee. `scripts/contracts/masked-property-guard.test.ts` parses the object literal's KEYS (`:202-205`), not the import specifiers, so the contract test constrains nothing here — but it is a gate to run, because its probe actually imports the map.

### D4: three remaining hand-written findings stay, and are named

After the regeneration and the retirement of the 20 field-schema exceptions, `pnpm hr:lint-barrels` reports exactly 3 hand-written backend findings, all in the same file:

- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:102` — deep-imports `…/business-partner/infrastructure/drizzle/business-partner-portal-drizzle-business-partner.repository`. An `@Injectable()` repository cycle between a BC-shared service and one of its own modules — a different mechanism with a different fix, untouched by anything here.
- its spec, `…/business-partner-portal-iam-provisioning.service.spec.ts:41` — same repository, same reason.
- `…/business-partner-portal-iam-provisioning.service.ts:109` (line number as of this change) — deep-imports `…/partner-contact/application/get/business-partner-portal-get-partner-contacts.service`. Added by D7's fix below: `partner-contact`'s own create/update/delete handlers deep-import THIS file back, so entering `partner-contact`'s root barrel from here closed a self-reference, measured at real `AppModule` boot (see D7).

Leaving all three and saying why is the honest outcome; silently folding them into this change's "before/after" numbers would misreport the result. The 3 frontend findings are likewise out of scope.

### D5: regeneration procedure — relevance decides every hunk, and the field schema is the only file whose OUTPUT changes

The generator change alters exactly one kind of line in exactly one kind of file. Every other `.origin` a `--force` sweep produces is DRIFT by definition: it exists because templates moved for reasons unrelated to this task. `catalyst-cli`'s rule applies verbatim — relevance first, authorship second — and here relevance has a mechanical test: *is this hunk an import line in a `*.field-schema.ts`?* If not, it does not belong to this change.

Procedure, in order:

1. `pnpm cli:build` FIRST. The global `catalyst` binary is a symlink onto `packages/cli/dist/`; "dist exists" is not "dist is current", and a stale build silently reverts the fix. Use the worktree's binary.
2. **Pilot on one low-customization module** (`iam/tag`) before any sweep: regenerate, count the `.origin` files, and confirm the `*.field-schema.ts` diff is import lines and nothing else. A pilot that produces an unexpected diff stops the sweep.
3. Then module by module, `catalyst generate back module --name=<bc>/<module> --force`. There is no BC-level or project-level form of the command (`packages/cli/docs/generate.md`: `--name` is required and takes `<bc>/<module>`), so this is 54 invocations, grouped by BC so each BC's three unlocked files are inspected once.
4. `.origin` reconciliation ONE FILE AT A TIME (`catalyst origin list --json` → `catalyst origin diff <path>` per file). **Never `catalyst origin accept` over a directory** — the PostToolUse hook blocks it, and the 2026-08-24 incident is what it blocks: a bulk accept adopted a barrel-import refactor alongside the wanted change and broke NestJS DI at boot while `tsc` compiled clean.
5. The three BC-scope files per bounded context — `@app/<bc>/<bc>.seed.ts`, `…/apps/<bc>/<bc>.navigation.ts`, `…/apps/<bc>/<bc>-icons.providers.ts` — are rewritten from a PARTIAL view with NO `.origin` and NO warning. Revert each unless a hunk provably belongs to this change (`git log -S '<added line>'`), and check the `permissions` array of every touched seed for a duplicated `name`: two rows sharing a name in the same `ON CONFLICT` statement kills the backend at boot with Postgres 21000.
6. Files that never diverged from their lock are overwritten in place, with no `.origin` — that is where most of the 54 import changes land, and it is why the locks end consistent and the next regeneration is a no-op.

One hunk in the 54-file regeneration is NOT an import line: `business-partner-portal-business-partner.field-schema.ts:94`, `type: 'json'` → `'jsonb'`. It IS in scope — the hand-written file predates a since-corrected drift against its own source of truth (`blueprint/business-partner-portal/business-partner.aurora.yaml:134`, which already declared `jsonb`), and the regeneration is what surfaces and fixes it. `JsonTypeHandler` and `JsonbTypeHandler` (`packages/core-back/src/modules/type-handlers/handlers/json.type-handler.ts`) validate identically, so the runtime behaviour is unchanged; only the declared column type now matches the schema.

### D6: test strategy and runners

**TDD is active** for both generator edits; each is small enough that the test is the specification.

| Subject | Runner | Test-first move |
| --- | --- | --- |
| `buildFieldSchemaImports` | `pnpm --dir packages/cli test` (or `pnpm cli:test` from the root — `pnpm --filter` does NOT reach `packages/cli`, it is deliberately not a workspace member) | Invert `property-mappers.test.ts:847-861` to expect `@app/iam/account/domain`, watch it FAIL, then change the one line. Add a case asserting no emitted specifier lacks the suffix. |
| The rendered template | same | `field-schema-render.test.ts:113` currently asserts the output does NOT contain `/domain`; invert it to assert it DOES, and update `:111,145,197,200`. These prove the change survives the `.eta` spread, which the mapper test alone cannot. |
| `registerModuleInFieldSchemaRegistry` | same | `code-writer-field-schema-registry.test.ts:111-112,167-168` builds a fixture registry and asserts the written imports; update fixture and assertion together, FAIL first. |
| The 54 regenerated backend files | `pnpm --filter aurora-back test` (baseline 2241) + `pnpm test:contracts` | Not TDD — CLI-generated output, exempt by the objective rule (`@aurora-catalyst-generated`); the generator's own tests are the coverage. The suite is a regression gate: any failure is a real cycle, not a test to adjust. |
| The retired exceptions | `pnpm --filter aurora-back test` + `pnpm hr:lint-barrels` | Behaviour-neutral edits; the suite proves no boot-time cycle came back, the linter proves the findings are gone. A green `tsc` proves nothing here — the 2026-08-24 incident compiled clean and died at boot. |

`pnpm --dir packages/cli install` is needed once per worktree before any of the CLI runners: the root `pnpm install` deliberately skips `packages/cli`.

### D7: narrowing the field-schema specifier changes which file primes an own-module root barrel first, and this change adopts the generator's already-current fix for that

Measured after the 54-file regeneration: `pnpm test:e2e --testPathPatterns=app.e2e-spec` failed to boot with two independent breaks — `ProductionPlanningModule.providers[173]` (`ProductionPlanningGetProductionOrderPositionEventsService`, 12 dependent constructor paramtypes) and 3 constructor paramtypes in `business-partner-portal` (`partner-contact` handlers entered from `business-partner-portal-iam-provisioning.service.ts`). Both trace to the SAME mechanism: a hand-written or generated file imports its OWN module's root barrel (`@app/<bc>/<mod>`) for an intra-module symbol (a repository's own table, a service's own repository, a handler's own sibling services). That barrel also exports the module's OTHER handlers/services, which are themselves still mid-definition when a DIFFERENT module's deep import enters the same module first — Node hands back the half-initialized barrel, and `@Injectable()` bakes the resulting `undefined` into `design:paramtypes` permanently.

This is not new: commit `41d54a9b5` (2026-08-25) already fixed the generator's OWN templates to emit the leaf-file form instead, precisely for this reason. What changed on this branch is WHICH file enters a given module's root barrel first — narrowing a field-schema specifier to `/domain` removes that file from the set of things that used to prime the barrel early, so a different, not-yet-migrated file (still on the pre-`41d54a9b5` own-barrel form) becomes the first entrant instead, and now fails. The fix is not to narrow anything back: it is to finish adopting `41d54a9b5`'s already-decided form everywhere it had not yet been applied — 56 repositories, 438 services and 444 handlers under `backend/src/@app/**` still imported their own module's root barrel. Migrated mechanically (script resolves each symbol to its actual exporting file; nothing else touched); verified against three modules regenerated from different BCs, whose `.origin` proposals contain no import hunk for their services/repository any more. One hand-written file could not be mechanically resolved this way (its own-barrel import crosses into a DIFFERENT module, `partner-contact`, not its own) and was fixed by hand — see D4's third finding.

A judgment-day pass (round 1, T-63) found the mechanical script's file classes (repository/service/handler) had missed two shapes that hold the exact same pattern: **worker classes** (`@app/biller/billing-run/application/workers/biller-{cycle,sync,remittance,customer}-worker.ts`, 4 files) and **hand-written services outside the `application/<op>/` shape** (6 files: `business-partner-portal-supplier-document-purchase-invoice-link.service.ts` under `supplier-document/shared/services/`, `common-get-{langs,fallback-lang}-from-table.service.ts` under `common/lang/infrastructure/`, and `tools-key-value-config.service.ts`, `tools-load-migrations.service.ts`, `tools-load-procedures.service.ts` under `tools/<mod>/shared/services/`). Same fix, same mechanism — migrated to the leaf-file form, together with the three `tools` spec files that mocked or imported the same barrel. The total stands at 951 files (938 mechanical + these 10 subjects + 3 specs), plus the one hand-fixed cross-module case named above. Spec files elsewhere that still import their own module's root barrel are left as they are: a test entering through the barrel is a legitimate consumer of the public surface and the boot probe does not load them.

## Risks / Trade-offs

- **A module is regenerated and its `.origin` triage adopts unrelated template drift** → The single most likely way this change breaks the backend, with precedent (2026-08-24: DI dead at boot, `tsc` green). Mitigation: one file at a time, never a directory accept, and a mechanical relevance test — an import line in a `*.field-schema.ts` is in scope, everything else is drift. The pilot in D5 step 2 calibrates the expected `.origin` volume before the sweep.
- **A BC-scope file is rewritten from a partial view and nobody notices** → They produce no `.origin` and no warning; they surface only in `git status`. Mitigation: D5 step 5, per BC, with the duplicate-permission check that the PostToolUse hook also enforces.
- **The 54 regenerated files shift the `file:line` citations in the Business Rules catalog** → Ten `blueprint/*/business-rules/*.md` files cite field-schema lines (e.g. `biller/business-rules/customer.md:89` → `:107-111`). Mitigation: the change replaces text WITHIN existing import lines and adds none, so line counts are invariant — a claim to VERIFY with `git diff --numstat` (equal additions and deletions per file), not to assume.
- **Retiring the 20 exceptions re-introduces a cycle the exceptions were hiding** → Not every one of them may be caused ONLY by the field-schema edge; a second, unrelated edge could exist behind the same import. Mitigation: retire them, then boot the backend and run the full suite. If one cycle survives, its exception is restored WITH a corrected comment naming the real cause, and it is reported as a named module in the AC #2 evidence rather than quietly left.
- **Scope: 54 files across 9 BCs is a large PR for a one-line generator fix** → Splitting the regeneration from the generator change would ship a generator whose output contradicts the repository for as long as the split lasts, and `catalyst generate` would then fight every module it touches. The regeneration is the change; keeping it whole is the smaller risk. If the reconciliation for one BC proves genuinely unmanageable, the fallback is to split THAT BC's regeneration into a follow-up task (T-54 is the incident that licenses it) — never to split the generator edit from its output.
