---
name: 'MANUAL: Release'
description: Update the user manual and the release log of every bounded context changed between two releases.
category: User Manual
tags: [manual, release, changelog, end-user]
---

Skill: `.claude/skills/catalyst-user-manual/SKILL.md` — read it before running this command.

Update the manual for a new application release in an installed project. aurora-catalyst keeps no
release log (see the skill, "Version lines").

**Input**: `<vA>..<vB>`, two release tags created by `pnpm release` (`vB` may be the tag just
created), and optionally `<lang>`.

**Steps**

1. **Find the changed bounded contexts**

   For each bounded context with a `cliter/<bc>/` folder, run:

   ```bash
   pnpm manual:dossier <bc> <vA>..<vB>
   ```

   Keep the bounded contexts whose `files`, `tasks` or `rules` are not empty. Show the list to the
   user before launching anything.

2. **Update the chapters, one sub-agent per changed module**

   Read `.claude/skills/catalyst-delegation/SKILL.md` first and follow it. Each sub-agent receives
   the skill path, its module's slice of the range dossier (the `A`/`M`/`D` files, the tasks merged
   in the range, the rules `added`/`changed`/`derogated`, the processes `added`/`changed`/`retired` with their `status`, the evolution
   PRDs those tasks cite), the
   current chapter file, and the instruction to add, change or remove only what the evidence shows.
   A new module gets a new chapter; a removed module's chapter is deleted.
   Only `active` processes are narrated and carry a `<!-- process: <id> -->` marker. A process whose
   `status` became `active` in the range is narrated as new for the user, whatever its `change` label
   (`added` may be `planned`, a `planned`-to-`active` move is labelled `changed`); a `planned` one is
   not narrated; a `retired` one loses its section and its marker.

   Each sub-agent also returns, in its report, the user-visible items for the release log:
   new, changed and removed behavior, one line each.

   When a changed chapter has a video, the same sub-agent updates its steps file
   (`cliter/<bc>/manual/<lang>/videos/<slug>.yaml`) and marker to match the new screen.

   When a changed chapter has a tour file (`cliter/<bc>/manual/<lang>/tours/<chapter>.yaml`), the same
   sub-agent updates it to match the new screen: every `target` must still be a `data-tour` value of
   the frontend module, because the runner skips a missing target without an error. A screen that
   gained `data-tour` attributes and has no tour file gets one, as in `/manual:write`.

3. **Append the release log entries**

   For each changed bounded context and language, add one entry for `<vB>` at the top of
   `cliter/<bc>/manual/<lang>/releases.md` with the items its sub-agents returned, in the format of
   the skill. Create the file with its frontmatter (`route: /<bc>`) when it does not exist.

4. **Run every video as a check**

   ```bash
   pnpm manual:record <bc> [<lang>]
   ```

   Run it for every bounded context that has steps files, changed or not: a step that fails names
   the video and the step, and means a screen changed under a video. Send a failure to the
   sub-agent of that module.

   Keep the new MP4 only for a bounded context with changes in the release or with a changed steps
   file. For any other bounded context, discard the new files with
   `git checkout -- cliter/<bc>/manual/media/`, so the pull request carries no MP4 noise.

5. **Validate and review**

   ```bash
   pnpm manual:compile
   ```

   Then show the user the entries and the changed chapters.

6. **Check the process coverage**

   As in `/manual:write`, you run this step yourself, after every sub-agent has finished. Run
   `pnpm manual:compile`: coverage is its result over `cliter/<bc>/processes.yaml`, for the whole
   catalog, so a process the range did not touch is checked too (see the skill, "Process
   coverage"). An `active` process without its marker in a bounded context with a manual fails the
   compile naming the process and the language: fix it before the pull request. Only a bounded
   context with no manual folder produces a warning; the pull request body carries those as the list
   «Procesos sin cubrir».

**Guardrails**
- A bounded context with an empty dossier gets no entry and no chapter change, and keeps its MP4
  files unless one of its steps files changed.
- Release log items describe behavior the user sees, never internals or task ids.
