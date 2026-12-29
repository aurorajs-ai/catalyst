# Tasks

Runner: `pnpm test:backlog`. Test first for every change of behaviour.

## 1. Exclusive lock

- [x] 1.1 Test: the holder is read and written inside one exclusive section; a dead PID frees the lock
- [x] 1.2 Run the read and the write of `acquireSingleFlight` inside an exclusive section

## 2. Creation command

- [x] 2.1 Tests with fakes: order, retry after a rejection, bound, failure of each step, wait for the lock
- [x] 2.2 Tests over real git: publication, rejected push with two clones, undo with no file or commit, a
  file staged by a person stays out, a commit made meanwhile survives, run from a worktree
- [x] 2.3 `scripts/backlog/create.ts` and the `backlog:create` script

## 3. Subtasks of a worker

- [x] 3.1 Test: `--subtask` runs the creation command with the same arguments and fails when it fails
- [x] 3.2 Run it from `worker-edit.ts`

## 4. Instructions and documentation

- [x] 4.1 `catalyst-backlog` skill: creation command, assignment at creation, tasks of another developer,
  section 4.1; regenerate the skill registry
- [x] 4.2 README of the dispatcher: module table, process model, operator commands

## 5. Verification

- [x] 5.1 Regenerate the template mirror; run the backlog and packager suites
- [x] 5.2 Measure with the real CLI: two clones that create at once, and several creations on one machine
- [ ] 5.3 Spec conformity, in fresh context
- [ ] 5.4 Final verification in fresh context: `judgment-day`, single-judge mode
