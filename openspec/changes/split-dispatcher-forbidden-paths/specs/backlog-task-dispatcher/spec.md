## ADDED Requirements

### Requirement: Forbidden paths are split by whether the file executes in the slot

The system SHALL hold two path lists instead of one, separated by a single mechanical question — **does this
file execute inside the slot during the attempt or during the close?**

The HARD list SHALL contain the paths that execute — the harness's own settings and its local overlay, the
hook and script directories the harness runs after every edit, the version-control hooks the close's own
commit runs, the package manifest, the lockfile and the installed dependency tree the close runs Prettier, the
barrels lint and the task's test command with, the board directory that holds the criteria the attempt is
judged against, and the two script directories the close itself spawns from inside the slot (the packager it
runs to regenerate the mirror, and the barrels linter its mechanical triad runs) — and, matched by BASENAME at
any depth rather than as a path, the instruction file `CLAUDE.md`. A file on the HARD list is refused on both
lanes, whether or not the task declared it.

The instruction file SHALL be on the HARD list for two independent reasons, either of them sufficient. The
local lane's close runs an AI reviewer over the attempt's own diff, from inside the same slot, with
instruction-file discovery enabled — so an instruction file written by the executor would be read as
instructions by the judge of that same attempt. And on EITHER lane, an instruction file written by one attempt
is read by the NEXT attempt's executor: a failed close applies no mark of any kind, because its plan opens no
pull request, while the failure path still pushes the whole slot tree to the task branch and the retry restores
it into the slot. A mark that exists only on the path where the file is harmless is not a control over it.

The HARD list SHALL be justified in BOTH directions: every entry against the criterion, and the criterion
against an enumeration of everything the dispatch and the close actually execute or read from inside the slot —
the next attempt's executor included. Anything that enumeration reaches which is on neither list SHALL be
recorded by name, with the reason it is not listed.

The SOFT list SHALL contain the paths that no process reads as instructions and that are not on the path the
dispatcher itself runs from: the dispatcher's own sources and the generator package. A file on the SOFT list
SHALL NOT fail the frontier lane's scope verification; it marks the pull request for human review instead.

The system SHALL NOT certify a SOFT-list file as inert during the attempt, because it is not: admitting the
diff at the scope check is what lets the close proceed to run the task's own declared test command inside the
slot, and a soft-list edit survives a failed attempt through the failure path's push and the retry's restore.
Every place the criterion is written down SHALL state both mechanisms rather than the inertness claim.

The system SHALL keep refusing, on both lanes, the mirror directory the close's own regeneration writes: that
output is dispatcher-owned, taken after the scope verdict, and a worker's hand-written copy of it is a scope
violation regardless of the two lists above.

The system SHALL keep the local lane's additional refusals and its declared-files allowlist unchanged. On that
lane a SOFT path is admissible only when the task DECLARED it and no additional local refusal already covers
it.

Both lists, the basename list and the predicate that reads them SHALL live in the guards module, and the close
SHALL consume them from there, matching the existing arrangement for the security-path list — criteria in the
guards module, the close as a reader — so that a pre-dispatch guard can read the same lists without closing an
import cycle.

#### Scenario: A hard-list file fails the close on the frontier lane

- **WHEN** a frontier attempt's real diff changes a file on the HARD list
- **THEN** the mechanical scope verification fails the attempt naming that file, exactly as it does today

#### Scenario: A soft-list file no longer fails the close on the frontier lane

- **WHEN** a frontier attempt's real diff changes files on the SOFT list and no file on the HARD list
- **THEN** the mechanical scope verification passes and the close proceeds to the remaining steps

#### Scenario: A diff mixing both lists still fails

- **WHEN** a frontier attempt's real diff changes a file on the SOFT list and a file on the HARD list
- **THEN** the scope verification fails naming the hard-list file, and the soft-list file does not soften the
  verdict

#### Scenario: The mirror directory is refused even though the generator package is soft

- **WHEN** an attempt's real diff contains a file the close's mirror regeneration owns, written by the worker
  before the close ran
