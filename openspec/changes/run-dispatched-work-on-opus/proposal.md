# Proposal

Backlog task: T-536.

## Why

The dispatcher splits unattended work between three models: Qwen on a local LM Studio server, Sonnet for
`path:direct` and Opus for `path:sdd`. The local lane admits only `tier:minor`, needs a server started by
hand, and carries its own prompt, settings, reviewer, guards and scope rules. Of about 540 tasks in the
history of this repository 14 used it, and none is open. T-292 and T-335 were blocked because the model was
not loaded, and T-294 exists because the lane ran out of context.

The owner decided on 2026-12-28 to remove the lane instead of changing its model, and to run every
unattended task on Opus 5.6.

## What Changes

- **BREAKING** The local lane is removed: its settings, its prompt, the LM Studio check, its reviewer, the
  guards that only served it and its declared-files allowlist.
- **BREAKING** The `lane:` label ends. It is neither required nor offered, and the dispatcher ignores it on
  an old task, whatever its value.
- Every worker launches on `claude-opus-5-6`, for `path:direct` and `path:sdd`, declared once in the
  dispatcher's configuration. Today `lanes.json` declares two aliases that the code does not read.
- Sub-agents that declare no model run on Sonnet. A declared model is kept.
- `lanes.json` becomes `dispatcher.json`, and `lanes/frontier.settings.json` becomes
  `worker.settings.json`. **BREAKING** for a project that edited either file.
- A dispatched `tier:minor` task gets one blind judge inside the run, because the reviewer of the close
  existed only on the local lane.

The permissions, the forbidden paths and the security review of the frontier worker do not change.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `backlog-task-dispatcher`: one worker profile, one concurrency cap, ten guards, no model readiness check
  and no reviewer step in the close.
- `headless-harness-execution`: the requirements of the local executor end; the review of a dispatched Minor
  and the model of the sub-agents change.
- `backlog-task-lifecycle`: the taxonomy has no `lane:` label.

## Processes affected

None

## Business rules affected

None

## Harness rules applicable

- HR-ARTIFACTS-001 COMPLY: the CLI template copy is regenerated with the packager, never edited by hand.

## Impact

- `scripts/backlog/`, `.claude/skills/catalyst-backlog/`, `.claude/commands/polish.md`,
  `.backlog/config.yml`, `CLAUDE.md` and the generated template.
- More account quota per task: `path:direct` moves from Sonnet to Opus.
- Generated projects receive the change with `catalyst upgrade`. Their tasks keep working with the old label.
