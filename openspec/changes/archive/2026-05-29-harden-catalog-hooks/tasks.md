## 1. Baselines (regression guard, before touching hooks)

- [x] 1.1 Capture current stderr+exit of `architecture-checkpoint.ts` for a NEW file under `backend/src/@app/<bc>/...` (real HR index present) → baseline message (with HR-id section). Save to a temp location (not committed)
- [x] 1.2 Capture current stderr+exit of `architecture-checkpoint.ts` with the HR index ABSENT (structural-only message) → degraded baseline
- [x] 1.3 Record current BR index normalized hash: `jq 'del(.generatedAt)' blueprint/business-rules-index.json | shasum -a 256` (must stay `4a966f158b2275a7aad1f3f225d5ba5e60d375dbe269ffc6d16bd4aac1903a33`; use SYSTEM jq)

## 2. ITEM 1 — Reframe checkpoint docstring (nudge, not gate)

- [x] 2.1 In `.claude/hooks/architecture-checkpoint.ts`, rewrite the file header + the cache-section comments to describe the ACTUAL semantics: a one-time nudge per path per session (cache populated at first block → identical retry proceeds). Remove "interrupts ... UNTIL the model has verified" gate language; state it surfaces structural context once and lets the model proceed
- [x] 2.2 No behavior change — confirm the cache write/exit ordering is unchanged and the structural block still fires identically

## 3. ITEM 3 — Absolutize file_path before existsSync

- [x] 3.1 In `architecture-checkpoint.ts`, before the `existsSync(filePath)` new-vs-existing check (`:95`), resolve `file_path` to absolute against the repo root (reuse `findRepoRoot` already imported; `resolve(repoRoot, filePath)` only if not already absolute). No-op for today's absolute paths; correct for a relative path
- [x] 3.2 Confirm the new-vs-existing decision is unchanged for an absolute path (existing file → exit 0; new file → proceeds to block)

## 4. ITEM 2 — Combined block message (checkpoint surfaces content violations)

- [x] 4.1 In `architecture-checkpoint.ts`, add a content-violation resolver parallel to `resolveGoverningHrIds`: for the governing active rules of the target path, find those whose `detect.pattern` is contained in `tool_input.content`. Reuse the shared runtime (`loadCatalogIndex`/`rulesByPath`) and the same `activeDetect`-style filter (active + non-empty pattern/message). Wrap the WHOLE resolver in try/catch → return `[]` on any error (mirror `resolveGoverningHrIds`)
- [x] 4.2 Extend `buildMessage` to include a content-violation section when that resolver returns matches (name the rule id + its `detect.message`), placed with the existing HR-id section. The structural `exit(2)` stays governed SOLELY by the structural gate — do NOT add any new blocking condition
- [x] 4.3 If `tool_input.content` is absent/empty, the content resolver returns `[]` (no section). The content check applies regardless of file path under the watched tree (the structural gate already decided the block; this only enriches the message)
- [x] 4.4 `npx tsc --strict --noEmit` on the hook; zero `any`, zero `as unknown as`

## 5. ITEM 4 — Missing-index signal (non-blocking)

- [x] 5.1 In `.claude/hooks/inject-prompt-context.ts`, when `blueprint/harness-rules-index.json` is ABSENT (distinguish absent from present-but-empty), write ONE non-blocking line to stderr: "HR index missing — run `pnpm hr:generate` to activate harness rules". Do NOT change the exit code (still 0); do NOT emit when the index exists
- [x] 5.2 Confirm the per-tool-call hooks (architecture-checkpoint, content-guard) do NOT emit the notice (avoid per-Write spam) — the signal is once-per-prompt only
- [x] 5.3 `npx tsc --strict --noEmit` on inject-prompt-context

## 6. Verification (failsafe + invariants)

- [x] 6.1 ITEM 2: simulate a Write to a NEW file `backend/src/@app/foo/bar.ts` whose content contains `as unknown as` → checkpoint blocks (exit 2) and the FIRST message names BOTH the structural classification AND HR-ACL-001 + its detect.message
- [x] 6.2 ITEM 2 no-new-block: a Write that would NOT have been structurally blocked before is still not blocked by the checkpoint
- [x] 6.3 ITEM 2 degradation: malformed byPath entry / corrupt index → checkpoint still emits the structural block (exit 2), content+HR sections omitted, no throw (exit stays 2, not 1)
- [x] 6.4 ITEM 4: prompt with HR index absent → inject emits the notice to stderr, exit 0; with index present (even empty) → no notice
- [x] 6.5 Failsafe intact across the 3 hooks: missing/corrupt index → content-guard exit 0, inject exit 0, checkpoint structural exit 2 (re-run the degraded-input triggers)
- [x] 6.6 BR byte-equal: `pnpm br:generate` → normalized hash equals the 1.3 baseline; revert any timestamp churn (`git checkout -- blueprint/business-rules-index.json docs/business-rules/INDEX.md`)
- [x] 6.7 `pnpm hr:generate && pnpm hr:validate` → 6 rules, exit 0 (this change doesn't touch the catalog, but confirm nothing regressed). `npx tsc --strict --noEmit` over all changed hooks; `grep -rn "as unknown as" .claude/hooks scripts/_catalog-runtime` → none in code
- [x] 6.8 Baselines: the ITEM 1 docstring change is comment-only (message bytes unchanged vs 1.1/1.2 EXCEPT where ITEM 2 intentionally adds the content section). Confirm the structural-only message (index absent) is byte-identical to the 1.2 baseline

## 7. Hygiene

- [x] 7.1 Remove temp baseline files from group 1 (not committed)
- [x] 7.2 Confirm footprint touches only `.claude/hooks/` (and `scripts/_catalog-runtime/` only if a shared helper was added); nothing under backend/src, frontend/src, or the BR catalog
