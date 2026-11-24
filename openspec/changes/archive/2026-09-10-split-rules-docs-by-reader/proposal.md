## Why

Rule-format documentation is written twice — once under `docs/<x>-rules/` and once under the
guard skill's `references/` — and nothing detects when the two copies diverge. Across 15 files and
~4,285 lines, roughly 425 lines (~10%) are duplicated, and **two divergences are already live**:

1. **Three incompatible "canonical" BR rule templates.** The copy-paste block a developer is most
   likely to use — `docs/business-rules/README.md:265` (`## Plantilla para reglas`) — lists 6
   sections (`Enunciado` :283, `Diagrama de cascada` :287, `Casos exhaustivos` :293, `Implementa`
   :299, `Tests` :303, `Reglas relacionadas` :307). It omits `### Asunciones a verificar` and
   `### Derogación`. The other block in the same file, `docs/business-rules/README.md:199`
   (`## Estructura de un archivo de reglas`), lists 7 — it adds `Asunciones a verificar` (:241) but
   still omits `Derogación`. The skill reference,
   `.claude/skills/business-rules-guard/references/format.md:79`, lists all 8 (adding `### Derogación`
   at :137). A developer or agent who copies the README template writes a structurally incomplete
   rule, and nothing tells them.

2. **The HR-vs-BR format table diverged in BOTH directions.**
   `docs/harness-rules/README.md:223` carries a `` `### Tests` `` row (:231) that
   `.claude/skills/harness-rules-guard/references/format.md:179` does not have;
   `format.md` carries a `` `detect` `` row that the README does not have. Neither copy is a
   superset of the other, so there is no "the newer one wins" recovery — the reader has to know
   which file to distrust.

The drift is possible because there is no criterion for which document owns which content, and no
gate that would notice a third copy appearing. This change writes the criterion down, collapses each
piece of content to a single home, and installs a mechanical guard against re-duplication.

A second, unrelated defect is fixed alongside it because it lives in the same directory:
`docs/PRD-RELACIONES-CRUZADAS.md` is a project-specific defect report (a Bip&Drive PoC finding), but
`scripts/packager/monorepo.mjs:30` copies `docs/**` wholesale into the CLI scaffold. Every generated
project is therefore born carrying it — verified present at
`packages/cli/src/templates/monorepo/docs/PRD-RELACIONES-CRUZADAS.md`.

## What Changes

**The criterion: where a document lives is decided by WHO READS IT, never by symmetry.**

| Reader | Home |
| --- | --- |
| The agent, at the moment of WRITING A RULE | the guard skill's `references/` |
| A human, at the moment of TOUCHING THE MECHANISM in `scripts/` | `docs/<x>-rules/ARCHITECTURE.md` |
| A SCRIPT, at a fixed path | wherever the script reads it — unmoved |
| Nobody (generated output) | wherever the generator writes it — unmoved |
| A human arriving for the first time | `docs/<x>-rules/README.md`, an orientation map only |

- **Rule format becomes single-source in the skill reference.** Frontmatter, the canonical section
  template, identifier convention, state/severity, cross-pointers and cascades live in
  `references/format.md` of each guard skill and nowhere else. Flow (create / derogate / modify) →
  `references/workflow.md` (BR). Audit-report interpretation → `references/audit.md` (BR).
  Enforcement layers → `references/enforcement.md` (HR).
- **`docs/<x>-rules/README.md` shrinks to ~40 lines of orientation**: what the system is, a file
  table saying what each piece is, the operational command table (`br:generate` / `br:validate` /
  `br:check` and the HR equivalents), and pointers — "how do I write a rule" → the skill's
  `format.md`; "how do I operate" → `workflow.md`; "how does it work" → `ARCHITECTURE.md`. It carries
  no format content and no procedure content.
- **Nothing unique is deleted.** Content that today lives only in a `docs/` README is folded into its
  correct home (the skill reference or `ARCHITECTURE.md`). Losing a unique paragraph is a defect of
  this change, not a simplification.
- **`_schema.json` and `INDEX.md` do not move.** `_schema.json` is read at a fixed path by
  `scripts/business-rules/validate-catalog.ts:23` and `scripts/harness-rules/validate-catalog.ts:114`.
  `INDEX.md` is generator output (`scripts/business-rules/generate-index.ts:69`,
  `scripts/harness-rules/generate-index.ts:200`) and is asserted by the packager tests
  (`scripts/packager/monorepo-mirror-artifacts.test.mjs:113`, `:187`).
- **`MIGRATION.md` stays** in `docs/business-rules/` — its reader is whoever ports the system to
  another repository. Its duplicated system file-map (`MIGRATION.md:51-113`, duplicating
  `ARCHITECTURE.md:642-701`) is replaced by a pointer.
- **Prose pointers are updated** in `CLAUDE.md:254`, root `README.md:61` and `:63`, and
  `openspec/config.yaml:53`. Note the measured asymmetry that this change also closes:
  `openspec/config.yaml` names the BR README but has no HR equivalent.
- **A guard against re-duplication is added**: one new content-blocked Harness Rule
  (`HR-DOCS-001`, in a new topic file `blueprint/harness-rules/docs-location.md`) whose `detect` pattern
  blocks rule-format content from being written back into either `docs/<x>-rules/README.md`. This is
  a catalog edit — the `PreToolUse` hook `.claude/hooks/harness-rules-content-guard.ts` is
  catalog-driven and picks it up from the index after `pnpm hr:generate`.
