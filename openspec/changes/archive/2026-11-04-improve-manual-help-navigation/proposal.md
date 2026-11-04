Backlog task: T-359

## Why

The in-app help loses the user as soon as they move inside it. A search result opens its chapter at
the top instead of at the section that matched, and a link followed inside the help sheet cannot be
undone. The application also shows two help buttons that look alike and do different things: the
site header opens a bare search box, and the page header opens the chapter of the screen. Only 9 of
81 generated list screens carry the page-header button, because the others were generated before
commit `9d5630159` (2026-10-30) and were never regenerated, so on most screens the contextual help
does not exist at all. The `/manual` page has no search, and its index scrolls away with the chapter.

## What Changes

- **One contextual help action.** The site-header help action opens the chapter of the current screen,
  resolved by the longest route prefix that a chapter declares (`/iam/account/edit/<id>` resolves to
  the `/iam/account` chapter). With no matching chapter, it opens the search box, as today.
- **BREAKING (generator):** the page-header help action of each screen is removed from the screens and
  from the generator templates (`packages/cli/src/templates/codegen/partials/form/help-action.eta` and
  the list template). This changes the template shape and is an architectural artifact that needs
  explicit owner consent before `/opsx:apply`.
- The site-header help action carries the `help` tour role, so the last step of the general list
  tour points at it on every screen.
- **"Guided tours" section in the sheet.** The replay buttons move from the sheet header to a section
  named "Recorridos guiados" / "Guided tours", below the search box.
- **A search result opens its section.** Opening a result opens its chapter and scrolls to the section
  the result belongs to, in the sheet and on the page.
- **History in the sheet.** Back and forward arrows below the search box move between the chapters and
  sections visited in the sheet. Search results are not history entries. The history starts again each
  time the sheet opens.
- **Clearing the search restores the previous content.** The clear button and an emptied search box
  both return to what was shown before the search, in the sheet and on the page.
- **Search and two scroll areas on `/manual`.** The page gets a search box whose results replace the
  chapter column until one is opened. The index and the content scroll independently. The page keeps
  the browser history for back and forward, with no arrows of its own.

Out of scope:

- Featured tours and featured sections: there is no usage data to choose them, and only two tours exist.
- The duplicated clear button of the search box (the native `type="search"` cancel button): a Minor fix,
  delivered on its own.
- The command palette (`Cmd+K`): a separate change, explored after this one.
- Search over database records: deferred until a real case asks for it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `in-app-user-manual`: the contextual help moves from the page header of each screen to the site
  header (requirements "Each screen opens its own manual chapter as contextual help" and "A global help
  action opens the panel from any screen"); the `/manual` page adds search and independent scrolling;
  the help sheet adds navigation history, opening a result at its section, and restoring the content
  when the search is cleared.
- `guided-tours`: the replay of the tours of a screen moves to a "Guided tours" section of the help
  sheet, and the `help` role is carried by the site-header help action.

`user-manual-authoring` keeps its requirements: none of them names the page-header help action. The
authoring guidance that teaches it (skill and command) changes as documentation only.

## Processes affected

None.

## Business rules affected

None.

## Harness rules applicable

- HR-PORTS-001 COMPLY: the site header (`app/`) keeps calling `ManualHelpService` and `ManualService`
  from `@aurora/modules/manual`; no new cross-layer dependency is added.
- HR-CODEGEN-001 COMPLY: the generated list and form components lose the help action through an edit of
  the generated files and of the `.eta` templates, and a later regeneration reconciles through `.origin`.
- HR-BARRELS-005 COMPLY: new imports go through the public barrel of the manual module.
- HR-BARRELS-002 COMPLY: no `@bridges` module is touched.

## Impact

- Frontend framework: `frontend/src/@aurora/modules/manual/` (help panel, help service, search service,
  page, tour runner) and `frontend/public/i18n/manual/`.
- Frontend application: `frontend/src/app/domains/admin/layout/site-header.ts`, and the 9 screens that
  carry the page-header help action under `apps/iam/account/` and `apps/tools/`.
- Generator: `packages/cli/src/templates/` (list template, form partials, scaffold copies of the
  manual module and of the `tools` screens).
- Manual content: `docs/manual/<lang>/tours/02-listados.yaml` keeps `target: help`; its step text is
  checked against the new location of the action.
- Authoring guidance: `.claude/skills/catalyst-user-manual/SKILL.md` and `.claude/commands/manual/`.
- The assistant opens a cited section in the help sheet (`tools-assistant.service.ts:231`); it gains the
  scroll to the section through the same help-service entry point.
- No backend, API or data change: the search result already returns the section id.
