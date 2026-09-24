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
  YAML in `cliter/` does not prove the module has screens. The URL prefix of the BC comes from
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

## 3. Prepare the environment

1. Ports 4200 and 9080 are fixed: the OAuth `redirectUri` is bound to `http://localhost:4200`, so
   only one development environment can run. If either port is busy (`lsof -ti :4200 -ti :9080`),
   tell the developer which process holds it and wait until they stop it.
2. Create the worktree per the Worktree Gate on branch `task/T-nn`
   (`git worktree add .claude/worktrees/task-T-nn -b task/T-nn origin/main`, then enter it by
   `path`).
3. Run `pnpm dev:wt` in the background from the worktree root. It installs dependencies and links
   `backend/.keys` and `backend/.env` before it starts core, back and front.
4. Wait until `http://localhost:9080/graphql` and `http://localhost:4200` respond; poll, do not
   sleep a fixed time.

## 4. Open the browser

Load the claude-in-chrome tools in one `ToolSearch` call, call `tabs_context_mcp`, and open a new
tab on the first URL of the scope. The developer logs in; never type credentials. If the extension
does not respond, say so once and continue the session without a browser.

Then inject the annotation overlay: pass the content of `.claude/scripts/polish-overlay.js`,
verbatim, to `javascript_tool`. Tell the developer the keys once:

- `Alt+D` (`⌥ Option+D` on a Mac) turns the marker on and off. While it is on, the page does not receive clicks or keys.
- `1` pick an element (hover shows it, click selects it), `2` rectangle, `3` free pen.
- `Backspace` removes the last mark; `Esc` removes all of them.

Each mark carries a number on the page. When the developer refers to a number ("el 1 es más grande
de lo normal"), read `JSON.stringify(window.__polish.read())`: every mark returns the element's tag,
attributes (`hlmBtn`, `size`, `variant`), text, host component, size and computed styles. Take a
screenshot too when the mark is about layout rather than one element. A full reload removes the
overlay; inject it again. Changing route inside the app clears the marks but keeps the overlay.

## 5. Session rules

- The developer either navigates and points at the screen, or asks you to navigate.
- Each fix must stay **Minor**: 1–2 files, no `catalyst generate`, no new logic. Anything larger
  becomes a new task through `catalyst-backlog`, referenced from this one, and the session goes on.
- For each fix: apply it, verify it in the browser, and when the developer accepts it, commit it
  (conventional commit, one fix per commit) and append a line to the task notes with the commit
  hash and what changed.
- Stopping without closing leaves the task as any other interactive task: it is resumed with
  "continúa T-nn".