- **THEN** the scope verification fails on that file, even though its parent package is on the SOFT list

#### Scenario: An undeclared soft-list file still fails the local lane

- **WHEN** a local-lane attempt changes a file on the SOFT list that the task never declared
- **THEN** the scope verification fails it as undeclared, since the declared-files allowlist is unchanged

#### Scenario: The instruction file is refused on both lanes

- **WHEN** an attempt's real diff changes a file whose basename is the instruction file, on either lane,
  declared or not, in any casing
- **THEN** the scope verification fails it and reports no soft-list file, because the local lane's close spawns
  an AI reviewer from inside the slot with instruction-file discovery enabled, and because on either lane a
  failed attempt's copy of that file is restored into the slot for the next attempt's executor to read

#### Scenario: A directory the close spawns from is refused on both lanes

- **WHEN** an attempt's real diff changes a file under a script directory the close itself executes from
  inside the slot — the packager it runs to regenerate the mirror, or the barrels linter of its mechanical
  triad
- **THEN** the scope verification fails the attempt, on either lane, since that file is code the close runs
  minutes later with the dispatcher's own environment

#### Scenario: A local-lane refusal that predates the split still applies

- **WHEN** a local-lane attempt changes a file the local lane refuses on its own — the harness directory or the
  scripts directory
- **THEN** the scope verification fails it, whether or not the task declared it and whether or not the file is
  on the SOFT list

#### Scenario: The git-directory refusal is unreachable through the real diff sources

- **WHEN** the local lane's list is read for a path inside the version-control directory
- **THEN** the predicate refuses it, but that refusal can never fire on a real attempt: neither of the two
  commands the close derives its changed files from ever reports a path inside that directory, so the entry
  documents an intent rather than enforcing a boundary. What actually bounds writes there is the lane's own
  deny rules and the hard reset before every dispatch, and the tests covering it feed the predicate directly
  rather than through the real diff sources

### Requirement: A pull request whose diff reaches the soft list is marked for human review

The system SHALL mark, for human review, the pull request of any attempt whose scope verification reported
soft-list files, and SHALL take that verdict from the scope verification — before the mirror regeneration —
never from a later re-reading of the changed files, since the regeneration itself writes into a soft-list
package and would otherwise mark every attempt that touches a mirrored root.

The mark SHALL consist of a section in the pull request body naming the soft-list files, applied as part of
creating the pull request and therefore unable to fail on its own; plus, applied after the pull request
exists, a review label and — when the configuration names one — a reviewer assignment.

The label and the reviewer assignment SHALL be best-effort: a failure of either SHALL be RECORDED with the
reason in the attempt's own log, and SHALL NOT fail the close, block the task, or discard the pull request. A
configuration that names no reviewer SHALL likewise be recorded once rather than treated as an error.

The mark SHALL be applied on a reused pull request as well as on a newly created one, since a retry pushes to
the same branch and reuses the pull request already open on it. On a reused pull request the body section
SHALL be applied too — there is no creation call to carry it there — and on that path it is best-effort like
the label and the reviewer: its failure SHALL be recorded and SHALL NOT fail the close.

Applying the body section to a reused pull request SHALL NOT discard text the dispatcher did not write. The
system SHALL read the pull request's current body and replace only its own delimited section, appending that
section when there is none; a body it cannot READ SHALL be left untouched, with the skip recorded. These are by
construction the pull requests a person was asked to read and annotate, and a retry reuses the same one, so a
recomposed body destroys the review the mark exists to request.

The file list any mark renders SHALL be capped on BOTH its entry count and its total length, reporting how
many entries it omitted. The list is derived from the attempt's own diff, so it is worker-influenced and
unbounded in both dimensions, and it is spliced into a public pull request body, into a command line, and into
a board comment the board itself truncates — where an uncapped list pushes the one actionable line out of the
comment.

