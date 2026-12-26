# Tasks

Backlog task: T-531. Its acceptance criteria are cited as `[AC#n]`. Tier Medium.

TDD is active. Runner: `pnpm --filter aurora-back test src/@bridges/auditing/ src/@bridges/providers/auditing`.

## 1. Backend switches

- [x] 1.1 Rename the two parser specs and point them and the two provider specs at the new keys and parser names (design D2). Add to the HTTP provider spec the case where only data-change auditing is off (the writer spec already covers the opposite one). Verify the runner fails on the new key names before the code changes [AC#1]
- [x] 1.2 Rename the two parsers, their files and their barrel exports, and read the new keys in the two providers, with the new names in the error and in the boot warning. Cite `@rule BR-AUDITING-DATA-CHANGE-005` and `@rule BR-AUDITING-HTTP-COMMUNICATION-005` in the JSDoc of the functions that implement them. Verify the runner passes and `pnpm --filter aurora-back exec tsc --noEmit` is clean [AC#1]
- [x] 1.3 Replace the old names in the comments of the disabled adapters and of the two retention services, and in `backend/test/acceptance/auditing/`. Verify the auditing acceptance tests pass, locally or in the `back e2e` workflow of the pull request [AC#1, AC#2]

## 2. Manifest, rules and documentation

- [x] 2.1 Declare the two new keys with `'true'` in `blueprint/packages/tools.yaml` in place of the old ones. Verify with `git diff` [AC#3]
- [x] 2.2 Edit in place BR-AUDITING-DATA-CHANGE-004, BR-AUDITING-DATA-CHANGE-005 and BR-AUDITING-HTTP-COMMUNICATION-005 (names, keywords, parser paths and line numbers, `last_updated`), then run `pnpm br:generate`. Verify `pnpm br:check` passes [AC#2, AC#5]
- [x] 2.3 Replace the old names in `blueprint/auditing/CONTEXT.md` and in the `catalyst-tools` skill, and regenerate `.claude/skills/REGISTRY.md` with `catalyst-update-skill-registry`. Verify `git grep -w` finds no old name in them [AC#2]
- [x] 2.4 Add the BREAKING entry to `packages/cli/CHANGELOG.md`: rename both keys, with their value, in the `.env` of every environment, in the same deployment; an old key with `false` has no effect. Verify by reading the entry against [AC#4]
- [ ] 2.5 Regenerate the CLI mirror with `node scripts/packager/publish.mjs`. Verify `pnpm test:packager` passes and the mirror holds no old name [AC#2, AC#3]

## 3. Verification

- [ ] 3.1 SPEC CONFORMITY, in fresh context with a read-only verifier: classify every requirement and scenario of the two spec deltas as implemented, partial or missing, with file:line and test evidence
- [ ] 3.2 `/security-review` over the diff, in fresh context: the change touches the configuration that disables an audit log. Fix confirmed findings
- [ ] 3.3 FINAL verification, in fresh context: one blind judge (`judgment-day`, single-judge mode) with the acceptance criteria of T-531 as checklist. Fix verified findings
- [ ] 3.4 Run `/processes:check` and `/business-rules:check`, and review the manual of `auditing` with `catalyst-user-manual`. Record each outcome in T-531 [AC#5, AC#7]

## Workflow follow-up

- Archive the change in the same pull request, so the main specs take the new names [AC#2].
- Update the docs project with `catalyst-docs-from-spec` and record its pull request in T-531 [AC#6].
