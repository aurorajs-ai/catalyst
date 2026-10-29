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
     those tasks cite, plus the `_bc` evidence);
   - the module's navigation url (the chapter `route`);
   - the target file `cliter/<bc>/manual/<lang>/<module>.md` for each language.

   Sub-agents run in parallel; each writes only its own files.

4. **Validate**

   ```bash
   pnpm manual:compile
   ```

   A failure names the file; send it back to that module's sub-agent.

5. **Review with the user**

   Show the list of chapters written and the sections of each. The user reads them in `/manual`
   (`pnpm dev`) before the pull request.

**Guardrails**
- Internal names, thresholds and permission keys never reach a chapter (see the skill's table).
- Do not write `releases.md` here: the first release has no log entry; stage 4 starts it.