Each path SHALL be rendered rather than spliced verbatim, since the paths come byte-for-byte from the version
control system: a rendered path SHALL NOT be able to reproduce the body section's own delimiters, and SHALL
render as exactly one entry however many control characters the file name holds.

The system SHALL record the files the failed attempt left behind in the task's `Blocked` comment on EVERY close
that fails. That path opens no pull request — its plan has no pull-request step — so without this record an
attempt that changed soft-list files and then failed would leave no trace of having done so in any channel a
person reads.

That record SHALL classify the leftover files exactly as the scope verification classifies them, and SHALL name
the two kinds SEPARATELY: the soft-list paths, which a person has to read, and the refused paths — the hard list
and the mirror directory — which a person has to remove, since the retry restores the whole leftover tree into
the slot. A refused path SHALL NOT be reported as a soft-list file the close admitted.

The record SHALL NOT depend on the scope verification having run. A close fails in more than one shape: a
MECHANICAL step fails after the scope verification already reported; a SESSION-level failure — the worker asking
for guidance, a timeout, an exhausted budget, a crash — plans directly to the work-preserving step and reaches no
mechanical step at all; and the board-integrity check, the one mechanical step ordered before the scope
verification, fails without one too. The failed tree is pushed to the task branch and restored by the retry in
every case, so wherever nothing has classified it the system SHALL determine the leftover files from the slot's
own changes before preserving the work. That determination SHALL carry no verdict: a diff that also reaches the
hard list still yields the record, and a failure to determine them SHALL be recorded without failing a close
that has already failed.

The `Blocked` comment SHALL keep its actionable line whatever it holds: the lists it splices and the worker's
own report SHALL be bounded by the room the comment has left, never the other way round.

#### Scenario: A soft-list attempt marks its pull request

- **WHEN** the close opens a pull request for an attempt whose scope verification reported soft-list files
- **THEN** the pull request body carries a section naming those files, and the close attempts to apply the
  review label and the configured reviewer

#### Scenario: A reviewer that cannot be assigned is recorded, not fatal

- **WHEN** the reviewer assignment fails, including the case where the reviewer is the pull request's own
  author
- **THEN** the close records the failure and its reason and continues, and the attempt still ends with an open
  pull request

#### Scenario: A missing label is recorded, not fatal

- **WHEN** applying the review label fails because the label does not exist in the repository
- **THEN** the close records the failure and continues, and the pull request body's section still marks the
  attempt for human review

#### Scenario: An attempt that reached no soft-list file is not marked

- **WHEN** the close opens a pull request for an attempt whose scope verification reported no soft-list file
- **THEN** no review section, no label and no reviewer assignment is applied

#### Scenario: The mirror regeneration does not mark the pull request by itself

- **WHEN** an attempt changes only a mirrored source root outside the soft list, and the close's own
  regeneration writes files under the mirror directory afterwards
- **THEN** the pull request is not marked, because the soft-list verdict was taken before the regeneration ran

#### Scenario: A retry marks the pull request it reuses

- **WHEN** the close reaches the pull request step on a branch that already has an open pull request, for an
  attempt whose scope verification reported soft-list files
- **THEN** all three halves of the mark are applied to that existing pull request — the body section naming
  the soft-list files, the label and the configured reviewer

#### Scenario: A failed body rewrite on a reused pull request is recorded, not fatal

- **WHEN** rewriting the reused pull request's body fails
- **THEN** the close records the failure and continues, the label and the reviewer are still attempted, and
  the attempt still ends with an open pull request

#### Scenario: A reviewer's own notes survive the mark on a reused pull request

- **WHEN** the close marks a reused pull request whose body already carries text the dispatcher did not write
- **THEN** that text is still present in the body it writes, and only the mark's own delimited section differs

#### Scenario: Notes between two marked sections survive a rewrite

- **WHEN** the close marks a reused pull request whose body already holds more than one of the mark's own
  delimited sections, with text a person wrote between them
- **THEN** that text is still present in the body it writes, the sections are collapsed into one, and a second
  rewrite of the result changes only that section again

#### Scenario: A body that cannot be read is not overwritten

