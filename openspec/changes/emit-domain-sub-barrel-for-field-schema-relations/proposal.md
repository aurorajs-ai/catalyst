## Why

A generated `*.field-schema.ts` names the ROOT barrel of every module it relates to. A barrel runs whole at runtime, so `@app/iam/account` pulls that module's 11 services, 16 handlers, repository and Drizzle table into the importer's graph — for a symbol the file only needs behind a thunk. When two related modules each do it, the graph closes a barrel-to-barrel cycle: exactly the failure mode `HR-MODGRAPH-001` and `HR-BARRELS-002` exist to describe (a partial export resolving to `undefined` at boot, with a stack that blames the wrong file).

Measured on this branch: 73 `*.field-schema.ts` under `backend/src`, 54 of them carrying at least one relation import, 111 such imports, **100% on the root-barrel form and 0 on any narrower one**. The densest targets are `@app/iam/account` (16 importers), `@app/biller/customer` (6), and `@app/o-auth/client`, `@app/iam/tenant`, `@app/iam/role`, `@app/biller/device`, `@app/biller/billing-run`, `@app/business-partner-portal/business-partner` (5 each).

This is not a hypothetical. `pnpm hr:lint-barrels` reports 22 hand-written `HR-BARRELS-004` findings in the backend today; **20 of them are deep-path imports written deliberately to route AROUND this cycle**, every one in `@app/biller/billing-run/**`, each carrying an in-situ comment that names the field-schema line it is avoiding (e.g. `biller-billing-run-rollup.service.ts:21` — *"`billing-period/domain/biller-billing-period.field-schema.ts:5` imports `@app/biller/billing-run`"*). Eight more findings, in three generated `billing-run` handlers, have the same justification. T-54 accepted those 28 as permanent exceptions precisely because the barrel form was unsafe. The generator is the reason they exist.

## What Changes

- **One line in the generator.** `buildFieldSchemaImports` (`packages/cli/src/generator/domain/property-mappers.ts:705-716`) emits `@app/<targetModulePath>/domain` — the target module's public `domain` sub-barrel — instead of `@app/<targetModulePath>`. The `.eta` template is untouched: it only spreads the helper's result (`…/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta:12`).
- **The `target: () => <Aggregate>FieldSchema` thunk is NOT touched.** The value reference is already lazy and correct; the defect is the import SPECIFIER, which is eager whatever the thunk does.
- **The masked-property field-schema registry follows the same specifier.** `registerModuleInFieldSchemaRegistry` (`packages/cli/src/generator/engine/code-writer/code-writer.ts:1803`) is the generator's SECOND emitter of this convention; it writes `@app/<bc>/<module>` into `backend/src/@config/drizzle/aurora-field-schemas.ts`, a file `app.module.ts` loads at boot, reaching 73 module barrels from a single `@config` file. It emits `/domain` too, and the 73 existing imports in that file are migrated with it.
- **The in-situ comment at `backend/src/@config/drizzle/aurora-field-schemas.ts:11-24` is corrected.** Its stated reason for the root barrel — *"importing the narrower `domain` sub-barrel buys no isolation, because the field schema behind it imports its relation targets by module barrel anyway"* — is exactly what this change makes false. Leaving it is a comment that rots into a lie.
- **BREAKING for the generation contract, not for any runtime API.** The next `catalyst generate back module … --force` rewrites the import block of every one of the 54 affected `*.field-schema.ts`. No public REST/GraphQL surface, no database column, no handler signature and no emitted symbol changes. The 54 files keep their exact line count — only the specifier text on each import line changes — so every `file:line` citation in the Business Rules catalog stays valid.
- **The 20 hand-written deep-path exceptions T-54 registered go back to the module barrel**, with `pnpm hr:lint-barrels` measured before and after. The 2 remaining hand-written findings (`business-partner-portal-iam-provisioning.service.ts:102` and its spec) are an `@Injectable()` repository cycle unrelated to field schemas and STAY, named as such.

## Capabilities

### New Capabilities

None. This narrows the specifier an existing generator capability already emits.

### Modified Capabilities

- `field-schema-generator`: the requirement *"Import path derivation and deduplication"* mandates the closest-to-root barrel and explicitly rules out the `/domain` sub-barrel. It is reversed: the `domain` sub-barrel becomes the mandated form and the root barrel the forbidden one. Deduplication, alphabetical ordering, the non-type-only form and the thunk are unchanged.
- `module-generation-cli`: the scenario *"A newly generated bounded context joins the registry"* under *"The generator registers each generated aggregate in the masked-property field-schema registry"* asserts the registry file "imports `foo`'s module barrel". It becomes the module's `domain` sub-barrel. Idempotency, the additive-only guarantee and the per-aggregate shape are unchanged.

