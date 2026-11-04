## Context

See `proposal.md` (Why) for the motivation and the specs of this change for the behavior.

The current shape that the approach builds on:

- `ManualHelpService` holds two signals, `isOpen` and `chapterId`. `openHelp(chapterId)` replaces the
  chapter; nothing remembers the previous one.
- `ManualSearchService` is a root service. `open(result)` drops `result.id` (the section id) and calls
  `openHelp(result.chapterId)`. The section ids of the search results are the `id` attributes of the
  rendered sections, so they can be scrolled to directly.
- `ManualPage` (`/manual`) already scrolls to the section of a followed link once its chapter has
  rendered (`pendingSection`, `afterNextRender` + `scrollIntoView`).
- `ManualService.chapterForRoute(route)` matches a chapter by exact route. The page-header help actions
  pass a literal route (`'/iam/account'`), so a form screen finds its chapter only because the literal
  is the list route.
- The admin layout scrolls the document: `<main>` has no height limit, and the `/manual` page grows with
  its chapter.
- The tour runner finds the `help` role with `[data-tour$=".help"]`. Today only the page-header help
  actions carry it (`<bc>.<module>.help`).
- The generator emits the page-header help action from `partials/form/help-action.eta` and
  `help-action-members.eta` (used by `view-frame.eta`, `view-frame-tabbed.eta` and the detail
  template) and inline in the list template. The scaffold templates under
  `packages/cli/src/templates/frontend/packages/tools/` copy the `tools` screens that carry it.

## Goals / Non-Goals

**Goals:**

- One place that decides which chapter documents the current screen.
- One help-panel location model (chapter plus optional section) that search results, links, citations
  and the history all use.

**Non-Goals:**

- No change to the backend, the GraphQL contract or the manual compile.
- No history of the `/manual` page beyond the browser history.
- No new persistence: the history of the panel lives only while the panel is open.

## Decisions

### D1 - The chapter of the screen is resolved by the longest route prefix, in `ManualService`

`chapterForRoute(url)` changes from exact match to longest match: a chapter matches when its route
equals the URL without query and fragment, or when the URL continues the route with `/`. Of the
matches, the one with the longest route wins. The segment boundary is what keeps `/iam/accounting` from
matching `/iam/account`.

The site header calls it with the current router URL each time it opens the panel, so no screen passes
a route literal any more.

Alternatives considered:

