## Why

On 2026-09-14, regenerating the existing modules `biller/customer` and `biller/billing-run` produced
output a human had to correct by hand, and the corrections did not survive the next run. Three
symptoms were reported: the `readOnly` mark vanished from the field schema, the GraphQL SDL, the
three write DTOs and the frontend form (hitting PRE-EXISTING properties — `customersTotal`,
`customersOk`, `customersFailed`, `invoicesCreated`, `parameters`); same-bounded-context inter-module
imports were rewritten to the module root barrel; and the internal write services switched from the
module-local payload types to the public `@api/graphql` input type, which removes the backend's own
ability to write those columns.

Investigation of the generator SOURCE (see `design.md`, D1) found no defect that explains the
symptoms, and a git timeline that explains all three at once: the run used a `packages/cli/dist/`
built BEFORE `ce6151b6f` (the commit that taught the loader the canonical `readOnly` spelling),
against YAML renamed to `readOnly` four hours earlier by `f75bf7753`. A loader that knows only the
deprecated `readonly` key sees ZERO readOnly properties, and every downstream gate then correctly
emits the non-readOnly shape. The same stale `dist/` predates the domain sub-barrel import work
(`a1211a2cf`, `2026-09-13-emit-domain-sub-barrel-for-field-schema-relations`), which explains the
import specifiers reverting.

That diagnosis is plausible and evidence-backed, but it is not yet proven against the current source,
and — decisively — nothing in the test suite would catch the three regressions if they ever became
real. No test renders the same module twice, and no test asserts the `readOnly` mark across all four
surfaces from one fixture. The durable deliverable of this change is that missing guard.

## What Changes

- **Measure before fixing.** Add a temporary, throwaway probe that renders the four `readOnly`
  surfaces and the three import sites from one fixture through the CURRENT source, and record which
  surfaces actually fail. Only surfaces that FAIL get a template or helper patch; a surface that
  passes gets a pinning test and no code change. No speculative patch is written.
- **Add a regeneration-invariants regression suite** under `packages/cli/test/codegen/`, in the
  established real-`.eta`-render style, pinning three behaviours that a stale or regressed generator
  would break:
  1. a `readOnly: true` property emits the mark on ALL FOUR write-side surfaces from a single fixture
     — field schema, GraphQL SDL, the three write DTOs, and the frontend form;
  2. the three import sites keep their DISTINCT, already-decided specifiers (backend field-schema
     relation → `@app/<bc>/<mod>/domain`; per-BC Drizzle relations file → `@app/<bc>/<mod>`;
     frontend resolver cross-module → the target module barrel). The test pins each side to the shape
     its own archived decision established — it does NOT impose one shape everywhere;
  3. rendering the SAME module TWICE from the same schema produces byte-identical output on every
     surface above (regeneration is a pure function of the schema), and the six internal write
     services keep the module-local payload types across both renders.
- Fix only the defects the probe confirms. If the probe confirms the source is already correct, the
  change lands as a pure regression guard — which is exactly acceptance criterion #4.
- **BREAKING**: none. No public CLI surface, flag, or emitted-file shape changes unless the probe
  confirms a defect, and any such fix restores the already-specified shape.

## Capabilities

### New Capabilities

_None._ The behaviours being pinned already have owning capabilities; this change adds a
regeneration-determinism requirement to the capability that owns the `generate` command.

### Modified Capabilities

- `module-generation-cli`: adds a requirement that `catalyst generate` output is a deterministic,
  pure function of the module schema — regenerating an existing module SHALL reproduce, byte for
  byte, what a first generation of the same schema produces, and SHALL NOT alter the `readOnly`
  mark, the internal payload-type selection, or the per-site import specifier shapes. The generator's
  own test suite SHALL carry a guard that fails if any of the three reported regressions returns.

## Business rules affected

None. This change is confined to `packages/cli/` (the generator, its templates and its test suite).
It touches no aggregate's domain invariants in any bounded context; the `biller` modules named in the
incident are the evidence, not the subject.

## Harness rules applicable

