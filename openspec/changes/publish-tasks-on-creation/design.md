# Design

## Context

See `proposal.md`. The owner agreed on the flow on 2026-12-28: pull `main`, create, commit only that file,
push; on a rejected push undo and repeat.

Measured on 2026-12-29 with Backlog.md 2.1.1 in disposable repositories:

- `backlog task create` writes exactly one file, also for a subtask, and prints `Created task <id>` and
  `File: <absolute path>`. It does not run `onStatusChange`, not even with `-s Queued`.
- `--draft` and `-s Draft` write `.backlog/drafts/draft-N`, which has no task number.
- `pnpm <script> <args>` forwards `$`, backticks, quotes and line breaks unchanged.

The single-flight lock (`acquireSingleFlight`) reads the PID and then writes its own. Its comment states
that two passes that start in the same instant can both acquire it.

## Goals / Non-Goals

**Goals:** a number shown is final; no duplicate and no lost task between clones; no trace of a failure.

**Non-Goals:** tasks created by hand; other numbered records; an outbox for work without network.

## Decisions

**D1. The pull is `syncBoard`.** The main checkout often has board edits that nobody committed, and a rebase
refuses a dirty tree. `syncBoard` already commits them, fetches, rebases and pushes, and it classifies every
failure. A plain `git pull --rebase` would fail in the normal state of that checkout. Consequence: if that
step commits board edits of the person and then the network fails, that commit stays, as in every pass. It
never contains the new task, because the task does not exist yet.

**D2. Undo is a compare-and-swap.** `git update-ref refs/heads/main <parent> <own commit>` moves the branch
only if it still points to the commit of this command, so a commit that a person made meanwhile is never
lost. `git rm -f` then removes the file from the index and the disk. `git reset` has no such check.

**D3. The commit names its file.** `git commit -- <file>` leaves out whatever a person staged, and runs with
`--no-verify`, like every board commit. Paths are passed as literal pathspecs.

**D4. The lock is acquired inside a critical section.** `acquireSingleFlight` runs its read and its write
under `createRegistryLock`, the exclusive-create lock that already protects `slots.json`. The PID stays the
owner, so a dead process still frees the lock. A pass that finds it taken exits, as today; the timer runs
the next one. A creation waits, says so, and gives up after five minutes. A pass holds the lock until it has
prepared a slot, and that can include an installation of dependencies.

**D5. The wrapper of the worker runs the command as a process.** `dispatch.ts` imports `launch.ts`, which
imports `worker-edit.ts`: an import of the creation module there closes a cycle. The wrapper already runs
`backlog` as a process, so it runs `create.ts` instead.

**D6. Five attempts.** In each round one clone wins, so the bound is reached only with more than five
simultaneous rounds lost in a row. `syncBoard` keeps its own bound.

**D7. A draft is refused.** It has no number to publish. The check looks at where the file was written, so it
covers both ways to ask for one.

**Tests.** `pnpm test:backlog`. The order and the bound against fakes; publication, rejection and undo over
real git with a bare remote and two clones. The two-clone run with the real CLI is measured by hand.

## Risks / Trade-offs

- [A process killed between its commit and its push leaves a commit that the next synchronization
  publishes] → The window is one push. The number could then repeat, as with a task created by hand.
- [A dirty tracked file outside the board makes the creation fail] → The same visible refusal as a pass; the
  message names the cause.
- [A `Queued` transition that arrives during a creation finds the lock taken] → Its admission runs before
  the lock, and the timer dispatches the task.
