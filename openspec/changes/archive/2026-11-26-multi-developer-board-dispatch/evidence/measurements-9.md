# Measurements 9.1, 9.2, 9.3 (T-415)

Measured on 2026-11-25 against the code of branch `task/T-415`. Nothing here touched the real board, the
main checkout or the live agents `dev.aurora.backlog-dispatch*`.

## Test rig

- Root: `<S>` = the session scratchpad `t415-measure/`. Remote = `<S>/remote.git` (local bare repository,
  nothing pushed to GitHub). Clones `<S>/t415-measure-a` (identity `ana`) and `<S>/t415-measure-b`
  (identity `ben`); the basenames are unique so the launchd labels are `dev.aurora.backlog-dispatch.t415-measure-a|b`.
- Minimal repository seeded with the branch's `scripts/backlog/` and `scripts/_catalog-runtime/`, the root
  `package.json`/`pnpm-lock.yaml`, `scripts/worktree-link.sh`, `.claude/skills/catalyst-backlog/` (worker prompts),
  `.backlog/config.yml` (the branch's, without `onStatusChange` so no callback fires) and a `.backlog/team.yaml`
  with two developers (`ana`, `ben`). `node_modules` is a symlink to the worktree's install.
- `.backlog/.dispatch/assignee` = `ana` in A and `ben` in B (the file `daemon install` writes; for 9.1/9.2
  written by hand).
- A pass is `node_modules/.bin/tsx scripts/backlog/dispatch.ts` in the clone (the body of `pnpm backlog:dispatch`;
  `pnpm` itself was bypassed because it tries to install dependencies in a repository with no workspace file).
- No real worker: `<S>/stubs/` is FIRST on PATH for every pass and in the PATH baked into both plists, with
  fake `claude`, `gh`, `openspec`, `catalyst`, `pnpm`, `npx` that append their argv to `<S>/stub-argv.log` and
  exit 0 (`gh` prints `[]`; the `npx` stub only re-dispatches `tsx` for the daemon). The real `backlog` 1.57.4 and
  `git` are used.
- Successful passes are silent about the sync: the log line is `pass 1 complete — outcome=...`. The sync is
  observed through `git log`, the remote tip and `GIT_TRACE`. The ENOENT noise "could not hash pnpm-lock.yaml"
  from the first passes (lockfile not yet seeded) is filtered out of the excerpts.

## 9.1 (AC #2): two clones, one roster, board changes reach the remote and each other

### Phase 1: plain synchronization (A and B each commit a board change, run a pass)

Commands (script `m91.sh`): edit a task note in each clone (`backlog task edit 1|2 --notes ...`), then pass A,
pass B, pass A.

```
A dirty:   M ".backlog/tasks/t-1 - Task-of-ana.md"
B dirty:   M ".backlog/tasks/t-2 - Task-of-ben.md"
### PASS A      -> pass 1 complete — outcome=no-queued-task
remote: 4d2184b chore(backlog): sync board state (housekeeping)        <- A's commit
### PASS B      -> pass 1 complete — outcome=no-queued-task
remote: ce1e02b chore(backlog): sync board state (housekeeping)        <- B's commit, rebased over A's
        4d2184b chore(backlog): sync board state (housekeeping)
### PASS A (second)
--- A sees B's change:  .backlog/tasks/t-2 - Task-of-ben.md:35:B-change-1 ...
--- B sees A's change:  .backlog/tasks/t-1 - Task-of-ana.md:35:A-change-1 ...
HEAD A = HEAD B = remote main = ce1e02b1a3433cd6b85f18ad6a819e153ef32a83
```

Result: both commits are on the remote, linear history, and each clone sees the other's change (B within its
own pass, A after its next pass).

### Phase 2: forced concurrent push

How it is forced, deterministically (script `m91d.sh`): clone B has a board change already committed. A
`git` wrapper placed first on PATH for pass A only, on A's FIRST `git push origin main`, makes clone B push
first (real `git -C <B> push origin main`) and then execs the real `git push` of A. So A's push starts from a
stale base after A's fetch and rebase. `GIT_TRACE` records every git command of the pass.