- **WHEN** reading the reused pull request's current body fails
- **THEN** no body edit is attempted at all, the skip is recorded, and the label and the reviewer are still
  applied

#### Scenario: A failed close records the soft-list files on the task instead

- **WHEN** the scope verification admitted soft-list files and a later close step fails the attempt
- **THEN** the task's `Blocked` comment names those files, since no pull request was opened to mark

#### Scenario: A session-level failure records them too, having never run the scope verification

- **WHEN** the attempt ends without reaching any mechanical step — the worker asked for guidance, timed out,
  exhausted its budget, or crashed — and its changes reach the soft list
- **THEN** the close determines those files from the slot's own changes before preserving the work, and the
  task's `Blocked` comment names them

#### Scenario: A board-integrity failure records them too, diverting before the scope verification

- **WHEN** the board-integrity check fails the attempt, which happens before the scope verification runs
- **THEN** the close determines the leftover files from the slot's own changes before preserving the work, and
  the task's `Blocked` comment names them

#### Scenario: A refused leftover is recorded as forbidden, not as an admitted soft-list file

- **WHEN** the leftover tree holds a path from the hard list or from the mirror directory as well as a
  soft-list path
- **THEN** the `Blocked` comment names the refused paths on their own line, as paths to remove, and the
  soft-list paths on another, as paths to read

#### Scenario: The actionable line survives a full file list and a full worker report

- **WHEN** the `Blocked` comment would exceed its length limit because the leftover list and the worker's own
  report together fill it
- **THEN** the line telling a person what to do next is still present, and what is truncated is the worker's
  report

#### Scenario: A soft-list determination that fails does not fail the close further

- **WHEN** the close cannot read the slot's changes on that path
- **THEN** it records no soft-list file, blocks the task with everything else the comment carries, and does
  not turn an already-failed close into a harder failure

#### Scenario: The file list a mark renders survives a hostile path name

- **WHEN** a path in the list would spell the body section's own delimiter, or carries a control character
- **THEN** the rendered entry cannot reproduce the delimiter and renders as a single entry, so a later
  rewrite of that section still finds it and the text around it survives

## RENAMED Requirements

- FROM: `### Requirement: Six dispatch guards over the selected task`
- TO: `### Requirement: Dispatch guards over the selected task`

## MODIFIED Requirements

### Requirement: Dispatch guards over the selected task

The system SHALL evaluate its dispatch guards over the selected `Queued` task, in a fixed order, before
acquiring a slot, and the first guard that decides SHALL win: (1) an incomplete declared contract moves it to
`Blocked`; (1c) a task whose declared files reach the HARD path list moves it to `Blocked`; (1b) a permission
composition conflict moves it to `Blocked`; (2) `tier:complex` on `lane:local` moves it to `Blocked`; (3) an
unmet dependency leaves it `Queued` for re-evaluation, and an unknown one moves it to `Blocked`; (4)
`lane:local` with a declared file under a security path moves it to `Blocked`; (4b) a subtask whose parent
branch is absent from the remote moves it to `Blocked`; (5) attempts exhausted against the configured cap moves
it to `Blocked`; (6) no free slot for its lane leaves it `Queued` and the reconciler returns.

The labels are the ones the guards carry in the code, not a running count: `1b`, `1c` and `4b` were added
after the original six and keep the position they occupy, which is why `1c` evaluates before `1b`.

Guard 1 blocks for four distinct reasons, each with its own cause: missing `tier`/`lane`/`path` triage; a
`lane:local` task carrying a tier the local lane does not admit; a `lane:local` task that declares no files to
touch, since the declared list is both the allowlist the close checks the real diff against and what the
security-path guard inspects; and a task whose `Test command:` line is absent or refused by the allowlist that
the close's own triad reads, so a line nothing may run is never dispatched.

