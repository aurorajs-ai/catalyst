---
name: 'PROCESSES: Check'
description: Validate a branch, pull request or working tree against the business-process catalog.
category: Processes
tags: [processes, validation, ad-hoc]
---

Skill: `.claude/skills/catalyst-processes-guard/SKILL.md` — read it before running this command.

Focused check of the process catalog (`blueprint/<bc>/processes.yaml`) against a change. Three modes, same
input shape as `/business-rules:check`:

- **Branch**: the diff of a branch against `main`.
- **Pull request**: the files of a pull request (`gh pr view --json files`).
- **Working tree** (default): uncommitted local changes.

**Input**: optionally `--branch <name>` or `--pr <number>`.

**Steps**

1. **Validate the catalog**

   ```bash
   pnpm processes:validate
   pnpm manual:compile
   ```

   A failure is a finding to fix first (schema, duplicate id, action not declared in `actions.yaml`, unknown rule, missing or stray
   marker).

2. **List the touched BCs and files**

   ```bash
   git diff --name-only main...<branch>     # branch
   gh pr view <number> --json files         # pull request
   git status --porcelain                   # working tree
   ```

   Group the files by BC: `blueprint/<bc>/`, `backend/src/**/<bc>/`, `frontend/**/apps/<bc>/`.

3. **Judge, per touched BC, whether a process changes**

   Read the diff and apply the table «Judging whether a diff changes a process» of the skill: a screen
   added or removed in a user path, a changed order, a step becoming optional or mandatory, a new rule
   limiting a path, a `planned` process shipped. A label, field or message change does not.

4. **Report** one line per touched BC:

   - `sin cambios` — no process of the BC is affected; or
   - `actualizados <ids>` — the processes (`<bc>.<id>`) the diff changes and that the diff, or the
     proposed edit, updates. If a process needs an edit the diff does not contain, propose it
     (catalog entry, status, marker in every manual language) and apply it only when asked.

   This is the outcome to write on the acceptance criterion «Procesos y reglas de negocio de `<bc>`
   revisados».

**Guardrails**

- The validators are read-only. Edits to `processes.yaml` follow the skill's format and lifecycle.
- A BC without `processes.yaml` and without a business end reached through screens reports `sin cambios`.
- Rules are checked with `/business-rules:check`, not here; this command only verifies that cited rule
  ids exist and are not derogated (the validator does it).
- A change to `processes.yaml` is approved by the pull request review (soft path), not by this command.
