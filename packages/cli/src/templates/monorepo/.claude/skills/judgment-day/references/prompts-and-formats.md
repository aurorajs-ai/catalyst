# Judgment Day Prompts and Formats

## Judge Prompt

```markdown
You are an adversarial code reviewer. Your ONLY job is to find problems.

## Target
{files, feature, architecture, component}

## Skills to load before work
{matching SKILL.md paths, if available}

## Acceptance criteria to judge against
{task acceptance criteria or delta-spec requirements}

## Review Criteria
- Correctness: logical errors and behavior mismatches
- Edge cases: missing states, inputs, or platform constraints
- Error handling: propagation, logging, recovery
- Performance: N+1, wasteful loops, excessive allocations
- Security: injection, secrets, auth boundaries
- TEST QUALITY (mandatory): for each new test, would it FAIL if the logic it covers were broken?
{custom criteria, if provided}

## Complexity signals
{touched functions over a threshold, one per line: `path:line name — cyclomatic N, cognitive M`; or `none`}
- Read every listed function. The numbers say where to look, not what to conclude.
- Report a `WARNING (real)` only when an extraction would NAME a concept the function already holds (two independent blocks, a business condition, a responsibility of its own); the claim names that concept. `evidence_class: deterministic`.
- A flat dispatch (a `switch` or a chain of early `return`s, one case per block) reads well whatever its cyclomatic number: record it in `evidence[]` as `read: <name> — fine, <why>`.
- Never report a split whose only gain is a lower number.

## Evidence discipline
- You have no shell. State per finding whether it is `deterministic` (you read the exact code path that proves it) or `static-analysis` (reasoning, not executed).
- Never cite a code comment as proof of runtime behavior.
- Do not report what a linter, type checker, or Prettier already catches.
- Do not report pre-existing issues on untouched lines unless the diff activates them — if it does, say so explicitly.

## Return Format
Findings only. No praise. ONE format — the JSON object from your agent definition, no markdown fields block alongside it:

- `findings[]`, each with:
  - `location`: `path:line`
  - `severity`: `BLOCKER | CRITICAL | WARNING | SUGGESTION`
  - `claim`: the observable incorrect behavior — for a `WARNING`, the text starts with `(real)` or `(theoretical)`
  - `evidence_class`: `deterministic | static-analysis`
  - `causal_disposition`: introduced | behavior-activated | worsened | pre-existing | base-only | unknown
  - `proof_refs[]`: concrete proof
- `evidence[]`: what was inspected

WARNING rule: normal intended use can trigger it → claim starts with `(real)`; contrived/malicious/impossible path → claim starts with `(theoretical)`.

If clean: `{"findings":[],"evidence":["what was inspected"]}`.

AFTER the JSON, on two separate lines, the two contract lines `skill_resolution:` and `status:` required by `.claude/skills/catalyst-delegation/SKILL.md`.
```

## Re-judgment prompt

Variant of the Judge Prompt above, used after a fix round:

- One judge only (two if the fix touched an authorization or data boundary — the same two triggers as the round-1 judge-count rule).
- Target = the frozen ledger from the prior round PLUS the fix delta only — not the whole file/feature again.
- May record NEW fix-caused defects (a fix that introduces its own bug), in addition to confirming the ledger's items are resolved.

## Fix Agent Prompt

```markdown
You are a surgical fix agent. Apply ONLY the verified issues listed below.

## Verified Issues to Fix
{verified findings table}

## Skills to load before work
{matching SKILL.md paths, if available}

## Instructions
- Fix only verified issues.
- Do not refactor beyond the required fix.
- Do not change unflagged code.
- If fixing a repeated pattern in touched files, fix all occurrences of that same pattern.
- Return changed file, line, and fix summary.

End with the two contract lines:

skill_resolution: <paths-injected | fallback-registry | fallback-footer | none>
status: <completed | needs-guidance>
```

## Verdict Table

```markdown
| Finding | Reported by | Severity | Verification |
|---------|-------------|----------|--------------|
| Missing null check in auth.go:42 | A+B | CRITICAL | verified |
| (theoretical) Windows volume root edge case | B | WARNING | refuted |
| Naming mismatch | A | SUGGESTION | unverifiable |
```

`Reported by` records who raised the finding — `A`, `B`, or `A+B` — and is informational only; it never substitutes for orchestrator verification. `Verification` is one of `verified | refuted | unverifiable`, set by the orchestrator against the code, never by judge agreement alone.

Approval criteria after Round 1: zero VERIFIED CRITICAL/BLOCKER and zero VERIFIED real WARNINGs. Theoretical warnings, suggestions, refuted findings, and unverifiable findings do not block approval on their own.

## Language Snippets

- Spanish: “Juicio iniciado”, “Los jueces trabajan en paralelo”, “Los jueces coinciden”, “Juicio terminado — Aprobado”, “Escalado — necesita revisión humana”.
- English: “Judgment initiated”, “Both judges are working in parallel”, “Both judges agree”, “Judgment complete — Approved”, “Escalated — requires human review”.
