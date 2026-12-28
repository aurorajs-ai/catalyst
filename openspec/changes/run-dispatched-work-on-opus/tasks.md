# Tasks

Runner: `pnpm test:backlog`. Test first for every change of behaviour.

## 1. One worker profile

- [x] 1.1 Tests: both paths launch on `claude-opus-5-6` read from the configuration; the launch sets
  `CLAUDE_CODE_SUBAGENT_MODEL`; an old task with `lane:local` launches; a task without `lane:` launches
- [x] 1.2 Replace `lanes.json` and `lanes/` with `dispatcher.json` and `worker.settings.json`, and load them
- [x] 1.3 Remove the local launch, its settings, its prompt files and the LM Studio check
- [x] 1.4 Replace the capacity per lane with one cap; a legacy `slots.json` and a legacy lock still load

## 2. Guards, close and board wrapper

- [x] 2.1 Remove guards 2 and 4, the local reasons of guard 1 and the `lane` triage
- [x] 2.2 Remove the reviewer step, `reviewer.ts`, the declared-files allowlist and `LOCAL_FORBIDDEN_PATHS`
- [x] 2.3 The rules of the frontier lane keep their tests and assertions
- [x] 2.4 The subtask wrapper neither requires nor reads `lane:`
- [x] 2.5 The execution record names no lane and no LM Studio

## 3. Instructions and documentation

- [x] 3.1 Addendum of the worker: one judge for a Minor, a model in `Explore` and `Plan` calls, no `lane:`
- [x] 3.2 Root `CLAUDE.md`, the `catalyst-backlog` skill, `polish.md`, `.backlog/config.yml` and the README
- [x] 3.3 Board: remove the `lane:` label from the open tasks of this repository
- [x] 3.4 Follow-up task that measures the first 10 `path:direct` tasks on Opus

## 4. Verification

- [x] 4.1 Regenerate the template mirror and run the backlog, packager, hook and CLI suites
- [x] 4.2 Launch a real worker on a test board and read its model from the log
- [x] 4.3 Spec conformity, in fresh context
- [x] 4.4 Security review of the diff, in fresh context: the permissions and the refused paths of the worker
- [x] 4.5 Final verification in fresh context: `judgment-day` with two blind judges and `/code-review high`
