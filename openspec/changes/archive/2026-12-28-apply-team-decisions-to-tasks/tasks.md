# Tasks

## 1. The decisions reach the team

- [x] 1.1 Write the failing tests in `scripts/backlog/dispatch.test.ts`: a path under `.backlog/decisions/` is
  board-managed, and the board commit stages a new, an edited and a removed decision; see them fail with
  `pnpm test:backlog`
- [x] 1.2 Add `.backlog/decisions` to `STRUCTURAL_BACKLOG_ENTRIES` and to the log message; the tests of 1.1 pass
- [x] 1.3 Say in `scripts/backlog/README.md` that decisions travel with the board, and with which limits; verify
  that the text matches the behavior seen in 5.1

## 2. Consult and record decisions

- [x] 2.1 Run the "before" session on a disposable clone: accepted decision with other words, request for a task,
  no change applied; keep what it asked and what it linked as the baseline
- [x] 2.2 Add to the `catalyst-backlog` skill the consultation before asking, the `--decision` field, how an
  answer becomes a decision, and the offer in the release flow; replace the last line of section 10.1; verify
  that every command in it runs on the throwaway board
- [x] 2.3 Tell the worker in `worker-addendum.md` to read the linked decisions in its slot and to suggest a
  decision inside its question; verify that the template still renders with `pnpm test:backlog`
- [x] 2.4 Add to `/task` the step that reads the linked decisions before designing; verify it in 5.2
- [x] 2.5 Name the step in the Task Gate and in the Intent Gate of `CLAUDE.md`; verify it with a real session that
  starts a task with «trabajemos T-nn»

## 3. The rule cites its decision

- [x] 3.1 Admit `decision-N` in `Origen` in `format.md`, and add the step to `/business-rules:promote` and to the
  workflow reference; verify with `pnpm br:validate` on a rule that cites one, then undo that rule

## 4. One responsibility per record

- [x] 4.1 Add the comparison, the way to choose and the contradiction case to `docs/business-rules/README.md`, in
  Spanish; verify with `pnpm hr:validate` and that no rule template enters the README (HR-DOCS-001)
- [x] 4.2 Link to it from `docs/harness-rules/README.md` and from the skills `catalyst-backlog`,
  `catalyst-business-rules-guard` and `catalyst-harness-rules-guard`; verify that every link resolves
- [x] 4.3 Regenerate the skill registry with `catalyst-update-skill-registry`; verify that it lists the skills
  with no drift

## 5. Close

- [x] 5.1 Create, accept and edit a decision in a clone, run the synchronization against a local bare remote and
  read the decision from a second clone
- [x] 5.2 Run the "after" session with the request of 2.1: it links the decision and does not ask what it settles
- [x] 5.3 Regenerate the template mirror (`node scripts/packager/publish.mjs`) and run the backlog, packager and
  hook suites
- [x] 5.4 SPEC CONFORMITY: a read-only verifier in fresh context classifies every requirement and scenario as
  implemented, partial or missing, with evidence; what is not implemented goes back before 5.5
- [x] 5.5 FINAL verification: one blind judge (`judgment-day`, single-judge mode) in fresh context, then fix what
  is confirmed
