## Context

See `proposal.md` — Why, for the incident and its evidence. This section records only the state of
the generator that shapes the approach.

**The live pipeline has no memory of previously generated files.** `loadSchema`
(`packages/cli/src/generator/domain/schema-loader.ts:251-431`, `validateAndNormalizePropertyFlags`)
normalizes both the deprecated `readonly` and the canonical `readOnly` spellings onto a single
`Property.readOnly`. There is no cache and no step that re-derives properties from files on disk;
every per-module file is re-rendered from `it.schema.aggregateProperties` on each run. Four consumers
read the normalized flag:

| Surface | Consumer |
| --- | --- |
| Three write DTOs + GraphQL SDL inputs | `isAllowProperty(..., { allowReadonly: false })` — `property-mappers.ts:473`, used by the three write-DTO templates and by `graphql.eta:140,165,190` |
| Field-schema entry | `makeScalarEntry` → `entry.readOnly = true` — `property-mappers.ts:707` |
| Form validators | `getValidators` / `getSignalFormValidators` — `property-validators.ts:37,89` |
| Form fields | `getFormDetailFieldsProperties` / `getFormGroupFieldsProperties` — `property-filters.ts:491,546` |

**Reported symptom 3 is not an independent site.** All six backend write-service templates compute
`const hasReadonly = it.readonlyPayload.hasReadonlyProperties(...)` fresh per render and fall back to
the plain `@api/graphql` Input type when it is false. The widened types are built by
`readonly-payload-types.ts:41-121` and exported from the module barrel only when
`hasReadonlyPayloadTypes`. So "the write services switched to the public input type" is the correct
downstream behaviour for a schema in which no property is readOnly — a consequence of symptom 1, not
a second defect.

**The three import sites are already three different, separately decided shapes** (detail in D2).

**The test suite renders real templates, not golden files.** `packages/cli/test/` mirrors `src/`;
`test/codegen/backend/**` and `test/codegen/frontend/**` write a fixture `*.aurora.yaml` to a temp
dir, call the REAL `loadSchema(bc, mod, tempDir)`, call `render(TEMPLATE, { schema })` and assert on
the emitted string. The canonical example is
`test/codegen/backend/deprecated-readonly-end-to-end.test.ts:48-80`. Related guards already exist:
`no-own-module-barrel-imports.test.ts`, `cross-module-barrel-imports.test.ts`,
`readonly-payload-types-barrel.test.ts`, `field-schema-render.test.ts`,
`create-only-field-form.test.ts`.

**Measured gap:** nothing renders the same module twice, and nothing asserts the readOnly mark across
all four surfaces from a single fixture in one test.

## Goals / Non-Goals

**Goals:**

- Establish, by measurement against the CURRENT source, which of the three reported regressions is a
  real defect and which is an artifact of the incident's execution context.
