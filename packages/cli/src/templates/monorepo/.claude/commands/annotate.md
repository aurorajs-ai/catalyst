---
description: "Open the app in Chrome with the annotation overlay, so the developer can mark what they mean. Usage: /annotate [route | URL]"
---

Open the running application in the developer's Chrome with an annotation overlay, so they can
point at what they mean instead of describing it. Use it at any moment, inside any work in progress
(an SDD change, a Backlog task, a polish session). This command creates no task, changes no file and
makes no commit: whatever the marks lead to follows the rules of the work in progress.

`$ARGUMENTS` is optional: a route (`/iam/role`) or a full URL to open. Empty opens `/`, and the
developer navigates from there.

## 1. Make sure the app of THIS checkout is running

Ports 4200 and 9080 are fixed: the OAuth `redirectUri` is bound to `http://localhost:4200`, so only
one development environment can run at a time.

1. Find the process on each port and the checkout it serves from:
   `lsof -a -d cwd -p "$(lsof -ti :4200 -sTCP:LISTEN)" -Fn` (and the same for `9080`). The `cwd` is
   `<checkout>/frontend` and `<checkout>/backend`.
2. Both ports serve the current checkout: go to step 2.
3. A port is served from ANOTHER checkout: tell the developer which one. The browser would show code
   that is not the code being changed here. Wait until they stop it.
4. Neither port is busy: run `pnpm dev:wt` in the background from the current checkout root. It
   installs dependencies and links `backend/.keys` and `backend/.env` before it starts core, back
   and front. Poll until `http://localhost:9080/graphql` and `http://localhost:4200` respond; do not
   sleep a fixed time.

## 2. Open the browser

Load the claude-in-chrome tools in one `ToolSearch` call, call `tabs_context_mcp`, and open a new
tab on the requested page. The developer logs in; never type credentials. If the extension does not
respond, say so once and stop: without the browser this command has nothing to offer.

## 3. Inject the overlay

Pass the content of `.claude/scripts/annotate-overlay.js`, verbatim, to `javascript_tool`. Tell the
developer the keys once:

- `Alt+D` (`⌥ Option+D` on a Mac) turns the marker on and off. While it is on, the page does not
  receive clicks or keys.
- `1` pick an element (hover shows it, click selects it), `2` rectangle, `3` free pen.
- `Backspace` removes the last mark; `Esc` removes all of them.

A full reload removes the overlay. Re-inject it with this one line, never with the whole file again:
`eval(localStorage.getItem('annotate-src'))`. The first injection stored the source in the page's
`localStorage`, which survives the reload. Pass the whole file only on the first injection of the
session, so an edited script replaces the stored copy. Changing route inside the app clears the
marks but keeps the overlay.

## 4. Read the marks

For the rest of the session, any reference to the browser is a reference to the marks: a number
("el 1 es más grande de lo normal"), or no number at all ("te lo he dejado marcado", "mira lo que
he señalado"). Read `JSON.stringify(window.__annotate.read())` before answering. Every mark returns
the element's tag, attributes (`hlmBtn`, `size`, `variant`), text, host component, size and computed
styles. Without a number, work on every mark. Take a screenshot too when the mark is about layout
rather than one element.

**Read the marks before changing any code.** A change in a `.ts` file makes `ng serve` reload the
page, and the reload removes the overlay and every mark (measured). The developer waits for the
overlay to mark the next thing: right after the edit, re-inject it with the one line above, before
any test, type check or other verification. If it answers `already active`, `ng serve` has not
reloaded the page yet: run it again. Then check the result in the browser.

The dev servers keep running after the marks are read. Stop them only when the developer asks.
