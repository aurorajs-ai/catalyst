# Tasks

## 1. Read the board of Backlog.md 2

- [x] 1.1 Read tasks and the list through `--json`, refusing any schema other than 3
- [x] 1.2 Check that the data read with 2.1.0 equals the data read with 1.57.4 on the real boards
- [x] 1.3 Refuse an id that is not a task id
- [x] 1.4 Close a task with a merged PR with `--force`, and no other status write
- [x] 1.5 Treat a finished dependency in `.backlog/completed/` as met, not as unknown

## 2. Refuse an unsupported CLI

- [x] 2.1 Check the version at the start of a pass, before queue admission (test first)
- [x] 2.2 Check the version in `backlog:daemon install` (test first)
- [x] 2.3 Run a pass with the real 1.57.4 and see that it stops and touches no file

## 3. Remove the dependency view

- [x] 3.1 Remove `graph.ts`, `graph-cli.ts`, their tests, the script, the label and the holder writers
- [x] 3.2 Remove the graph workflow, its packager entry and the board CLI install of the scaffold check
- [x] 3.3 Stop creating the holder in `catalyst new` (test first)
- [x] 3.4 Archive the holder task of this repository

## 4. Documentation

- [x] 4.1 Update the `catalyst-backlog` skill, the skill registry and the README of the dispatcher
- [x] 4.2 Write the update guide for developers and generated projects

## 5. Close

- [x] 5.1 Regenerate the template mirror and run the backlog, packager, hook and CLI suites
- [x] 5.2 Review with fresh context
- [x] 5.2.1 Keep the data version out of `catalyst upgrade` and write it in `catalyst new` (test first)
- [x] 5.2.2 Commit the documents that 2.x names without their id (test first)
- [x] 5.3 Right before the merge, convert the data of this repository in a commit of its own and regenerate
  the template mirror: the template copies `.backlog/config.yml` and `CLAUDE.md`, and an unconverted copy
  leaves a new project with modified files after its first board command
- [x] 5.4 With the merge: update the global CLI on every machine, following the README
