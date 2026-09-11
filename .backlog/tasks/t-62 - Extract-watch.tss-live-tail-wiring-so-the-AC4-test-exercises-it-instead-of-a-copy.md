---
id: T-62
title: >-
  Extract watch.ts's live-tail wiring so the AC4 test exercises it instead of a
  copy
status: In Progress
assignee: []
created_date: '2026-09-11 10:45'
updated_date: '2026-09-11 11:07'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-30
priority: low
type: chore
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
T-30 made `pnpm backlog:watch <id>` tail `stream.jsonl` live. Its AC4 test ("main()'s live-tail wiring over a growing stream.jsonl", watch.test.ts:425) does NOT call `main()`: it declares its own `createLiveRenderer`, its own `remainder` and its own `onChunk`, re-implementing by hand the loop `main()` holds at watch.ts:371-383, and then drives `followFile` over a temp file of its own.

Two consequences, both measured by reading the merged diff of PR #149 on 2026-09-11:

1. The test protects a COPY of the wiring, not the wiring. Editing `main()`'s loop leaves every test green.
2. `main()`'s catch-up half is never executed by any test. The test starts `followFile` on a file that does not exist yet, with no `initialSize`. But catching up is the COMMON path in real use: a person attaches a watcher minutes into a live dispatch, when `stream.jsonl` already holds output. A wrong `consumedSize` there duplicates lines or silently skips a block, and the `remainder` handoff from the catch-up read into `followFile`'s first chunk is untested too. `followFile`'s own `initialSize` unit test (watch.test.ts:377) covers the callee, never that `main()` computes and passes the right number.

The fix is one extraction, no new behaviour: move watch.ts's lines 32-71 of `main()` (the renderer, the `remainder`, `renderChunk`, the catch-up read and the `followFile` call) into an exported function, and have the AC4 test call THAT instead of its hand-written copy. Suggested shape, following the injection `watch.ts` already uses for `schedulePoll`, `lockExists` and `readRange`:

```
export function tailAttemptStream(input: {
  streamPath: string;
  lockExists: () => boolean;
  out: (line: string) => void;      // console.log in production, a collector in the test
  onExit?: () => void;
  schedulePoll?: PollScheduler;
}): void
```

`main()` keeps the argv parsing and the path resolution, and calls it. Net effect on the line count is near zero: the test gets SHORTER, because its 11-line copy of `onChunk` is deleted.

DELIBERATELY OUT OF SCOPE, decided 2026-09-11: the composition of the tailed path itself (`path.join(taskDir, latest, 'stream.jsonl')`) stays inside `main()` and stays untested. Extracting it too would buy little — a wrong path makes the command print nothing at all, which is caught on the first real use, unlike the silent half-failures above. Do NOT extract argv parsing or the `console` wiring either: this command is 50 lines and a person reads it twice a month.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/watch.ts
- scripts/backlog/watch.test.ts

Allowed new artifacts: none. `tailAttemptStream` is a function inside an existing module, following that module's established injection pattern - not a new category, directory or convention.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 main()'s catch-up half and its live-tail half both run inside one exported function that the test calls directly
- [ ] #2 The AC4 live-tail test no longer declares its own renderer, remainder or onChunk: it drives the exported function
- [ ] #3 A test covers attaching to a stream.jsonl that ALREADY holds lines: the pre-existing lines render once, and the lines appended afterwards render too, with none duplicated or skipped
- [ ] #4 No behaviour change: pnpm test:backlog passes and the rendered output is byte-identical to what renderStream produces for the same final content
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