## Business rules affected

None. No domain invariant is touched: the change moves an import specifier and emits the identical `FieldSchema[]` value. Ten `cliter/*/business-rules/*.md` files cite `*.field-schema.ts` by `file:line` (e.g. `biller/business-rules/customer.md:89` → `biller-customer.field-schema.ts:107-111`); the regeneration replaces text WITHIN existing import lines and adds none, so every citation keeps pointing at the same code. Verifying that is a task, not an assumption.

## Harness rules applicable

- `HR-BARRELS-004` (informational) — **COMPLY**, and this change is what lets 20 current findings comply too. Case 2 of its matrix sanctions importing a public sub-barrel, and its `### Enunciado` states outright that the narrower sub-barrel is sometimes OBLIGATORY precisely to avoid dragging a module through its root barrel. `<module>/domain/` has its own `index.ts` in every one of the 76 backend modules that have one, so the new form is case 2, never case 3 (deep path to an implementation file) — which is why alternative B was rejected.
- `HR-BARRELS-002` (blocking) — **COMPLY**. No `@bridges` barrel changes. The rule is cited as the mechanism, not as a target: it is the same "a barrel runs whole, so a consumer importing a contract drags the supplier's services" argument, applied to `@app` instead of `@bridges`.
- `HR-CODEGEN-001` (blocking) — **COMPLY**. The 54 backend files change by REGENERATION (`catalyst generate back module … --force`), never by hand edit; every `.origin` is reconciled one file at a time, hunk by hunk, and the three BC-scope files with no lock (`<bc>.seed.ts`, `<bc>.navigation.ts`, `<bc>-icons.providers.ts`) are reverted unless a hunk provably belongs to this change.
- `HR-MODES-001` (informational) — **COMPLY**. Framework mode, declared: the defect is in `packages/cli/` and the fix belongs there. `backend/src/**` changes only as generator output plus the two hand-written follow-ups the task scopes (the registry comment, the retired T-54 exceptions).
- `HR-PERSISTENCE-001` (blocking) — **COMPLY**. No persistence delta is computed or changed anywhere in this diff.
- `HR-FLOWS-001` (blocking) — **COMPLY**. `@app/o-auth/flows` and `@api/o-auth/flows` keep their barrel-and-spread shape; `o-auth/flows` is not a relation target and emits no field schema.
- `HR-ACL-001` (blocking) — **COMPLY**. No `as unknown as` anywhere in the diff.
- `HR-MODGRAPH-001` (blocking) — **COMPLY**, and cited as precedent rather than as a governed path: `@aurora/modules/authentication` is untouched, but its `domain/ports` sub-barrel is the established answer in this codebase to the identical problem, and it is the reason `HR-BARRELS-004` sanctions case 2 at all.

## Impact

- **Generator (`packages/cli/`)**: `src/generator/domain/property-mappers.ts` (one line), `src/generator/engine/code-writer/code-writer.ts` (one line plus its docstring, which cites the derogated `HR-BARRELS-003`). Tests that pin the current form: `test/generator/domain/property-mappers.test.ts:847-882`, `test/generator/engine/field-schema-render.test.ts:111,113,145,197,200` (line 113 asserts the output does NOT contain `/domain`), `test/generator/engine/code-writer/code-writer-field-schema-registry.test.ts:111-112,167-168`. No `.eta` template changes — `packages/cli/src/templates/` is the packager's own regenerated output and is rejected by both dispatch lanes; this change never touches it.
- **Backend (`backend/src/`)**: 54 regenerated `*.field-schema.ts` across 9 bounded contexts, all carrying `@aurora-catalyst-generated`, none carrying an `#region`/`AURORA:` customization and none with a pending `.origin`; `@config/drizzle/aurora-field-schemas.ts` (73 imports plus the comment); 8 hand-written files under `@app/biller/billing-run/**` and 3 generated handlers there, whose deep-path imports return to the module barrel.
- **Gates**: `pnpm cli:test` (scoped, TDD-first on the mapper), `pnpm --filter aurora-back test` (baseline 2241), `pnpm test:contracts` (the masked-property contract test loads the registry in a child process across every module barrel it names), `pnpm hr:lint-barrels` before/after, `node scripts/packager/publish.mjs` to regenerate the mirror. `/security-review` does NOT run: the diff touches no authentication, authorization, secret, endpoint, upload, raw query or token path.
- **Not dispatchable.** The regeneration and its `.origin` reconciliation need judgment per hunk; `close.ts` would mark a `packages/cli/` PR `harness-review` anyway. This runs in an interactive session, in Framework mode.
