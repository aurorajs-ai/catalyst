---
name: judgment-day
description: "Trigger: judgment day, dual review, adversarial review, juzgar. Run blind judges, verify every severe finding against the code, fix, then re-judge the fixed hunks."
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "1.6"
  triggers:
    - judgment day
    - dual review
    - adversarial review
    - juzgar
    - que lo juzguen
    - revisión adversarial
    - doble revisión
---

## Activation Contract

Load this skill only when the user explicitly asks for Judgment Day, dual/adversarial review, or equivalent Spanish trigger (`juzgar`, `que lo juzguen`). Review a specific target: files, feature, PR, or architecture slice.

## Hard Rules

- Resolve project skills before launching agents: read skill registry, match skill paths by target files/task, and inject the same `Skills to load before work` block into both judge prompts and fix prompts.
- Launch blind judges in parallel with identical target and criteria; never review the code yourself.
- Judge count: two blind judges for a Complex change; ONE for a Medium change, unless the target touches an authorization boundary (guards, `@Auth`, `@TenantConstraint`/`@TenantPolicy`, `dTenants`/`dPermissions`, provisioning guards) or a data boundary (migrations, pivot semantics, cross-BC writes) — then two.
- Wait for all launched judges before synthesis; never accept a partial verdict.
- Classify warnings as `WARNING (real)` only if normal intended use can trigger them; otherwise downgrade to INFO as `WARNING (theoretical)`.
- Every CRITICAL/BLOCKER and every `WARNING (real)` is VERIFIED BY THE ORCHESTRATOR against the code before any fix, whether one judge or two reported it. Agreement between judges is neither required nor sufficient. A finding whose `evidence_class` is `static-analysis` is measured (run the test, the lint, or read the exact path) before acting.
- Verification outcomes: `verified` (fix it), `refuted` (record why, INFO), `unverifiable` (report as suspect; never auto-fix).
- Ask before fixing Round 1 verified issues.
- After any fix agent runs, immediately re-judge before commit/push/done/session summary: ONE judge scoped to the changed hunks plus the frozen ledger; relaunch two only when the fix touched an authorization or data boundary — the same two triggers as the round-1 judge-count rule.
- Judges receive the task's acceptance criteria (or the change's delta-spec requirements) as review criteria. Naming/conventions are NOT a judge criterion (lint owns them).
- Complexity signals are MANDATORY input when the target touches `backend/**/*.ts`. Judges have no shell, so the orchestrator measures before launching them: from `backend/`, `npx oxlint --format json <touched .ts files>`, keep only `eslint(complexity)` and `sonarjs(cognitive-complexity)` diagnostics, and keep only those whose function (`labels[0].span.line` is its first line) contains a line the diff changes. The number opens a reading, it never closes one: the judge reads each function and either reports a `WARNING (real)` naming the concept an extraction would name, or records why it reads well as it is. Never ask for a split whose only gain is a lower number.
- Terminal states are only `JUDGMENT: APPROVED` or `JUDGMENT: ESCALATED`.
- After 2 fix iterations with remaining issues, ask the user whether to continue.

## Decision Gates

| Condition | Action |
|---|---|
| Target unclear | Ask for scope; do not launch judges. |
| No skill registry | Warn, proceed with generic criteria, and report `skill_resolution: none`. |
| Severe finding reported (by one or two judges) | Orchestrator verifies against the code; verified → ask/fix per round rules; refuted → INFO with reason; unverifiable → suspect, report. |
| Judges contradict | Verify both claims; if still contradictory, escalate. |
| Round 2+ has only theoretical warnings/suggestions | Report as INFO; do not re-judge. |

## Execution Steps

1. Confirm target and optional custom criteria.
2. Resolve exact skill paths from registry or warn if missing.
2b. If the target touches `backend/**/*.ts`, measure the complexity signals of the touched functions (Hard Rules) and inject them into every judge prompt.
3. Launch judges per the judge-count rule (one or two) via delegation.
4. Synthesize findings and VERIFY every severe finding against the code (verified / refuted / unverifiable); bucket theoretical warnings and suggestions as INFO.
5. Ask before Round 1 fixes; delegate a separate fix agent for verified, approved fixes only.
6. Re-judge with a single judge scoped to the changed hunks plus the frozen ledger (two only if the fix touched an authorization or data boundary); repeat until approved, escalated, or user asks to stop.
7. Before any terminal action, verify every active Judgment Day has a terminal state.

## Output Contract

Return `## Judgment Day — {target}` with round number, a `complexity:` line (`N signals → X reported, Y read as fine`, `none` when no touched function crosses a threshold, or `n/a` when the target touches no `backend/**/*.ts`), verdict table, verified/refuted/unverifiable counts, fixes applied, re-judgment result, each judge's `skill_resolution:` and `status:` lines, and final `JUDGMENT: APPROVED ✅` or `JUDGMENT: ESCALATED ⚠️`.

## References

- [references/prompts-and-formats.md](references/prompts-and-formats.md) — judge/fix prompts, warning rubric, verdict tables, and language snippets.