```
remote before: 14db4a9 chore(backlog): sync board state (housekeeping)
WRAP: clone B pushes between A's fetch and A's push
To <S>/remote.git   14db4a9..3adf5d3  main -> main                     <- B's push
git commands in pass A (GIT_TRACE):
  git fetch origin --prune
  git rebase origin/main
  git push origin main        <- B's push (inside the wrapper)
  git push origin main        <- A's push: rejected (non-fast-forward, "fetch first")
  git fetch origin --prune    <- retry: new fetch
  git rebase origin/main
  git push origin main        <- accepted
remote after A: 1146e3a chore(backlog): sync board state (housekeeping)   <- A, on top of
                3adf5d3 chore(backlog): B board change 4 (manual commit)  <- B's
### PASS B, PASS A (again)
A sees B-change-4: t-2 ...    B sees A-change-4: t-1 ...
HEAD A = HEAD B = remote main = 1146e3a24f7b0b77b766c108ba044f289c1270b1
```

Result: exactly one rejection, resolved by the retry (fetch, rebase, push), history linear, both changes on
the remote.

### Finding (fixed, see "Fix and re-measurement"): the lost race was not always classified as a retryable rejection

An earlier attempt forced the race with a `pre-push` hook (the other clone pushes AFTER git read the remote
refs and BEFORE it sends objects). Git then answers with a different wording, and `dispatch.ts`
`PUSH_REJECTED_PATTERN = /\[rejected\]|non-fast-forward|fetch first/i` does not match it, so the pass reports
`push-failed` and does NOT retry (the next pass recovers):

```
dispatch.ts: Sincronización del tablero: push-failed: Command failed: git push origin main
remote: error: cannot lock ref 'refs/heads/main': is at 72c6adb... but expected 141e64a...
 ! [remote rejected] main -> main (failed to update ref)
GIT_TRACE: fetch, rebase, push   (a single push, no second fetch)
```

The same wording appeared, unforced, in the 9.3 simultaneous passes below (two daemons started at the same
instant): `reconciler.log` of A (first pass) and B (second pass) both show `push-failed` with
`[remote rejected] ... (failed to update ref)`. Whether GitHub answers a lost race with `fetch first` or with
this form was NOT measured here (the remote is a local bare repository). Left for the owner; no production
code was changed.

## 9.2 (AC #3): a task of B depends on a task of A, A's `Done` unblocks B with no manual edit

Setup (`m92d.sh`; first attempts on T-3..T-8 are discarded runs that exposed rig gaps: guard 1 needs a
`Test command:`, the slot needs `scripts/worktree-link.sh` and the worker prompts): on A create `T-9`
(`@ana`) and `T-10` (`@ben`, `--depends-on T-9`, `Test command: pnpm test`, labels
`tier:minor lane:frontier path:direct mode:headless`), pass A (publishes), pass B (receives), B sets
`T-10` to `Queued`.

```
### PASS B #1 (T-9 is still To Do on the board)
dispatch.ts: pass 1 complete — outcome=waiting (T-10: dependency-not-done)      <- guard 3: wait
stub argv so far: (empty)
### A moves T-9 to Done  (backlog task edit 9 -s Done)
### PASS A         -> pass 1 complete — outcome=no-queued-task
remote: T-9 ... status: Done
B working tree before its pass: status: To Do                                    <- no manual edit on B
### PASS B #2
To <S>/remote.git  * [new branch]  task/T-10 -> task/T-10
HEAD is now at 5991016 chore(t-10): wip dispatcher auto-save
dispatch.ts: pass 1 complete — outcome=dispatched (T-10)                         <- guard 3 passed
B working tree after its pass: T-9 status: Done
stub argv:
17:58:23 pnpm <S>/t415-measure-b/.claude/worktrees/dispatch-a :: install
17:58:23 claude <S>/t415-measure-b/.claude/worktrees/dispatch-a :: -p trabajemos T-10 --setting-sources user,project ...
17:58:23 gh <S>/t415-measure-b :: pr view task/T-10 --json state,mergedAt
```

(The stub `claude` does nothing, so the close later moves `T-10` to `Blocked`; irrelevant to the guard.)
Result: B's pass fetched A's `Done`, guard 3 let `T-10` through on the same pass, and the launch attempt shows in
the stub argv, with no edit on B.

## 9.3 (AC #9): one daemon per repository, two simultaneous passes share nothing

Setup (`m93a.sh`): `T-11` (`@ana`) and `T-12` (`@ben`) queued by their owners; the `npx` stub re-dispatches
the repository's own `tsx`. Install:

```
### baseline launchd (must stay untouched)
-	0	dev.aurora.backlog-dispatch
### install A (ana)
installed dev.aurora.backlog-dispatch.t415-measure-a for @ana, working directory <S>/t415-measure-a
### install B (ben)
installed dev.aurora.backlog-dispatch.t415-measure-b for @ben, working directory <S>/t415-measure-b
### launchctl list | grep t415
-	0	dev.aurora.backlog-dispatch.t415-measure-b
-	0	dev.aurora.backlog-dispatch.t415-measure-a
```

Per-label `launchctl print gui/501/<label>` excerpts and `daemon status`:

```
### plists
dev.aurora.backlog-dispatch.t415-measure-a.plist
dev.aurora.backlog-dispatch.t415-measure-b.plist
### status a
identity: ana
label: dev.aurora.backlog-dispatch.t415-measure-a
loaded: yes
working directory: <S>/t415-measure-a
### launchctl print t415-measure-a (excerpt)
gui/501/dev.aurora.backlog-dispatch.t415-measure-a = {
	path = /Users/carlos/Library/LaunchAgents/dev.aurora.backlog-dispatch.t415-measure-a.plist
	state = not running
	program = /bin/sh
	working directory = <S>/t415-measure-a
	stdout path = <S>/t415-measure-a/.backlog/.dispatch/launchd.log
	stderr path = <S>/t415-measure-a/.backlog/.dispatch/launchd.log
		PATH => /usr/bin:/bin:/usr/sbin:/sbin
		PATH => <S>/stubs:/Users/carlos/.nvm/versions/node/v26.13.0/bin:/usr/bin:/bin:/usr/sbin:/sbin
		XPC_SERVICE_NAME => dev.aurora.backlog-dispatch.t415-measure-a
	domain = gui/501 [100023]
	runs = 1
	last exit code = 0
		state = active
### status b
identity: ben
label: dev.aurora.backlog-dispatch.t415-measure-b
loaded: yes
working directory: <S>/t415-measure-b
### launchctl print t415-measure-b (excerpt)
gui/501/dev.aurora.backlog-dispatch.t415-measure-b = {
	path = /Users/carlos/Library/LaunchAgents/dev.aurora.backlog-dispatch.t415-measure-b.plist
	state = not running
	program = /bin/sh
	working directory = <S>/t415-measure-b
	stdout path = <S>/t415-measure-b/.backlog/.dispatch/launchd.log
	stderr path = <S>/t415-measure-b/.backlog/.dispatch/launchd.log
		PATH => /usr/bin:/bin:/usr/sbin:/sbin
		PATH => <S>/stubs:/Users/carlos/.nvm/versions/node/v26.13.0/bin:/usr/bin:/bin:/usr/sbin:/sbin
		XPC_SERVICE_NAME => dev.aurora.backlog-dispatch.t415-measure-b
	domain = gui/501 [100023]
	runs = 1
	last exit code = 0
		state = active
```

Logs, simultaneous passes (`launchctl kickstart -k` on both labels in the same instant), runtime files:

