## 1. Baseline (read-only + no-regression guard)

- [x] 1.1 Record BR index normalized hash: `jq 'del(.generatedAt)' blueprint/business-rules-index.json | shasum -a 256` (must stay `4a966f158b2275a7aad1f3f225d5ba5e60d375dbe269ffc6d16bd4aac1903a33`; SYSTEM jq)
- [x] 1.2 Record the HR catalog + index state (file list + `blueprint/harness-rules-index.json` content hash) to confirm audit does NOT mutate them
- [x] 1.3 Study the template: read `scripts/business-rules/audit.ts` and `.claude/commands/business-rules/audit.md` for the structural-script + LLM-continuation split, exit-code convention, and `--json` handling

## 2. audit.ts — structural sections (A health, B drift)

- [x] 2.1 Create `scripts/harness-rules/audit.ts` consuming the shared runtime (`parseCatalog`, `globToRegex`, `rulesByPath`, `extractSection`, `loadCatalogIndex`, `findRepoRoot`). Mirror the BR audit shape; HR-specific where noted. Wrap `main()` so it never throws uncaught
- [x] 2.2 Section A — Health: counts (active/derogated/proposed/total rules, total files), topics covered, estimated size (~700 tok/rule) + bucket (OK/INFO/WARN/SOFT_ERROR/REARCHITECT, same thresholds as BR)
- [x] 2.3 Section B drift check (1): for each rule, expand its frontmatter `paths` globs AND the globs in its `### Anchor patterns` section; report any that match ZERO files on disk (dead enforcement / too-narrow). Use the rule's declared paths to scope the search, not the whole repo
- [x] 2.4 Section B drift check (2): for each active rule with a `detect.pattern`, grep the files under its governed `paths` for the literal pattern; report patterns that match NO governed file (dead teeth). Flag a pattern with a very high match count as "suspiciously broad" (defer the judgment to section E)
- [x] 2.5 Section B drift check (3): report any `scope: bc-bound` rule whose `blueprint/<bc>/` directory does not exist (uninstalled BC)
- [x] 2.6 Section B drift check (4): report `scope` ↔ `bounded_contexts` incoherence (project→must be empty; bc-bound→exactly 1; multi-bc→≥2)
- [x] 2.7 Section B drift check (5): orphan `@rule HR-…` citations (grep backend/src+frontend/src, report IDs not in the index) and zombie rules (active >30 days, no citation). Confirm it reports cleanly (empty) given there are 0 HR citations today
- [x] 2.8 Section B drift check (6): stale `[VERIFICAR]`/`[ASUNCIÓN]` markers in rule bodies older than 30 days (file `last_updated`)
- [x] 2.9 Exit codes: 0 when no drift; 2 when any warning (drift / stale markers / size over threshold). `--json` flag emits the structured report; human format otherwise. Print a closing note that section E (semantic tensions) is produced by `/harness-rules:audit` (the LLM continuation), not the script — mirror BR audit's note
- [x] 2.10 `npx tsc --strict --noEmit` (--esModuleInterop --skipLibCheck --module nodenext --moduleResolution nodenext --target es2022 --lib es2022 --allowImportingTsExtensions) on audit.ts; zero `any`, zero `as unknown as`

## 3. Slash command

- [x] 3.1 Create `.claude/commands/harness-rules/` (new dir) with `audit.md`, mirroring `.claude/commands/business-rules/audit.md`: run `npx tsx scripts/harness-rules/audit.ts`, then continue the session with section E (semantic tensions over the HR rule bodies — contradictory anchor patterns on overlapping paths, contradictory decision matrices, too-broad/narrow detect). For each finding propose actions (fix / derogate+replace / accept)

## 4. Correct the skill reference

- [x] 4.1 Update `.claude/skills/harness-rules-guard/references/enforcement.md`: the line asserting "there is no /harness-rules:audit command" is now false — change it to document that `/harness-rules:audit` exists (read-only health/drift, script A-B + LLM section E), and that `/harness-rules:document` and `/harness-rules:promote` intentionally do NOT exist (HR not bootstrapped from code / not crystallized per-change) so a future change adding them updates one place
- [x] 4.2 If `SKILL.md` or `format.md` reference the (non)existence of these commands, align them too

## 5. Verification

- [x] 5.1 Run `npx tsx scripts/harness-rules/audit.ts` against the current catalog (6 active rules, scope project, detect only on HR-ACL-001): confirm sections A and B render, exit code is coherent (0 or 2 depending on real drift), and the HR-ACL-001 `detect.pattern` check reports correctly (whether or not `as unknown as` occurs under @app/@bridges today)
- [x] 5.2 Run with `--json`: valid JSON, same findings structured
- [x] 5.3 READ-ONLY proof: after running audit (both modes), `git status` shows NO modification to `blueprint/harness-rules/**`, `blueprint/harness-rules-index.json`, `docs/harness-rules/**`, or any tracked file; compare against the 1.2 baseline
- [x] 5.4 No-regression: BR byte-equal hash unchanged (1.1); `pnpm hr:generate && pnpm hr:validate` → 6 rules, exit 0 (audit didn't touch the catalog); existing hooks/CLIs unaffected
- [x] 5.5 `npx tsc --strict --noEmit` over audit.ts; `grep -rn "as unknown as" scripts/harness-rules` → none in code
- [x] 5.6 Invoke `/harness-rules:audit` end-to-end (script + section E continuation) once to confirm the command wiring and that the LLM section produces a coherent semantic pass over the 6 rules

## 6. Hygiene

- [x] 6.1 Confirm footprint touches only `scripts/harness-rules/audit.ts`, `.claude/commands/harness-rules/audit.md`, and `.claude/skills/harness-rules-guard/references/enforcement.md` (+ SKILL.md/format.md if 4.2 applied); nothing under backend/src, frontend/src, or the BR catalog
- [x] 6.2 Remove any temp baseline files from group 1