- Leave behind an executable guard that fails if any of the three returns (acceptance criterion #4).
- Pin the three import-site shapes to the decisions their own archived changes made — without
  flattening them into one rule.

**Non-Goals:**

- **Designing a build-staleness guard.** It is a new gate on the generation pipeline, i.e. an
  architectural artifact, and this run is headless. Deferred in `proposal.md` with its reason and
  entry point.
- **Regenerating any real module.** `biller/customer` and `biller/billing-run` are the evidence, not
  the subject. No `blueprint/` YAML and no `backend/`/`frontend/` source is touched.
- **Changing the semantics of `readOnly`.** Those belong to `readonly-property-semantics` and are
  unchanged; this change pins that they survive a second run.
- **Re-litigating either import convention.** Both are archived decisions; see D2.

## Decisions

### D1. The root cause is a stale build artifact, not a template defect — so the change measures first and patches only what fails

The git timeline explains all three symptoms with one cause:

| Commit | Date | Meaning |
| --- | --- | --- |
| `60c21c0ea` | 2026-08-19 13:58 | `feat(cli): honor readonly across form codegen and emit internal payload types` |
| `a1211a2cf` | 2026-09-13 04:20 | `refactor(biller): regenerate field schemas with the domain sub-barrel specifier` |
| `906521093` | 2026-09-13 | `fix(biller): restore a deep import that closes a self-reference cycle` |
| `ce6151b6f` | 2026-09-13 23:31 | `feat(cli): rename readonly to readOnly …` — the loader learns the canonical spelling |
| `f75bf7753` | 2026-09-13 23:53 | `chore(schemas): rename readonly to readOnly across blueprint YAML and field schemas` |
| `e3e90eb2d` | 2026-09-14 10:06 | a follow-up commit of `add-create-only-property-semantics` |
| `f6231f182` | 2026-09-14 22:59 | the regeneration itself |

A `packages/cli/dist/` built BEFORE `ce6151b6f` knows only the `readonly` spelling. Run against YAML
renamed to `readOnly` by `f75bf7753` at 23:53, it finds ZERO readOnly properties. Every downstream
gate then CORRECTLY emits the non-readOnly shape: the field-schema entry drops `readOnly: true`, the
SDL inputs and the three write DTOs re-admit the column, the form re-adds the field, and
`hasReadonly` goes false so the six write services fall back to the `@api/graphql` Input. The same
stale `dist/` also predates `a1211a2cf`, which is why the import specifiers reverted. One cause,
three symptoms. This is consistent with the project's standing measured note that the global
`catalyst` binary IS `packages/cli/dist/`, so `pnpm cli:build` must run before any `generate` in the
monorepo (`catalyst-cli` SKILL, "Execution contexts").

Two facts keep this a hypothesis rather than a proof, and the design accounts for both:

1. The committed diff of `f6231f182` for `billing-run` is four single-line decorator changes and
   nothing else. That is NOT evidence the generator output was clean — the human rejected the other
   `.origin` proposals by hand. The clean commit proves the rejection worked.
2. `blueprint/biller/billing-run.aurora.yaml:63-91` still declares all five properties `readOnly: true`
   today, while `blueprint/biller/customer.aurora.yaml` declares none — so the two modules in the
   incident are not even symmetric with respect to symptom 1.

**Alternative considered: patch the templates now, on the strength of the report.** Rejected. Every
consumer listed in Context reads the normalized flag correctly, so a "fix" would either be a no-op or
a second, contradictory gate on a surface that already works — and a no-op patch is worse than
nothing, because it looks like the defect was addressed. The report is a symptom log, not a source
audit.

**Consequence for `tasks.md`:** a MEASUREMENT task precedes every fix task. The probe is a throwaway
spec (deleted before the PR), not a permanent artifact — its job is to answer "does this surface
actually fail today?" and nothing else. Every fix task is conditional on its probe failing, and the
conditional is explicit in the task text so an implementer cannot silently treat it as mandatory
work. A surface the probe finds correct gets a pinning test and NO code change.

### D2. Criterion #2 pins THREE different shapes, one per emission site — it does not impose one shape everywhere

This is the design's load-bearing decision, because the task text ("imports are rewritten to the
module barrel") describes as a defect something that is, at one of the three sites, the INTENDED
behaviour established by an archived change.

The three sites and their governing decisions:

| Site | Emitted shape | Decided by | Why that shape |
| --- | --- | --- | --- |
| Backend field-schema relation import (`buildFieldSchemaImports`, `property-mappers.ts:716-721`) | `@app/<bc>/<mod>/domain` — public `domain` sub-barrel | `openspec/changes/archive/2026-09-13-emit-domain-sub-barrel-for-field-schema-relations/` (delta on `field-schema-generator`) | The ROOT barrel executes the whole target module at runtime and drags its services, handlers, repository and table into the importer's graph; between two mutually related modules that closes a barrel-to-barrel cycle. The `domain` sub-barrel is bounded public surface — HR-BARRELS-004 case 2, the same shape HR-MODGRAPH-001 forces for `@aurora/modules/authentication/domain/ports`. |
| Per-BC Drizzle relations file (`relations-builder.ts:449,479,511`) | `@app/<bc>/<mod>` — ROOT module barrel | Deliberate, justified in place at `relations-builder.ts:442-450` under HR-BARRELS-002 | The relations file sits at the BC root (`@app/<bc>/<bc>.relations.ts`) and the schema file under `@app/<bc>/<mod>/infrastructure/drizzle/`. The module barrel is the public surface a sibling file imports from; a relative reach-in to the module's `infrastructure/drizzle/` directory would be the deep-path case HR-BARRELS-004 prohibits. |
| Frontend resolvers / detail components (`__module_name__.resolvers.ts.eta:40-57`) | target MODULE BARREL — `../../<targetMod>` same-BC, `../../../<targetBc>/<targetMod>` cross-BC | `openspec/changes/archive/2026-06-12-emit-cross-module-barrel-imports/` (delta on `frontend-module-generator`) | Frontend modules are Angular units consumed through their barrel; the archive memo states explicitly that "Resolvers and detail components emit barrel imports … instead of deep paths" and that modules regenerated after that change satisfy `hr:lint-barrels` with zero generated-section findings for these sites. The barrel here is the accepted outcome of a regeneration, not a regression. |

**Resolution of the tension.** The hazard measured on 2026-08-24 — a bulk `catalyst origin accept`
over 27 all-codegen files that adopted a barrel-import rewrite, closed a require cycle and broke
NestJS DI at boot while `tsc` compiled clean — is NOT "a barrel import appeared". It is narrower, and
the criterion-#2 test must be written against the narrow form or it will contradict an accepted
architectural decision:

- **a generated file reaching its OWN module's barrel** (a self-reference; already guarded by
  `no-own-module-barrel-imports.test.ts`); and
