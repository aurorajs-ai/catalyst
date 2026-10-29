---
name: 'MANUAL: Reconcile PRD'
description: Align a PRD with what was actually built, before the first user manual is written.
category: User Manual
tags: [manual, prd, reconciliation]
---

Skill: `.claude/skills/catalyst-user-manual/SKILL.md` — read it before running this command.

Align one PRD with the delivered application, so the manual starts from an accurate intent.

**Input**: the path of the PRD under `.backlog/docs/`.

**Steps**

1. **Find the tasks and bounded contexts of the PRD**

   Search the task files (`.backlog/tasks/`, `.backlog/archive/tasks/`) whose `documentation` field
   cites the PRD path. Their `bc:` labels give the bounded contexts.

2. **Build one dossier per bounded context**

   ```bash
   pnpm manual:dossier <bc>
   ```

3. **Compare, one sub-agent per module**

   Read `.claude/skills/catalyst-delegation/SKILL.md` first and follow it. Each sub-agent receives
   the PRD, its module's slice of the dossier (plus the `_bc` evidence) and the skill path. The
   pseudo-modules `_bc` and `shared` get no sub-agent of their own. Each sub-agent returns three lists with evidence
   (file:line, task id or rule id):
   - built as the PRD says;
   - built differently (what the PRD says, what the application does);
   - not built.

4. **Propose the edits and wait**

   Merge the lists and show the user the proposed PRD edits. Apply them only after the user
   confirms. The PRD is a Backlog document: in a session isolated in a git worktree, follow
   `.claude/skills/catalyst-backlog/SKILL.md` for where board files are edited.

**Guardrails**
- This command changes no manual file.
- "Not built" is a fact to record, not a task to create; the user decides what follows.