- Each screen declares its chapter (today's model). Rejected: it repeats the `route:` that the chapter
  already declares, and it is the reason most screens have no help.
- The router `data` of each route names its chapter. Rejected: a second declaration of the same fact,
  in a file the developer edits by hand.

### D2 - The help panel navigates over a location history held by `ManualHelpService`

A location is `{ chapterId: string; sectionId: string | null }`. The service holds a list of locations
and the index of the current one, and exposes `location`, `canGoBack`, `canGoForward`, `back()`,
`forward()`. The entry points become:

- `openHelp(chapterId, sectionId?)`: opens the panel on that location with a new history of one entry.
  Used by the site header and by the assistant citations.
- `openSearch()`: opens the panel with an empty history and no location.
- `navigate(chapterId, sectionId?)`: pushes a location inside an open panel and discards the entries
  ahead of the current one. Used by search results and by the links inside a chapter.
- `close()`: clears the history.

The `chapterId` signal stays, derived from the current location, so the readers that only need the
chapter do not change.

Alternative considered: a router query parameter or an auxiliary outlet for the panel, so the browser
history covers it. Rejected: the panel opens over a screen without leaving it (spec "A global help
action opens the panel from any screen"), and a navigation would mix the screen's own history with
the help's.

### D3 - One scroll-to-section helper for the panel and the page

The panel needs what `ManualPage.pendingSection` already does: wait until the chapter of the location
has rendered, then scroll its section into view. Both users exist now, so the logic moves to one helper
in the manual module that takes the target location and the rendered chapter, and both the panel and
the page use it. In the panel, `scrollIntoView` scrolls the panel's own scroll container; on the page
it scrolls the document.

### D4 - Search state is per host, not global

`ManualSearchService` stops being a root singleton with a hard-wired `openHelp`: the panel and the page
each provide their own instance (component providers), so a search typed on the page does not appear in
the panel. `open(result)` keeps the "no click" telemetry (it marks the search as answered) and returns
the location of the result; the host decides what opening means: the panel calls
`ManualHelpService.navigate`, the page navigates to `/manual/<chapterId>` with the section as fragment
and the pending section of D3.

### D5 - Clearing the search only hides the results

The content under the results (the panel location or the page chapter) is never replaced by a search,
so clearing does not need to restore anything: when the box becomes empty, through the clear action or
the keyboard, the host calls `search.reset()`, and the results disappear. `reset()` already reports a
search left without a click, which is the right signal for a user who cleared the box. The search keeps
running on submit, as today.

### D6 - The `/manual` index is sticky with its own scroll; the chapter keeps the document scroll

The index column becomes `sticky` below the site header, with a maximum height of the visible area and
`overflow-y-auto`. The chapter column keeps scrolling the document.

Alternative considered: a page of fixed height with two scroll containers. Rejected: the document
scroll is what the browser restores on back and forward, and what `scrollIntoView` of a section and a
`#fragment` address already use; a nested container breaks both.

### D7 - The site-header help action carries `data-tour="layout.help"` and is the only help action

The tour runner needs no change: `[data-tour$=".help"]` finds `layout.help` on every screen. The
general tours keep `target: help`; their step texts say that the help opens the manual of the screen
or, on a screen without a chapter, the search of the manual.
The page-header help action is removed from the 8 hand-maintained screens and from the generator
(`help-action.eta`, `help-action-members.eta`, their includes in the form frames and the detail
template, the inline block of the list template, and the scaffold copies of the `tools` screens).

This follows HR-CODEGEN-001: generated files are edited directly, and the same edit goes to the `.eta`
templates so a later regeneration does not bring the action back. HR-PORTS-001 holds: the site header
already depends on `@aurora/modules/manual` through its public barrel (HR-BARRELS-005).

**Architectural artifact.** Removing the help action from the template shape changes the generation
contract. It needs the explicit consent of the owner before `/opsx:apply` (root `CLAUDE.md`,
Architectural Artifact Gate). The authoring guidance that teaches the action
(`.claude/skills/catalyst-user-manual/SKILL.md`, `.claude/commands/manual/write.md`) changes in the
same change.

### D8 - "Guided tours" is a section below the search box, shown in every state of the panel

The replay buttons leave the sheet header. The section shows the tours of `TourRunnerService.currentTours()`
under the search box and above the history arrows and the content, whether the panel shows a chapter,
results or nothing. It is absent when no tour applies. Labels: `manual.help.GuidedTours`
("Recorridos guiados" / "Guided tours").

### D9 - Test strategy

TDD on the frontend manual module, with the runner
`pnpm --filter aurora-front test --include src/@aurora/modules/manual --watch=false`:

- `manual.service.spec.ts`: longest-prefix resolution, the segment boundary, query and fragment ignored.
- `manual-help.service.spec.ts`: history push, back, forward, discard ahead, reset on open and close.
- `manual-help-panel*.spec.ts`: a result opens at its section, back and forward, clearing restores the
  chapter, the "Guided tours" section, no page-header action needed.
- `manual.page.spec.ts`: search results in the chapter column, a result navigates with its fragment,
  clearing restores the chapter.

Generator: `pnpm cli:test` for the templates that lose the help action.

## Risks / Trade-offs

- [A screen without a chapter but with a chapter for a shorter route opens that chapter, for example a
  custom screen under `/iam/account/report`] → It is the intended rule (the screen lives under that
  module); a screen that needs its own help gets its own chapter with its route.
- [Generated screens outside this repository keep the page-header action until they are regenerated] →
  The action keeps working there; the regeneration removes it. Recorded in the `.origin` reconciliation
  of the upgrade.
- [The sticky index can hide behind the site header if the header height changes] → The offset uses
  the same header height variable as the layout, not a literal.
- [The panel history is lost when the panel closes] → Intended (spec "Reopening the panel starts a new
  history"); the help is a side view, not a reading session.

## Migration Plan

No data migration. The change ships in one PR: frontend, generator templates and authoring guidance
together, so the generator never emits an action the framework no longer expects. Rollback is the
revert of that PR.
