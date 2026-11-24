## Context

The HR catalog is active and has generate/validate/check. It lacks an audit — a read-only health/drift report. BR's `scripts/business-rules/audit.ts` + `/business-rules:audit` is the template: a structural script (sections A health, B drift, C assumptions, D cross-BC pointers) whose exit code signals warnings, plus a section E (semantic tensions) that is NOT in the script — Claude produces it by continuing the session after running the script. The three BR ops tools deliberately have NO `pnpm` alias, because their useful output is the integrated script + LLM continuation; exposing a partial CLI under the same name would mislead.

The explore of the original "S4 = audit + document + promote" concluded only audit applies to HR. This design records why, and how audit adapts to HR's shape.

## Goals / Non-Goals

**Goals:**
- A read-only `/harness-rules:audit` that surfaces HR-specific drift between rules and governed code.
- Reuse the shared runtime; keep the script thin (wrapper + HR-specific checks).
- Preserve the BR "structural script + LLM continuation" division and the no-pnpm-alias convention.

**Non-Goals:**
- `/harness-rules:document` — not built (Decision 1).
- `/harness-rules:promote` — not built (Decision 1).
- Any catalog mutation (audit is strictly read-only).
- The engram→catalog migration (S5).

## Decisions

### Decision 1 — Only audit; document and promote are N/A for HR

**Chosen:** build only `/harness-rules:audit`.

- **document N/A**: BR's `document <bc>/<aggregate>` bootstraps rules FROM an aggregate's code (validates the `.aurora.yaml` exists, lists source/test files, the LLM reads them and drafts rules). HR are cross-cutting architectural patterns authored BEFORE they govern code — there is no per-aggregate source to introspect. Documenting an HR is writing the `.md` directly + `pnpm hr:generate`; a `document` command would be empty ceremony.
- **promote N/A**: BR's `promote` crystallizes rules a change DECLARED in its `## Business rules affected` (apply derogations, scaffold new rules post-archive). HR are stable constraints, NOT created per-change (S3, encoded in `openspec/config.yaml`: "no `/harness-rules:promote` lifecycle"). The only residue — auto-applying a declared DEROGATE — is rare and already covered by a manual `.md` edit + `pnpm hr:generate`; building it reintroduces the rejected lifecycle.

**Alternative considered:** mirror all three BR tools (the original roadmap) — rejected: two of the three contradict HR semantics. The explore prevented building them.

### Decision 2 — Structural script (A,B) + LLM continuation (E)

**Chosen:** `audit.ts` emits sections A (health) and B (drift) deterministically and exits 0 (clean) / 2 (warnings); the `/harness-rules:audit` command then has Claude continue with section E (semantic tensions) reading the rule bodies. This mirrors BR's audit exactly, including the comment in the script that E is produced by the continuation, not the script. No `pnpm` alias — invocation is via the slash command (or `npx tsx scripts/harness-rules/audit.ts` directly for tooling/CI), matching BR.

### Decision 3 — HR-specific drift checks (what B contains)

BR's B/C/D checks map partly; HR adds its own. The audit's mechanical checks:

| Check | Source | Mechanism |
| --- | --- | --- |
| `paths` / `### Anchor patterns` globs matching ZERO files | parseCatalog (frontmatter + body section) | expand each glob via `globToRegex`/fast-glob; report empties as dead/too-narrow |
| `detect.pattern` matching no governed file | index/frontmatter + grep over the rule's `paths` | report dead teeth; flag suspiciously broad patterns for section E |
| `bc-bound` rule whose BC is not installed | frontmatter `scope` + `blueprint/<bc>/` existence | report |
| `scope` ↔ `bounded_contexts` coherence | frontmatter | project→[], bc-bound→exactly 1, multi-bc→≥2; report mismatches |
| orphan `@rule HR-…` citations + zombie rules | grep backend/src+frontend/src + index | same logic as BR (empty today; future-proof) |
| stale `[VERIFICAR]`/`[ASUNCIÓN]` markers (>30d) | rule bodies + file `last_updated` | same as BR |

**Why parseCatalog, not just the index:** the frontmatter-level checks (scope, paths, detect, anchor patterns) read the parsed files; the index serves counts and citation lookups. This means audit does not depend on `scope` being present in the index JSON (it reads it from frontmatter), keeping it robust to the index shape.

### Decision 4 — Reuse the shared runtime

`audit.ts` imports `parseCatalog`, `globToRegex`, `rulesByPath`, `extractSection`, `loadCatalogIndex`, `findRepoRoot` from `scripts/_catalog-runtime/`. New code is only the HR-specific drift logic (~100–150 LOC) and the report formatter. No new shared helper is required; if a glob-zero-match helper is genuinely reusable, it MAY be added to the runtime, but prefer keeping HR-specific logic in the HR script.

## Risks / Trade-offs

- **[Risk] audit accidentally mutates** → **Mitigation:** audit only reads (parse + grep + existsSync) and writes to stdout/stderr; a task verifies the catalog/index are byte-unchanged after running it.
- **[Risk] glob expansion is slow on a large tree** → **Mitigation:** audit is an on-demand command, not a hook; acceptable. Scope globs to the rule's declared `paths`, not the whole repo.
- **[Trade-off] no pnpm alias** — consistent with BR; the script is still directly runnable for CI (`npx tsx …`), and the slash command is the human entry point.
- **[Risk] the enforcement.md correction drifts from reality if document/promote are added later** → **Mitigation:** word it as "audit exists; document/promote intentionally do not (see proposal)" so a future change that adds them updates one place.

## Migration Plan

Additive; no data migration. Rollback = revert the commit; the catalog and its other tools are untouched.

## Open Questions

None blocking. If HR `@rule` citations are ever introduced in code, the orphan/zombie checks already cover them (they start empty today).