```
### reconciler.log a (after RunAtLoad pass)
dispatch.ts: Sincronización del tablero: push-failed: Command failed: git push origin main
remote: error: cannot lock ref 'refs/heads/main': is at 5bf84428462acaada6166d203294f04df87ef6a6 but expected fdd86c42bb8dcbc684b16f3af6e16f40b5933d55        
To <S>/remote.git
 ! [remote rejected] main -> main (failed to update ref)
error: failed to push some refs to '<S>/remote.git'
 — stderr: remote: error: cannot lock ref 'refs/heads/main': is at 5bf84428462acaada6166d203294f04df87ef6a6 but expected fdd86c42bb8dcbc684b16f3af6e16f40b5933d55        
To <S>/remote.git
 ! [remote rejected] main -> main (failed to update ref)
error: failed to push some refs to '/private/tmp/claude-501/-Users-carlos-Projects-aurora-catalyst/93a9e19a-7002-4d75-b3b3-f6dc1d6710df/scratchpad
dispatch.ts: pass 1 complete — outcome=skipped-by-guard
### reconciler.log b (after RunAtLoad pass)
To <S>/remote.git
 * [new branch]      task/T-12 -> task/T-12
HEAD is now at 2f843ae chore(t-12): wip dispatcher auto-save
dispatch.ts: pass 1 complete — outcome=dispatched (T-12)
### stub argv
17:59:11 npx <S>/t415-measure-a :: --loglevel=error tsx scripts/backlog/dispatch
17:59:11 npx <S>/t415-measure-b :: --loglevel=error tsx scripts/backlog/dispatch
17:59:13 claude <S>/t415-measure-b/.claude/worktrees/dispatch-a :: -p trabajemos
17:59:13 gh <S>/t415-measure-b :: pr view task/T-12 --json state,mergedAt
### two SIMULTANEOUS passes: kickstart both agents at once
### reconciler.log a (tail)
[worktree-link] ✅ listo. Ahora: pnpm install && pnpm dev
dispatch.ts: provisioning dispatch-a — pnpm install
To <S>/remote.git
 * [new branch]      task/T-11 -> task/T-11
HEAD is now at 72b66ad chore(t-11): wip dispatcher auto-save
dispatch.ts: pass 1 complete — outcome=dispatched (T-11)
### reconciler.log b (tail)
error: failed to push some refs to '<S>/remote.git'
 — stderr: remote: error: cannot lock ref 'refs/heads/main': is at adfe7e2b6172188dec29eb2d29c2cc0baa656760 but expected 5bf84428462acaada6166d203294f04df87ef6a6        
To <S>/remote.git
 ! [remote rejected] main -> main (failed to update ref)
error: failed to push some refs to '/private/tmp/claude-501/-Users-carlos-Projects-aurora-catalyst/93a9e19a-7002-4d75-b3b3-f6dc1d6710df/scratchpad
dispatch.ts: pass 1 complete — outcome=skipped-by-guard
### a: own runtime files
assignee
launchd.log
locks
reconciler.log
slots.json
T-11
slots dir:
dispatch-a
launchd.log:
### b: own runtime files
assignee
launchd.log
locks
reconciler.log
slots.json
T-10
T-12
T-8
slots dir:
dispatch-a
launchd.log:
### cross-contamination check: does either reconciler.log mention the other repo path?
0
0
### stub argv (cwd of each launch)
17:59:11 npx t415-measure-a :: --loglevel=error tsx scripts/backlog/dispatch.ts
17:59:11 npx t415-measure-b :: --loglevel=error tsx scripts/backlog/dispatch.ts
17:59:13 claude t415-measure-b/.claude/worktrees/dispatch-a :: -p trabajemos T-12 --setting-sources user,proje
17:59:13 gh t415-measure-b :: pr view task/T-12 --json state,mergedAt
17:59:25 npx t415-measure-b :: --loglevel=error tsx scripts/backlog/dispatch.ts
17:59:25 npx t415-measure-a :: --loglevel=error tsx scripts/backlog/dispatch.ts
17:59:28 pnpm t415-measure-a/.claude/worktrees/dispatch-a :: install
17:59:28 claude t415-measure-a/.claude/worktrees/dispatch-a :: -p trabajemos T-11 --setting-sources user,proje
17:59:28 gh t415-measure-a :: pr view task/T-11 --json state,mergedAt
### slot paths (slots.json) and per-repository runtime entries
      "path": "<S>/t415-measure-a/.claude/worktrees/dispatch-a",
      "path": "<S>/t415-measure-a/.claude/worktrees/dispatch-b",
      "path": "<S>/t415-measure-a/.claude/worktrees/dispatch-c",
      "path": "<S>/t415-measure-b/.claude/worktrees/dispatch-a",
      "path": "<S>/t415-measure-b/.claude/worktrees/dispatch-b",
      "path": "<S>/t415-measure-b/.claude/worktrees/dispatch-c",
```

Result:

- Two labels loaded, each with its own `WorkingDirectory` (`<S>/t415-measure-a` and `-b`), its own
  `stdout/stderr path` under its own `.backlog/.dispatch/launchd.log`, and the baked `PATH` starting with the stubs.
- Each `reconciler.log` holds only its repository's passes: cross-mention counts are 0 and 0. Each pass dispatched
  its owner's task only (`T-12` from B, `T-11` from A), visible in the stub argv `cwd`
  (`t415-measure-b/.claude/worktrees/dispatch-a`, `t415-measure-a/.claude/worktrees/dispatch-a`).
