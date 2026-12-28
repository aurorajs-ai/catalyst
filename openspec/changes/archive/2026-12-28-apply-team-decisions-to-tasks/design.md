# Design

## Context

See proposal.md for the motivation. Measured with the real Backlog.md 2.1.0 on a throwaway board:

- `decision search` matches text, not meaning. With an accepted decision about «divisa», the queries «moneda»,
  «tipo de cambio» and «Exportar importes en euros» return nothing.
- `decision list --plain` stops at 50 items; `--json` returns all of them, each with id, title and status.
- `task edit --add-decision` accepts an id that does not exist and a decision that is only proposed, with exit
  code 0. `task view` shows the linked ids without their titles.
- `task promote-answer <task> <n>` creates a decision from an answer with the status proposed and records the
  link on both sides. Repeating it returns the same decision. The task shows it as `Project decision:` under the
  answer, not in its `Decisions:` line, so the instructions name both places.
- A decision file is named after its title. Its id lives in the front matter.
- `isBoardManagedBacklogPath` returns `false` for `.backlog/decisions/`, so the board commit leaves it out.
  Once a decision is tracked, an edit of it would stay uncommitted and `git rebase` refuses a dirty tree, which
  stops the synchronization of the whole board.

A dispatched worker has no access to the `backlog` CLI. It can read its slot and run `git show`.

## Goals / Non-Goals

**Goals:** an agreement is asked once; it reaches the whole team; a reader knows which record to use.

**Non-Goals:** converting past agreements into decisions; changing the format of either rule catalog; a guard
or a hook that enforces the consultation; giving a worker a command to write decisions.

## Decisions

### 1. Read every accepted title, do not search

The AI runs `backlog decision list -s accepted --json`, picks the related titles by meaning and opens them with
`decision view`. This is why a title states the whole agreement in one sentence.

- *`decision search`*: rejected on the measurement; a miss is silent and looks like "nothing was decided".
- *A hook that injects decisions into the prompt, like the rule catalogs do*: rejected. It needs keywords in
  each decision, a format that Backlog.md does not have, and a new piece to maintain.

The cost grows with the number of decisions, one line each. There are none today.

The Task Gate and the Intent Gate of `CLAUDE.md` name this step in one sentence each: «trabajemos T-12» and an
ambiguous request reach neither `/task` nor the skill before the AI asks.

### 2. Link only ids from that list

The CLI does not validate the link, so the instruction does: an id comes from the accepted list or is not
linked. No check is added behind it; `task view` already warns about an id that does not exist.

### 3. Use `promote-answer`, and accept in a separate step

`promote-answer` always creates a proposal, so the yes of the person maps to one visible command,
`decision accept`. When the agreement was reached in the conversation and no question exists, the AI uses
`decision create`, also as proposed. Decisions are written in the main checkout, with `BACKLOG_CWD` from a
worktree: the CLI writes in the current directory, and a decision written in a worktree would travel in its
branch.

### 4. The worker suggests in the text of its question

The alternative was a new wrapper flag that runs `promote-answer`. Rejected: the worker stops when it asks, so
the person who answers is already there to promote the answer, and the wrapper stays as narrow as it is.

### 5. `.backlog/decisions` joins the structural entries of the board commit

Backlog.md owns that directory whole, as it owns `tasks/`, so it goes in `STRUCTURAL_BACKLOG_ENTRIES` and not
in the filter by id that `docs/` needs because it shares its directory with foreign files. The log message that
lists the schema of the board is updated with it.

### 6. The rule cites the decision; its format does not change

`Origen` is free text that no validator checks. It takes `openspec/changes/archive/<name>/proposal.md;
decision-N`. The promote script writes the path, and the AI adds the decision in the step that fills the rule,
reading it from the Backlog task of the change. The script is not changed: it has no access to the board.

### 7. One comparison, in the README of the business rules

`docs/business-rules/README.md` holds the table; `docs/harness-rules/README.md` and the three skills link to it.
A copy in each would drift. A new `docs/decisions/` folder would hold one table. HR-DOCS-001 allows it: the
README gains orientation, not the rule template.

| | Decision | Business rule | Harness rule |
| --- | --- | --- | --- |
| Answers | What did we agree, and why? | What does the system always meet for the business? | How is the code of this project built? |
| Moment | Before building | After: the code already meets it | While writing any code |
| Example | «Los importes se guardan en la divisa del documento, porque el proveedor reclama en ella» | «Una factura en otra divisa guarda el importe original y el cambio aplicado» | «El código entre bounded contexts vive en `@bridges/`» |
| Who changes it | A person accepts or replaces it | It is derogated and a new one is created | It is derogated and a new one is created, in a change of its own |
| Lives in | `.backlog/decisions/` | `blueprint/<bc>/business-rules/` | `blueprint/harness-rules/` or `blueprint/<bc>/harness-rules/` |
| Used when | A task is created or designed | Code of that aggregate changes | A file under its paths is written |

To choose: a choice for one task stays in its questions. If the code already meets it and the business would
recognize it, it is a business rule. If it limits how code is written, it is a harness rule. If it is an
agreement with a reason that guides later work, it is a decision. One agreement can give a decision and a rule:
the decision keeps the reason and the rule cites it.

If a decision contradicts an active rule, the rule holds until it is derogated. For a business rule, the task that
applies the decision does it; for a harness rule, a change of its own does it first, as its catalog requires.

### 8. Test strategy

The code change is test-first with `node --test` through `pnpm test:backlog`. The instructions are tested by
use: the same request runs in a real session without the change and with it, on a disposable clone whose remote
is a local bare repository, so nothing reaches the real board.

## Risks / Trade-offs

- [Nothing forces the AI to read the decisions] → The instruction sits in the creation step of the skill, and
  the before/after session shows whether it works. A guard waits for an incident.
- [A retry reuses the branch of the failed attempt, which may lack a newer decision] → The worker reads the
  decisions from `origin/main`, which the slot fetches, with the `git show` it already has.
- [A decision written on a machine with no scheduled pass stays there] → Same limit as tasks today; the README
  of the dispatcher says it.
