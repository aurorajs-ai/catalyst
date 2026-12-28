# Design

## Context

`launch.ts` builds two different `claude` commands, one per lane, and `close.ts` judges their diffs with two
different rules. Everything that is specific to the local lane exists because its model was weak or because
it ran without the harness.

## Decisions

### 1. Remove the lane, do not rename it

With one model there is one profile, so a `lane` value would carry no information. The label, the type, the
per-lane capacity and the `lane` field of a slot and of a lock end. A `slots.json` or a lock written before
this change still loads: the extra field is ignored. An old task keeps its label, and nothing reads it.
Alternative considered: keep `lane:local` as an alias of the other lane. Rejected, because every reader would
keep a branch that does nothing.

### 2. One model, by its full name, in one place

`dispatcher.json` declares `worker.model: "claude-opus-5-6"` and `buildLaunch` passes that value. The alias
`opus` would move to the next model on its own. Today the code hardcodes the aliases and `lanes.json`
declares them again without effect; that copy goes.

### 3. Sonnet is the default of the sub-agents, not their only model

`dispatcher.json` declares `worker.subagentModel: "sonnet"`, and the launch passes it as
`CLAUDE_CODE_SUBAGENT_MODEL`. Measured on 2026-12-28 with Claude Code 2.1.358 and a main model of Opus 5.6:

| Agent call | Model it ran on |
| --- | --- |
| project agent or `general-purpose`, no model declared | Sonnet 5.6 |
| agent whose definition declares `haiku` | Haiku 5.5 |
| `general-purpose`, call with `model: opus` | Opus 5.6 |
| `Explore` or `Plan`, no model declared | Opus 5.6, the model of the parent |

The variable does not reach `Explore` and `Plan`, so the addendum of the worker tells it to pass a model in
those calls. The root `CLAUDE.md` already asks for one in every call. Forcing the variable
(`CLAUDE_CODE_SUBAGENT_MODEL_FORCE`) is rejected: it would also replace the declared models. Claude Code older
than 2.1.251 lets the variable replace declared models; the README says so.

### 4. A dispatched Minor gets one blind judge inside the run

The reviewer of the close (`reviewer.ts`) ran only on the local lane, so a Minor task on the frontier lane
got no review at all. From now on every dispatched Minor runs one `judgment-day` judge in fresh context, with
the acceptance criteria as its checklist, as a Medium task on the direct path does. The exception of the
root `CLAUDE.md` says so. `reviewer.ts` and the `reviewer` step are removed.

Alternatives considered:

- **Keep the reviewer in the close for Minor.** It is enforced by code, but it is a second review mechanism
  with its own prompt, credentials and verdict parser, for one tier.
- **No review.** Opus is not a weak model, but nobody watches the run, and the person who reads the pull
  request would be the first reader.

What is lost: the code no longer proves that the review ran. The same already holds for Medium and Complex
tasks. The acceptance gate of the close and the person who merges remain.

### 5. The scope check keeps the frontier rules only

The declared-files allowlist, `LOCAL_FORBIDDEN_PATHS` and the security-path refusals applied to the local
lane. The hard list, the soft list, the supervised-only list, the `.claude` guard and the mirror rule do not
change. A task without `Files to touch:` passes guard 1, as a frontier task does today. A change on the
security surface still goes through `/security-review`, as the addendum requires.

### 6. New file names

`lanes.json` and `lanes/` would name something that no longer exists. They become `dispatcher.json` and
`worker.settings.json`. A project that edited the old files gets a conflict in `catalyst upgrade`, which is
the right moment to move its edits.

### 7. Tests

Runner: `pnpm test:backlog`. The tests of the frontier rules must keep their assertions; only the arguments
that named a lane change. New behaviour gets its test first: the model of both paths, the sub-agent variable,
an old task with `lane:local`, a task without `lane:`, a legacy `slots.json`.

## Risks

- **More quota.** `path:direct` averaged 3.63 $ per attempt on Sonnet, over 70 attempts, by Claude Code's own
  estimate. A follow-up task measures the first 10 `path:direct` tasks on Opus: attempts, blocks and cost.
- **The full model name ages.** Moving to a later model is one edit in `dispatcher.json`.
- **The concurrency cap stays at two**, the frontier value. The third slot is spare, as it was when the local
  lane was idle.