No active Harness Rule declares a `byPath` pattern that matches `packages/cli/**` — the catalog's
path globs cover `backend/src/**`, `frontend/src/**`, `blueprint/**`, `scripts/**` and `docs/**`. The
rules below are nevertheless declared because this change decides the SHAPE of code the generator
emits INTO those governed paths, and the criterion-#2 test pins that shape.

- **HR-BARRELS-004** (`active`, `informational`) — **COMPLY**. The test pins the already-decided,
  per-site shapes: the backend field-schema relation import stays the public `domain` sub-barrel
  (`@app/<bc>/<mod>/domain`, HR-BARRELS-004 case 2 — never the root barrel, which closes a
  barrel-to-barrel DI cycle), and the frontend cross-module import stays the target module barrel.
  Neither side is moved to a deep path to an implementation file (case 3, prohibited).
- **HR-BARRELS-002** (`active`, `blocking`) — **COMPLY**. The per-BC Drizzle relations file keeps
  importing the module root barrel as the public surface a sibling file consumes
  (`relations-builder.ts:442-450` justifies this in place); the test asserts that shape rather than
  changing it.
- **HR-CODEGEN-001** (`active`, `blocking`) — **COMPLY**. The change does not make any generated file
  uneditable, add a shadow module, or bypass the `.origin` reconciliation flow. It makes the
  generator's output stable so `.origin` stops proposing hunks the human must reject every run.
- **HR-MODES-001** (`active`, `informational`) — **COMPLY**. This is Framework-mode work by
  definition (`packages/cli/` is Framework-mode exclusive per `.claude/rules/scope-cli.md`), and the
  scope stays targeted: measure first, patch only what fails, add the missing guard.
- **HR-MODGRAPH-001** (`active`, `blocking`) — **COMPLY**, indirectly. It is the reason the backend
  field-schema import must be the `domain` sub-barrel rather than the root barrel; the test enforces
  that distinction instead of collapsing it.

## Impact

- **Code touched**: `packages/cli/` only — new test files under `packages/cli/test/codegen/`, and
  (conditionally, only where the probe confirms a failure) templates under
  `packages/cli/src/templates/codegen/` or helpers under `packages/cli/src/generator/domain/`.
- **No backend or frontend source edits.** No `blueprint/*.aurora.yaml` edits. No regeneration of any
  real module is part of this change.
- **Test runner**: `pnpm cli:test` from the repo root (→ `pnpm --dir packages/cli test` → mocha plus a
  `posttest` eslint pass). Note that `pnpm --filter` does NOT reach `packages/cli`; it exits 0 having
  run nothing.
- **CI**: `.github/workflows/cli-tests.yml` is path-filtered on `packages/cli/**`, so the new tests
  run on every PR that touches the generator. No new workflow, script, or CI step is introduced.

### Explicitly deferred follow-up — build-staleness guard

The root cause identified in `design.md` (D1) is a `packages/cli/dist/` older than `src/`. The
mechanism that would prevent a recurrence at its source is a build-staleness guard: `catalyst
generate` comparing the newest mtime under `dist/` against `src/` and refusing (or loudly warning)
when `dist/` is behind.

**It is NOT designed into this change, and no task below implements it.** It is a new GATE on the
generation pipeline, i.e. an architectural artifact under the project's Architectural Artifact Gate,
and this planning run is headless — there is no human to give the consent that gate requires. A
recommendation from a design document is not consent.

Recorded for a human to decide later:

- **Reason**: the incident of 2026-09-14 is fully explained by a stale `dist/`, and the existing
  mitigation is prose only — the `catalyst-cli` skill's instruction to run `pnpm cli:build` before
  any `generate` in the monorepo. Prose does not fire; the regression test added here catches the
  symptom AFTER a bad run, not before it.
- **Entry point**: `packages/cli/src/commands/generate/index.ts` (`Generate.run`), before
  `loadSchema`. The comparison is a directory mtime walk of `dist/` vs `src/`; it must no-op outside
  the monorepo, where `catalyst` is a published package with no sibling `src/`.
- **Open questions for the human**: refuse (exit non-zero) or warn; whether an escape flag is needed
  for CI; and whether the guard belongs in the CLI at all rather than in the repo's `pnpm` scripts.