- **a same-BC import taking the ROOT barrel where the bounded sub-barrel is required**, i.e. the
  backend field-schema site, whose root-barrel form is exactly what closes the module-graph cycle.

Neither describes the frontend site. A criterion-#2 test asserting "no same-BC import uses a module
barrel" would fail on correct frontend output and would have to be deleted or weakened the first time
anyone ran it — a test that must be removed to ship correct code is worse than no test.

**Therefore the criterion-#2 test is per-site and positive.** For each of the three sites it asserts
the specifier equals the shape that site decided, and — the part that actually catches the
regression — asserts the NEGATIVE that is specific to that site: the backend field-schema import
never appears in the bare `@app/<bc>/<mod>` form, and the frontend resolver import never appears as a
deep `data-access/` path. It never asserts a global "no barrels" or "barrels everywhere" rule.

**Alternative considered: assert only the backend site, since that is where the DI hazard lives.**
Rejected as too narrow for the criterion. The reported symptom names "imports between modules of the
SAME bounded context", and the frontend site is the one a future reader is most likely to
"fix" toward deep paths after reading only the 2026-08-24 incident note. Pinning it positively, with
the archived change cited in the test's own header comment, is what stops that.

### D3. Criterion #3 is verified as a consequence of criterion #1, plus its own direct assertion

Because `hasReadonly` is recomputed per render from the schema, the write services cannot keep the
module-local payload types while the schema has lost its readOnly properties. The test therefore
asserts both directions from ONE fixture, which is what makes it non-tautological:

- fixture WITH a `readOnly: true` property → all six write services reference the module-local
  payload type, and none references the `@api/graphql` Input for that argument;
- fixture WITHOUT any readOnly property → all six reference the `@api/graphql` Input.

The second half is what proves the first is measuring something. A single-direction assertion would
pass against a template that hardcoded the payload type and would tell us nothing.

**Alternative considered: assert only that the payload-types file is emitted.** Rejected — that is
the tautological shape the verification gate is required to reject. `readonly-payload-types-barrel.test.ts`
already covers emission; what is unguarded is the SERVICES' choice between the two types.

### D4. One fixture, all four readOnly surfaces, in a single test file

