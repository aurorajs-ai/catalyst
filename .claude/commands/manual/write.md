---
name: 'MANUAL: Write'
description: Write the first user manual of a bounded context, one chapter per module screen.
category: User Manual
tags: [manual, documentation, end-user]
---

Skill: `.claude/skills/catalyst-user-manual/SKILL.md` — read it before running this command.

Write the first user manual of one bounded context, after its PRD is aligned
(`/manual:reconcile-prd`).

**Input**: `<bc>` (kebab-case) and optionally `<lang>` (default: every language the frontend has,
the folders of `frontend/public/i18n/`).

**Steps**

1. **Build the dossier**

   ```bash
   pnpm manual:dossier <bc> > /tmp/<bc>-dossier.json
   ```

   Use the session's scratchpad directory instead of `/tmp` when it has one.

2. **Pick the modules**

   Take every module key of `files` that has a screen: a frontend folder under
   `frontend/src/app/domains/admin/apps/<bc>/<module>/` and an item in `<bc>.navigation.ts`. The
   pseudo-modules `_bc` and `shared` are evidence, not chapters. List the modules to the user before
   launching anything.

3. **Write one chapter per module, one sub-agent each**

   Read `.claude/skills/catalyst-delegation/SKILL.md` first and follow it (model, skill paths, the
   two contract blocks). Each sub-agent receives:
   - the skill path `.claude/skills/catalyst-user-manual/SKILL.md`;
   - its module's slice of the dossier (`files`, `tasks`, `rules` of that module, plus the `prds`
     those tasks cite, plus the `_bc` evidence), and the dossier's `processes` with their `status`;
   - the module's navigation url (the chapter `route`);
   - the target file `blueprint/<bc>/manual/<lang>/<module>.md` for each language.

   A chapter documents what is specific to its screen: purpose, fields and their values, rules and its
   own processes. It links the general chapters (`/manual/general.02-listados`,
   `/manual/general.03-formularios`) for search, filter, columns, export, create, edit and delete,
   and never repeats them. A process that crosses several screens is explained in the chapter of the
   screen of its first mandatory step (the screen of a step is the `route` the dossier gives it; your module
   hosts that step when the route equals your module url), under an H2 that carries the marker `<!-- process: <id> -->` for
   each `active` process of the dossier's `processes` that it narrates (see the skill, "Processes across
   several screens"). A `planned` or `retired` process is not narrated as a process and carries no marker.

   Where a task of several steps gains from a process example, the sub-agent also places the marker
   `<!-- video: <slug> -->` in the chapter and writes its steps file
   `blueprint/<bc>/manual/<lang>/videos/<slug>.yaml` (format in the skill, "Recorded examples").

   Where the screen's template carries `data-tour` attributes, the sub-agent also writes the tour file
   `blueprint/<bc>/manual/<lang>/tours/<chapter>.yaml` beside the chapter (format in the skill, "Guided
   tours"); every `target` is the full value of a `data-tour` attribute it found in the frontend
   module (the generated screens carry `header`, `main-action`, `filter`, `table` and `save`; the
   `help` role belongs to the site header, never a per-screen target). A screen with no `data-tour` attribute gets no tour file, and neither does a screen whose
   tour would only repeat the general list and form tours (every element generic).

   Sub-agents run in parallel; each writes only its own files.

   Then write the two bounded-context files (one more sub-agent, with the skill path and the BC's
   business rules): the concepts chapter `blueprint/<bc>/manual/<lang>/concepts.md` (skill, "Concepts
   chapter") and, when a screen deserves a button that opens it or its creation form,
   `blueprint/<bc>/actions.yaml` (skill, "Guided actions"; its `tourId` values are the tour ids
   just written; the CLI may have seeded creation actions with provisional labels: polish them).
   No action worth offering means no `actions.yaml`.

4. **Record the videos**

   Skip when no chapter has a marker.

   ```bash
   pnpm manual:record <bc> [<lang>]
   ```

   A failed step names the video and the step; send it back to the sub-agent of that module. Run it
   before the compile: the compile fails on a marker without its MP4.

5. **Validate**

   ```bash
   pnpm manual:compile
   ```

   A failure names the file (chapter, steps file, tour file or actions file); send it back to that module's sub-agent.

6. **Check the process coverage**

   You run this step yourself, after every sub-agent has finished: only you see all the chapters.
   Run `pnpm manual:compile`: coverage is its result over `blueprint/<bc>/processes.yaml`. In a bounded
   context with a manual, an `active` process without its marker fails the compile naming the process
   and the language: fix it before the pull request. Only a bounded context with no manual folder
   produces a warning; those processes go to the pull request's «Procesos sin cubrir» (see the skill,
   "Process coverage").

7. **Review with the user**

   Show the list of chapters written, the sections of each and the compile warnings (bounded contexts with no manual). The user reads them
   in `/manual` (`pnpm dev`), and watches the MP4 files in `blueprint/<bc>/manual/media/`, before the
   pull request. The pull request body carries the list «Procesos sin cubrir».

**Guardrails**
- Internal names, thresholds and permission keys never reach a chapter (see the skill's table).
- Demonstration data only in the steps files (see the skill).