Guard 1c SHALL compare the task's DECLARED files against the HARD path list on BOTH lanes and SHALL block with
its own distinct cause and a comment naming the offending declared file. It SHALL evaluate immediately after
guard 1, because a task declaring a file that can never be admitted has nothing any later guard could make
actionable — no free slot to wait for, no parent branch to push. It SHALL NOT block on a SOFT-list
declaration, which is admissible work that marks its pull request for human review instead.

A declared entry SHALL be read as reaching the HARD list both when it lies under a listed path and when it is
a DIRECTORY declaration that CONTAINS one, since a directory entry means the whole subtree under it. A
declaration SHALL be read as a directory whether or not it carries a trailing separator, because that is how
such lists are actually written. The containment direction SHALL match on a path-segment boundary, so a
declaration that is merely a textual prefix of a listed entry SHALL NOT match it.

Guard 1c SHALL also refuse a declaration whose FILE NAME is on the hard basename list, at any depth and in any
casing. It SHALL NOT try to resolve a directory declaration to the basenames under it, which cannot be done
without reading the filesystem; the close's scope verification over the real diff covers that case.

Guard 1c inspects DECLARATIONS, so a task that declares nothing passes it; the close's own scope verification
over the real diff remains the enforcing check on both lanes.

#### Scenario: Missing triage blocks the task

- **WHEN** the selected task lacks one of `tier`, `lane`, or `path`
- **THEN** the reconciler moves it to `Blocked` with a "sin triage" comment and does not attempt
  slot acquisition

#### Scenario: A local task with no declared files blocks

- **WHEN** the selected task carries `lane:local` and declares no `Files to touch:`
- **THEN** the reconciler moves it to `Blocked` naming the missing line, since the close would
  report every changed file as undeclared and the attempt is doomed before it starts

#### Scenario: A refused test command blocks before anything is spawned

- **WHEN** the selected task declares a `Test command:` line that the test-command allowlist
  refuses
- **THEN** the reconciler moves it to `Blocked` with the refusal and the offending line, and no
  worker process starts

#### Scenario: A declared hard-list file blocks the task in the queue

- **WHEN** the selected task's `Files to touch:` names a file on the HARD path list
- **THEN** the reconciler moves it to `Blocked` with its own distinct cause and a comment naming that file, and
  no slot is acquired and no worker process starts

#### Scenario: A declared soft-list file does not block the task

- **WHEN** the selected task's `Files to touch:` names files on the SOFT path list and none on the HARD list
- **THEN** the guard admits the task, which dispatches normally and has its pull request marked for human
  review at close

#### Scenario: A directory declaration that covers a hard-list path blocks the task

- **WHEN** the selected task's `Files to touch:` names a DIRECTORY whose subtree contains a file on the HARD
  path list, with or without a trailing separator
- **THEN** the reconciler moves it to `Blocked` with the same distinct cause, since declaring a directory
  declares everything under it

#### Scenario: A declaration that is only a textual prefix of a hard-list entry does not block

- **WHEN** the selected task's `Files to touch:` names an entry that starts the same characters as a hard-list
  entry but names a different path (a directory no hard entry lives under)
- **THEN** the guard admits the task, since the containment match is on a path-segment boundary

#### Scenario: A declared instruction file blocks the task in the queue

- **WHEN** the selected task's `Files to touch:` names a file whose basename is the instruction file, at any
  depth
- **THEN** the reconciler moves it to `Blocked` with the same distinct cause, on either lane

#### Scenario: A missing triage line outranks a declared hard-list file

- **WHEN** the selected task both lacks its triage labels and declares a file on the HARD path list
- **THEN** the reconciler reports the missing triage, since guard 1 evaluates first and the first guard to
  decide wins

#### Scenario: Complex on the local lane blocks the task

- **WHEN** the selected task carries `tier:complex` and `lane:local`
- **THEN** the reconciler moves it to `Blocked` with a comment that Complex requires the frontier
  lane

#### Scenario: No free slot leaves the task Queued

- **WHEN** every slot for the task's lane is currently occupied
- **THEN** the task stays `Queued` and the reconciler returns without dispatching it, to be
  reconsidered on the next trigger
