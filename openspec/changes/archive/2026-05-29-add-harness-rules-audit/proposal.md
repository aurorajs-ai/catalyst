## Why

The Harness Rules catalog has `hr:generate`, `hr:validate`, and `hr:check`, but no way to inspect its HEALTH over time — to surface drift between the rules and the code they govern. Business Rules already has `/business-rules:audit` for exactly this. This change adds the HR analogue, `/harness-rules:audit`, adapted to HR's shape (scope, `detect`, anchor patterns, path globs).

It also corrects the record: the explore of the originally-planned "S4 = audit + document + promote" found that, given HR semantics, **only audit is warranted** — `document` and `promote` do not apply to HR and are deliberately NOT built (see Out of scope).

## What Changes

- **New tool `/harness-rules:audit`** (`scripts/harness-rules/audit.ts` + `.claude/commands/harness-rules/audit.md`): a read-only health/drift report following the established "structural script + LLM continuation" pattern — the script produces the mechanical sections (A health, B drift) and Claude continues the session with the semantic section (E tensions). No `pnpm` alias (deliberate, matching BR audit/document/promote — the useful output is the integrated script + continuation, not a partial CLI). Exit 0 clean / 2 warnings; `--json` for tooling.
  - **A — Health**: rule counts (active/derogated/proposed/total), files, topics covered, estimated size + bucket (OK/INFO/WARN/SOFT_ERROR/REARCHITECT).
  - **B — Drift (mechanical)**: (1) `paths` and `### Anchor patterns` globs matching ZERO files (dead enforcement / too-narrow pattern); (2) a `detect.pattern` that matches no governed file (dead teeth); (3) a `bc-bound` rule whose BC is not installed (`blueprint/<bc>/` absent); (4) `scope` ↔ `bounded_contexts` coherence (project→empty, bc-bound→exactly 1, multi-bc→2+); (5) orphan `@rule HR-…` citations and zombie rules (active >30 days uncited) — starts empty today (no HR citations yet), future-proof; (6) stale `[VERIFICAR]`/`[ASUNCIÓN]` markers (>30 days).
  - **E — Semantic tensions (LLM continuation, not in the script)**: contradictory anchor patterns across rules on overlapping paths, contradictory decision matrices, a `detect.pattern` too broad/narrow to judge structurally. Same division as BR's audit section E.
  - Reuses the shared runtime (`parseCatalog`, `globToRegex`, `rulesByPath`, `extractSection`, `loadCatalogIndex`) — mostly wrapper + HR-specific drift checks.
- **Correct `harness-rules-guard` skill reference**: `.claude/skills/harness-rules-guard/references/enforcement.md` currently asserts there is no `/harness-rules:audit` command. That statement becomes false; update it to document that audit now exists (and that document/promote still do not, with the reason).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `harness-rules-catalog`: ADDED a "Catalog audit tool" requirement (the `/harness-rules:audit` command + script: mechanical sections A/B, LLM-continuation section E, exit 0/2, `--json`, no pnpm alias, read-only). No existing requirement is modified (none currently asserts audit's absence at the spec level; the enforcement.md correction is a skill-reference doc fix, not a requirement change).

## Out of scope (explicitly NOT built — N/A by HR semantics)

- `/harness-rules:document`: BR documents rules per-aggregate FROM that aggregate's code (retroactive bootstrap). HR are cross-cutting architectural patterns written BEFORE they govern code — there is no aggregate to bootstrap from nor sources to list. Documenting an HR is just: write the `.md` directly + `pnpm hr:generate`.
- `/harness-rules:promote`: BR promote crystallizes rules DECLARED in an archived change. HR are stable constraints, NOT crystallized per-change (S3 decision, encoded in `openspec/config.yaml`). The only conceivable residue — auto-applying a declared DEROGATE — is a rare case already covered by "edit the `.md` + `pnpm hr:generate`"; building it would reintroduce the lifecycle S3 rejected.
- The engram→catalog migration (S5) is separate; since `document` is not built, S5 is not document-driven.

## Harness rules applicable

- `HR-ACL-001` — **COMPLY**: `scripts/harness-rules/audit.ts` will use honest types and runtime guards, no `as unknown as`.
- `HR-MODULES-001`, `HR-BRIDGES-001`, `HR-CODEGEN-001`, `HR-PORTS-001`, `HR-MODES-001` — **N/A**: this change lives in `scripts/harness-rules/` and `.claude/`; no generated code, NestJS modules, cross-BC wiring, or `@aurora`.

## Business rules affected

None. The BR catalog is untouched; BR output stays byte-equal.

## Impact

- **New code**: `scripts/harness-rules/audit.ts`, `.claude/commands/harness-rules/audit.md` (new dir).
- **Doc fix**: `.claude/skills/harness-rules-guard/references/enforcement.md`.
- **Reuse**: the shared `scripts/_catalog-runtime/` — no new dependency.
- **Read-only**: audit never mutates the catalog or the index; verified in tasks.
- **Invariants (verified)**: BR byte-equal, `hr:generate` still 6 rules, existing hooks/CLIs intact, `tsc --strict` clean, zero `as unknown as`.
