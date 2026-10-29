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
   in the range, the rules `added`/`changed`/`derogated`, the evolution PRDs those tasks cite), the
   current chapter file, and the instruction to add, change or remove only what the evidence shows.
   A new module gets a new chapter; a removed module's chapter is deleted.

   Each sub-agent also returns, in its report, the user-visible items for the release log:
   new, changed and removed behavior, one line each.

3. **Append the release log entries**

   For each changed bounded context and language, add one entry for `<vB>` at the top of
   `cliter/<bc>/manual/<lang>/releases.md` with the items its sub-agents returned, in the format of
   the skill. Create the file with its frontmatter (`route: /<bc>`) when it does not exist.

4. **Validate and review**

   ```bash
   pnpm manual:compile
   ```

   Then show the user the entries and the changed chapters.

**Guardrails**
- A bounded context with an empty dossier gets no entry and no chapter change.
- Release log items describe behavior the user sees, never internals or task ids.
