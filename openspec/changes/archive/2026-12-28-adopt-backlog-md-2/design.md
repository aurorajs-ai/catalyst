# Design

## Context

The dispatcher shells out to a globally installed `backlog` CLI. One machine runs one dispatcher per
repository, and all of them share that binary.

## Decisions

### 1. JSON instead of text

The text output is for people and changed with no notice. The JSON carries `schemaVersion`; the reader
accepts only 3. Alternative considered: a second text parser for 2.x. Rejected, because the next change of
layout would fail in the same silent way.

### 2. Check the version before the first project command

The schema check alone is too late: by the time the output is read, a CLI of another major version may
have converted the data. `backlog --version` reads no project and writes nothing (measured with 2.1.0 on
unconverted data). The accepted range is `2.x` from `2.1`. A later 2.x is accepted because the schema check
still covers it; the next major is refused because it may convert data again.

The check runs in the entry point, before queue admission, which is the first read of the board. It also
runs in `daemon install`, so the problem shows up in the terminal of the person and not only in a log.

### 3. Remove the dependency view instead of feeding it from the flow

The holder existed because the 1.x board showed no dependency anywhere. Version 2 does, computed on each
call, so a stored copy only adds a workflow, a label, a commit per board change and a task that is not
work. Alternative considered: fill the holder with the output of `backlog task flow`, which keeps the view
readable on GitHub. Rejected, because the holder would appear in the flow itself as a ready task.

Two behaviours are lost on purpose:

- The old view made a parent wait for its open subtasks. The flow lists it as ready. It was a rule of the
  view only: no guard of the dispatcher read it.
- The order is no longer readable on GitHub without the CLI.

### 4. The holder task is archived, not deleted

Archiving keeps its id taken and its history readable.

## Risks

- **The merge and the CLI update must happen together.** The version check turns the wrong order into one
  message per pass, with no data touched. The README gives the order.
- **A generated project keeps its holder** after `catalyst upgrade`, because tasks are not part of the
  scaffold. The README tells its team to archive it.
- **The template is a copy of this repository's own files.** Measured on 2026-12-28: the first 2.1.0 command
  in a project made from an unconverted template modifies `.backlog/config.yml` and `CLAUDE.md`, and the
  dispatcher then refuses to synchronize. The conversion commit must be part of the same pull request.
- **The data version must not reach an existing project.** Measured with 2.1.0: with
  `backlog_data_version` already in `.backlog/config.yml`, 1.x data stays unconverted and nothing says so.
  The order of the README cannot prevent it, because that README arrives with the same upgrade. So the line
  stays out of every scaffold rendering, and `catalyst new` commits it on `main`.
- **2.x names a document after its title**, without its id. The board commit recognizes a document by the
  id of its front matter; the file names of 1.x still count.
