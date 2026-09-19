# backlog-dependency-graph Specification

## Purpose

Shows, in one place a person and an AI can both read, which open backlog tasks can start now and
which ones wait for another task, derived from the dependencies each task already declares.

## Requirements

### Requirement: Flat-list view of open-task dependencies

The system SHALL render the open tasks of the board — those in `To Do`, `Queued`, `In Progress` or
`Blocked` — as a flat list in two sections: the tasks with no open dependency, and the tasks that
wait, each on one self-contained line that names its status and every open task it waits for. The
view is derived from what the board records and from nothing else — each task's declared
`dependencies`, and the link between a parent task and its subtasks; it guesses no link from the
files two tasks touch. It is written in Spanish, as every text on the board is.

A parent waits for its open subtasks exactly as it waits for an open dependency: its state is
derived from theirs and it is never started before they close, so listing it as ready would
contradict the board. A subtask does not wait for its parent.

A dependency that is already `Done` is not a reason to wait and is not listed. A task appears
exactly once, whatever the number of tasks it waits for or of tasks that wait for it. The waiting
section is ordered so that a task is listed after every listed task it waits for. The task that
holds the view (see "Graph-holder task mirrors the view") is never listed.

#### Scenario: A task with no open dependency is listed as ready

- **WHEN** an open task declares no dependency, or every dependency it declares is `Done`
- **THEN** the view lists it in the ready section with its status, and names nothing it waits for

#### Scenario: A waiting task names every open task it waits for

- **WHEN** an open task declares two dependencies that are both still open
- **THEN** the view lists it once, in the waiting section, on a line that names both

#### Scenario: A parent waits for its open subtasks

- **WHEN** a parent task has two subtasks, one open and one `Done`, and declares no dependency
- **THEN** the view lists the parent as waiting for the open subtask only, after it, and the
  subtask's own line names nothing about the parent

#### Scenario: A task with two parents is not repeated

- **WHEN** two open tasks each wait for the same third task, and a fourth task waits for both
- **THEN** each of the four appears exactly once in the view

#### Scenario: A waiting task comes after what it waits for

- **WHEN** task B waits for task A, and both are in the waiting section
- **THEN** A is listed before B

#### Scenario: A dependency the board cannot resolve is shown as unknown

- **WHEN** an open task declares a dependency id that no task on the board carries
- **THEN** the view lists the task as waiting and marks that id as unknown, since the dispatcher
  will block the task on it rather than wait

### Requirement: On-demand query of the view

The system SHALL offer one command that prints the view computed from the board as it is at the
moment of the call, with no stored state in between, so its output is never stale. The same command
SHALL accept an option that also refreshes the graph-holder task at once.

This command, not the graph-holder task, is the interface an automated consumer reads: the holder
is a copy that can lag behind the board by one maintenance pass. For that consumer the command's
exit status is part of the answer: it is zero only when the view can be trusted and, with the write
option, when the holder is up to date afterwards. A board that could not be read in full, a holder
that could not be read or written, more than one holder under the write option, and an argument the
command does not know all end with a non-zero status and a line saying why, and the view is written
to no task.

A view computed over part of the board is still printed, because a partial answer with a warning is
more useful than none, but the warning comes first and says that a task shown as ready may in fact
be waiting for one that could not be read.

#### Scenario: A partial board read is announced and fails the run

- **WHEN** the command runs and one task of the board cannot be read
- **THEN** it warns that the view may show a waiting task as ready, prints what it has, writes
  nothing, and ends with a non-zero status

#### Scenario: An unknown argument is refused

- **WHEN** the command runs with an argument other than the write option, such as a mistyped one
- **THEN** it says how it is used, writes nothing, and ends with a non-zero status, instead of
  reporting success for a refresh it did not do

#### Scenario: A refused refresh is not reported as a success

- **WHEN** the command runs with the write option and two tasks carry `board:graph`
- **THEN** it names them, writes the view to neither, and ends with a non-zero status

#### Scenario: The write option says what it did

- **WHEN** the command runs with the write option and ends with a zero status
- **THEN** after the view it says which of three things happened — the holder was refreshed, the
  holder was already up to date, or no task carries `board:graph` — so a mistyped label does not
  read as a refresh

#### Scenario: The command reflects an edit made a moment before

- **WHEN** a person adds a dependency to a task and then runs the command
- **THEN** the output already shows that task as waiting for the new dependency

#### Scenario: The write option refreshes the holder immediately

- **WHEN** the command runs with the write option and the rendered view differs from the holder's
  description
- **THEN** the holder's description is replaced with the current view, without waiting for the next
  maintenance pass

### Requirement: Graph-holder task mirrors the view

The system SHALL mirror the view into the description of the one board task that carries the label
`board:graph`, so the terminal board — which shows tasks and nothing else, and shows no dependency
on a card or in its detail — has a place where the order is visible. The holder is found by that
label and never by a task id, because the same tooling ships to scaffolded applications whose
boards number their tasks differently.

The holder's description SHALL open with a header stating that the view shows declared links only
— a task listed as ready has no DECLARED open dependency, which is not the same as having no
conflict — and that the view informs about order and does not authorize queueing any task. The
holder is a display surface: nobody edits its description by hand, and it is never queued, worked
or closed.

#### Scenario: No holder means nothing is written

- **WHEN** no task on the board carries `board:graph`
- **THEN** no task is modified, and the command still prints the view

#### Scenario: More than one holder is made visible on the board

- **WHEN** two or more tasks carry `board:graph`
- **THEN** none of them receives the view; each receives instead a notice that names every task
  carrying the label and says to keep it on one, and the ambiguity is reported

#### Scenario: The ambiguity notice is written once

- **WHEN** two tasks carry `board:graph` and both already show the notice
- **THEN** neither is edited again, so an ambiguity left in place produces no board change per pass

#### Scenario: The header states the limit of the view

- **WHEN** the holder's description is written
- **THEN** it starts with the statement that only declared links are shown and that the view does
  not authorize queueing

#### Scenario: A holder that reaches the queue is refused

- **WHEN** the holder task is moved to `Queued`
- **THEN** the dispatcher moves it to `Blocked` instead of launching a worker, since it carries
  `mode:supervised` and declares no test command