- **`docs/PRD-RELACIONES-CRUZADAS.md` moves to `.backlog/docs/`**, where the packager does not reach
  it (`scripts/packager/monorepo.mjs:22` copies only `.backlog/config.yml`) and where it sits beside
  the backlog tasks that cite it. Its 8 live citations are updated.
- **The CLI scaffold mirror is regenerated** with `node scripts/packager/publish.mjs` and committed.
  `.github/workflows/cli-template-drift-check.yml` runs that exact command on any PR touching
  `docs/**` or `.claude/**` and fails on drift, so this is not optional.

**Explicitly out of scope.** HR has no audit-interpretation guide while BR has one
(`.claude/skills/business-rules-guard/references/audit.md`, 287 lines). The gap is real and
accidental, but closing it means writing NEW content, not relocating existing content. Deferred
follow-up: author `.claude/skills/harness-rules-guard/references/audit.md` covering how to read the
`/harness-rules:audit` sections A / B / E report; entry point is
`.claude/skills/harness-rules-guard/SKILL.md` ("How to work with each route") plus
`scripts/harness-rules/audit.ts`. Not written here.

## Capabilities

### New Capabilities

None. The contract this change establishes extends an existing capability.

### Modified Capabilities

- `documentation-conventions`: adds the reader-based placement criterion for rule-catalog
  documentation (which piece lives in a skill reference, which in `docs/`, which stays put because a
  script or a generator owns its path), the invariant that `docs/` carries only inheritable framework
  documentation, and the requirement that a mechanical guard blocks re-duplication of rule-format
  content into `docs/<x>-rules/README.md`.

## Business rules affected

None.

Measured, not assumed: `rulesByPath` over `blueprint/business-rules-index.json` (110 rules) returns
zero governing rules for every path this change touches — `docs/**`, `.claude/skills/**`,
`blueprint/harness-rules/**`, `CLAUDE.md`, `README.md`, `openspec/config.yaml`, `.backlog/**`, and the
three `frontend/src/app/domains/admin/apps/biller/billing-run/**` files whose comments cite the moved
PRD. The change alters no domain behavior, so no rule is extended, derogated, or created.

## Harness rules applicable

The only production paths this change touches are three frontend files where a comment cites the
moved PRD path. Resolved via `rulesByPath` over `blueprint/harness-rules-index.json`:

- **HR-CODEGEN-001** (`blocking`) — **COMPLY**. The three billing-run files are generated-editable;
  the change edits them in place (a comment's path reference), creating no shadow copy and no
  `.origin` divergence beyond what reconciliation already handles.
- **HR-BARRELS-002** (`blocking`) — **COMPLY**. No import is added, removed, or re-routed.
- **HR-BARRELS-003** (`informational`) — **COMPLY**. Same reason: no import surface is touched.
- **HR-MODES-001** (`informational`) — **COMPLY**. Each frontend edit is a targeted, single-line path
  correction, not a generalized defensive change.

No active Harness Rule governs `docs/**`, `.claude/skills/**`, `CLAUDE.md`, or `README.md` today —
no rule in the catalog declares a `docs/` path. That absence is precisely the gap `HR-DOCS-001`
closes; adding it is a catalog edit under the existing HR conventions, not a derogation of anything.

## Impact

**Documentation moved or rewritten**

- `docs/business-rules/README.md` (927 lines → ~40), `docs/business-rules/ARCHITECTURE.md`,
  `docs/business-rules/MIGRATION.md`, `docs/harness-rules/README.md` (395 lines → ~40).
- `.claude/skills/business-rules-guard/references/{format,workflow,audit}.md`,
  `.claude/skills/harness-rules-guard/references/{format,enforcement}.md`, and both `SKILL.md`
  pointer sections.

**Unmoved (readers depend on the fixed path)**

- `docs/{business,harness}-rules/_schema.json`, `docs/{business,harness}-rules/INDEX.md`.

**Pointers**

- `CLAUDE.md:254`, `README.md:61`, `README.md:63`, `openspec/config.yaml:53`,
  `.claude/commands/business-rules/document.md:58`, `scripts/business-rules/document.ts:127`,
  `scripts/business-rules/parse-catalog.ts:8`, `blueprint/production-planning/CONTEXT.md:71`.

**Catalog**

- New `blueprint/harness-rules/docs-location.md` (`HR-DOCS-001`), plus the regenerated
  `blueprint/harness-rules-index.json` and `docs/harness-rules/INDEX.md`.

**Moved document and its citations**

- `docs/PRD-RELACIONES-CRUZADAS.md` → `.backlog/docs/PRD-RELACIONES-CRUZADAS.md`, with citations in
  `frontend/src/app/domains/admin/apps/biller/billing-run/data-access/billing-run.graphql.ts:46`,
  `.../billing-run.columns.ts:62`, `.../billing-run.cross-context.spec.ts:15`, and the backlog tasks
  T-4, T-4.1, T-4.3, T-4.4, T-22.

**Mirror**

- `packages/cli/src/templates/monorepo/**`, regenerated by `node scripts/packager/publish.mjs`.

**Verification surface**

- `pnpm br:validate`, `pnpm hr:validate`, `pnpm test:packager`, plus the CI drift check.

**Not touched**

- The security surface (no auth, secrets, endpoints, uploads, raw queries, or crypto).
- `packages/cli/src/templates/codegen/**` and the generation contract.
- `openspec/changes/archive/**`, which mentions the old PRD path in 7 places and is historical
  record.
