---
description: "Open a browser-guided polish session on a scope. Usage: /polish app | <bc> | <bc>/<module>"
---

Open an interactive session of small visual fixes on the scope in `$ARGUMENTS`. This command only
sets up the task and the environment. From then on the task is worked like any other: resumed with
"continúa T-nn" (Task Gate), closed with `superpowers:finishing-a-development-branch`, and moved to
`Done` by the reconciler's merge sweep.

## 1. Resolve the scope

- Empty `$ARGUMENTS`: list the bounded contexts under `frontend/src/app/domains/admin/apps/` and
  their module folders, then stop and wait for the choice.
- `app`: the whole application; the first URL is `/`.
- `<bc>` or `<bc>/<module>`: the folder must exist under `frontend/src/app/domains/admin/apps/`. A
  YAML in `blueprint/` does not prove the module has screens. The URL prefix of the BC comes from
  `frontend/src/app/domains/admin/routes.ts`; the module paths come from `<bc>.routes.ts`.

## 2. Create the task

Follow `.claude/skills/catalyst-backlog/SKILL.md`, with these values fixed by this command:

- Labels: `tier:minor`, `lane:frontier`, `path:direct`, `mode:supervised`, `bc:<bc>` (`bc:` is
  omitted for the `app` scope).
- **No milestone.** Invoking `/polish` is the developer's explicit "no milestone" answer, so the
  milestone question is not asked.
- Title: `Pulido visual de <scope>`.
- One acceptance criterion: `Cada retoque aceptado está anotado en las notas con su commit`.
- `Files to touch:` the scope's frontend folder (and its backend folder if a fix lands there).

Set the task `In Progress`.

**Every board write goes through the backlog MCP tools**, never through a `backlog` CLI command
run with the worktree as `cwd`: that writes the worktree's isolated copy of `.backlog/` and the
board never sees it (measured with T-117).

## 3. Create the worktree

Create it per the Worktree Gate on branch `task/T-nn`
(`git worktree add .claude/worktrees/task-T-nn -b task/T-nn origin/main`), then enter it by `path`.

## 4. Open the app with the overlay

Follow `.claude/commands/annotate.md` from the new worktree, on the first URL of the scope. It starts
the dev servers of this worktree, opens Chrome and injects the annotation overlay. If the extension
does not respond, continue the session without a browser.

## 5. Session rules

- The developer either navigates and points at the screen, or asks you to navigate.
- Each fix must stay **Minor**: 1–2 files, no `catalyst generate`, no new logic. Anything larger
  becomes a new task through `catalyst-backlog`, referenced from this one, and the session goes on.
- For each fix, in this order:
  1. If it corrects a behavior, write the test that reproduces the failure and see it fail
     (`CLAUDE.md`, "TDD forwarding"); a purely visual adjustment carries no test. Then apply the fix.
  2. Re-inject the overlay with the one line from `annotate.md`, right after the edit. The developer
     is waiting for it to mark the next thing, so it goes before any check, screenshot or question.
  3. Verify it in the browser and ask the developer whether they accept it.
  4. When they accept it, commit it (conventional commit, one fix per commit) and append a line to
     the task notes with the commit hash and what changed.
- Stopping without closing leaves the task as any other interactive task: it is resumed with
  "continúa T-nn".
- Closing the session: before `superpowers:finishing-a-development-branch`, run
  `localStorage.removeItem('annotate-src')` through `javascript_tool` in the app tab. The overlay
  source must not stay in the browser once the session ends.