The measured gap is not "no test covers readOnly" — several do, per surface. It is that no single
fixture drives all four surfaces at once, so a divergence BETWEEN surfaces (field schema keeps the
mark, a DTO re-admits the column) is invisible to the suite. The new test builds one schema and
renders: the field-schema template, the GraphQL SDL template, the three write-DTO templates, and the
frontend form template — asserting the mark on each. Cross-surface agreement is the property being
guarded, and it only exists when the surfaces share a fixture.

**Alternative considered: extend the four existing per-surface tests.** Rejected — it reproduces the
exact gap. Four tests that each pass in isolation are what the suite already has.

### D5. The double-render assertion is byte-equality of the rendered string, not a real second `generate` run

`render()` is deterministic given `{ schema }`, so the honest way to pin "regeneration changes
nothing" at this level is to render twice from the same loaded schema and assert the two strings are
identical. This catches any hidden per-render state (a module-level accumulator in a helper, a
mutation of `schema.aggregateProperties` by a template, a `Set` iterated in insertion order that a
previous render seeded) — which is the class of defect that would make a regeneration differ from a
first generation in the SOURCE.

It deliberately does NOT execute the real file-writing pipeline against a checked-out module. That
path involves lockfiles, `.origin` production and the three BC-scope files with no lock at all; an
end-to-end test over it would be slow, would need a fixture consumer repo, and would be testing the
reconciliation engine rather than the invariant at hand.

**Known limit, stated plainly:** this assertion cannot catch the incident's actual cause. A stale
`dist/` is a property of the build artifact, and the test runs against `src/`. That limit is exactly
why the build-staleness guard is recorded as a deferred follow-up rather than silently dropped.

### D6. Test placement follows the existing mirror, so no new artifact is created

The new tests go under `packages/cli/test/codegen/backend/` and `packages/cli/test/codegen/frontend/`
— existing directories, existing mocha suite, existing render-the-real-template pattern, run by the
existing `pnpm cli:test`. No new top-level directory, no new runner, no new npm script, no new CI
step, no new test CATEGORY. Under the project's Architectural Artifact Gate this is "a new test in an
existing suite", which is explicitly NOT an architectural artifact and needs no further approval.

## Risks / Trade-offs

- **The probe finds every surface already correct, and the change lands as "just tests."** → That is
  a legitimate and expected outcome, not a failure. Criterion #4 is the durable deliverable; the
  proposal and this design say so up front, so the implementer does not manufacture a patch to feel
  productive. A no-op patch on a correct surface is a worse result than a green probe.
- **The probe finds a real defect on a surface this design assumed correct.** → The fix is scoped to
  that surface, the delta spec already states the required behaviour, and the pinning test for that
  surface becomes the RED test of a normal TDD cycle. The task list is ordered so this costs no
  rework.
- **The criterion-#2 test ossifies an import convention that a future change wants to move.** →
  Mitigated by construction: the test pins each site to the shape its own archived change decided,
  and the test's header comment cites that change by path. A future change that moves a convention
  edits the spec and the test together, which is the intended cost of changing a decided contract —
  not an accident.
- **The double-render test passes while a real `catalyst generate` still produces drift.** → True and
  unavoidable at this level (D5). The gap is the build artifact, and it is recorded as a deferred
  follow-up with its entry point rather than papered over with a test that pretends to cover it.
- **`pnpm cli:test` runs the whole mocha suite (~2000 tests) plus a `posttest` eslint pass.** → The
  TDD loop is slow if run whole. The implementer scopes the red/green loop to the file under test
  with `pnpm --dir packages/cli exec mocha --forbid-only "<test file>"`, and runs the full
  `pnpm cli:test` once before the PR. `pnpm --filter` does NOT reach `packages/cli` — it prints "No
  projects matched the filters" and exits 0 having run nothing, which would read as a green suite.

## Open Questions

None that affect the specs, the approach, or the task breakdown. The one genuinely open decision —
whether the generator should refuse or warn on a stale `dist/` — is deliberately NOT an open question
of this change: it is a separate architectural decision, recorded in `proposal.md` as a deferred
follow-up awaiting human consent.