- Lock, slots and logs are per repository: `.backlog/.dispatch/{locks,slots.json,reconciler.log,launchd.log,T-nn}`
  and the slot `.claude/worktrees/dispatch-a` exist under each clone, with absolute slot paths inside their own
  clone in each `slots.json`; the RunAtLoad passes of both agents started at 17:59:11 and the two kickstarted passes at 17:59:25 (stub
  `npx` rows), each pair within the same second,; the lock lives under each repository's own `.backlog/.dispatch/locks`.
  A pass whose sync failed selects nothing (`skipped-by-guard`, design D4); the other dispatched its own task.
- Side observation: the unforced simultaneous passes hit the `[remote rejected] ... (failed to update ref)` form
  described in the 9.1 finding; the cause lies in the shared remote, not in a shared runtime file.

### Cleanup proof

```
### uninstall a
uninstalled dev.aurora.backlog-dispatch.t415-measure-a
### uninstall b
uninstalled dev.aurora.backlog-dispatch.t415-measure-b
### launchctl list | grep t415 (expect nothing)
[grep exit 1]
### LaunchAgents plists (expect only the legacy one)
dev.aurora.backlog-dispatch.plist
### real agents untouched
-	0	dev.aurora.backlog-dispatch
### stray processes
61422 sed s|/private/tmp/[^ ]*t415-measure/|<S>/|g
### status a
identity: ana
label: dev.aurora.backlog-dispatch.t415-measure-a
loaded: no
working directory: none
### status b
identity: ben
label: dev.aurora.backlog-dispatch.t415-measure-b
loaded: no
working directory: none
```

`launchctl list | grep t415` prints nothing (grep exit 1), only the legacy
`dev.aurora.backlog-dispatch.plist` remains in `~/Library/LaunchAgents`, and the legacy label is still loaded.
(The `pgrep` line shows only its own `sed`; no `t415-measure` process is alive.) `uninstall` kept the identity
files, as designed (`status` still prints `identity: ana|ben`).

## Fix and re-measurement (after the 9.1 finding)

Fix, where the failure starts (`scripts/backlog/dispatch.ts`, `PUSH_REJECTED_PATTERN`): `[remote rejected] ...
(failed to update ref)` and `cannot lock ref` now count as a lost race (retryable). Every other
`[remote rejected]` reason stays a non-retryable error.

TDD, in `scripts/backlog/dispatch.test.ts` (`realBoardSyncGit` over real git, no mock):

- red: the lock-race test (a `pre-push` hook makes the other clone push after git read the remote refs) failed
  with the old pattern; the declining `pre-receive` hook test already passed (it must keep passing).
- green: both pass after the change; `node --import tsx --test scripts/backlog/dispatch.test.ts` 171/171,
  `pnpm test:backlog` 1672/1672, template mirror regenerated with `node scripts/packager/monorepo.mjs`
  (`packages/cli/src/templates/monorepo/scripts/backlog/dispatch.{ts,test.ts}`), `pnpm test:packager` 514/514.

Re-run of the 9.1 pre-push-hook race with the fixed `dispatch.ts` in both clones (`GIT_TRACE` of pass A):

```
git fetch origin --prune
git rebase origin/main
git push origin main        <- B's push (inside the hook)
git push origin main        <- A's push: "[remote rejected] (failed to update ref)", now classified as a lost race
git fetch origin --prune    <- retry
git rebase origin/main
git push origin main        <- accepted
remote: 055a5e7 sync (A) on top of 280a9cd B board change 5 (B)
HEAD A = HEAD B = remote = 055a5e71b3406a24648d7cda44298b1f2c149035
no `push-failed` line in the pass output
```

9.3 daemons re-installed and kickstarted again (both labels at the same instant, 3 rounds, plus the RunAtLoad
pass): 4 passes per repository, `push-failed` count 0 and 0 in the new `reconciler.log` lines. Caveat: those
passes had nothing to push, so they show no regression rather than a new contention case; the contention case
is the hook race above. Uninstall again:

```
uninstalled dev.aurora.backlog-dispatch.t415-measure-a
uninstalled dev.aurora.backlog-dispatch.t415-measure-b
launchctl list | grep t415   -> nothing (grep exit 1)
~/Library/LaunchAgents       -> only dev.aurora.backlog-dispatch.plist (legacy, untouched, still loaded)
```

Not measured: the wording GitHub returns when a push loses this race. The remote here is a local bare
repository, so the GitHub-side form of the race is unverified; the classifier now covers both forms git
printed locally.
