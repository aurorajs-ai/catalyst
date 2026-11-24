Backlog task: T-370

## Why

A user who knows what they want to do still has to find it by hand: open the sidebar group, open the
help sheet and search, or open the assistant and type. The application has no single place to type an
intention and go there. The guided actions declared in `blueprint/<bc>/manual/actions.yaml` reach only the
assistant: the frontend has no catalog of them, and the code that runs them lives in the `tools`
bounded context, so no other part of the application can offer them.

## What Changes

- **Command palette.** A dialog in the admin layout opens with `Cmd+K` on macOS and `Ctrl+K` elsewhere,
  and with a trigger button in the site header that shows the shortcut ("Search… ⌘K"), next to the
  help action.
- **Four groups, in a fixed order:** "Actions" (the guided actions the user may open; a `create`
  action opens the screen and its creation form), "Go to" (the sidebar navigation the user may see),
  "Manual" (the manual search; a result opens the help panel at its section), and, as the last row,
  "Ask the assistant: «<text>»" (opens the chat and sends the text; absent when the assistant is not
  available).
- **"On this screen".** With an empty box, the palette shows the manual chapter and the guided actions
  of the screen behind it. Typing replaces them with the results.
- **Accent- and case-insensitive matching** for "Actions" and "Go to" ("configuracion" finds
  "Configuración").
- **The palette's manual search records nothing.** It runs as the user types, so its searches are
  not failed-search evidence, as the assistant's are not today.
- **The guided-action catalog reaches the frontend.** Each chapter of the `manualIndex` response
  carries the guided actions declared for its screen, filtered with the chapter's permission.
- **The guided-action runner becomes framework code.** It moves from the `tools` bounded context to
  `@aurora/modules/manual`. The assistant keeps its own usage report (the turn mutation) and calls the
  framework runner. The assistant and the palette both read the catalog and use the runner.
- **Two new framework ports** in `@aurora`: one for the navigation tree (bound by the scaffold's admin
  layout) and one for the assistant (bound by `tools` through its existing `frontend.bindings`).
  Creating them and moving the runner are architectural artifacts that need the owner's explicit
  consent before `/opsx:apply`.

Out of scope:

- Guided tours in the palette: they stay in the "Guided tours" section of the help panel.
- Header commands (theme, language, fullscreen), recent screens, and search over database records.
- Field prefill of a guided action: the separate change `add-guided-action-prefill` (T-371), for the
  assistant only.

## Capabilities

### New Capabilities

- `command-palette`: the keyboard and header entry points, the groups and their order, "On this
  screen", matching, and what each kind of result does when chosen.

### Modified Capabilities

- `in-app-user-manual`: the compiled manual index carries the guided actions of each chapter
  (requirement "The build compiles the manual into derived JSON outputs"), and the index the
  application reads offers them filtered by permission and runs them with the framework runner (new
  requirement).
- `user-manual-search`: "Failed searches are recorded" applies to the searches a user submits in the
  help panel and on `/manual`; the palette's type-ahead searches are not recorded.
- `tools-assistant-guided-actions`: "Each screen declares its guided actions" now names the command
  palette as a second consumer of the same declarations; neither consumer infers actions.

## Processes affected

None.

## Business rules affected

### Existentes

- mantiene BR-TOOLS-ASSISTANT-USAGE-002 — the assistant still offers only declared actions of screens
  the account may open and never saves a form. The runner that implements cases 7-10 moves to
  `@aurora/modules/manual` unchanged in behavior; case 11 (the only mutation is the turn report) stays
  in `tools`. The rule's "Implementa" and "Tests" references are repointed to the new paths.

### Nuevas

None.

## Harness rules applicable

- HR-PORTS-001 COMPLY: `@aurora` reaches the navigation tree and the assistant only through two
  abstract ports, with adapters in the app layer and in `tools`; the runner that moves into `@aurora`
  carries no `tools` import (its report becomes a caller's concern).
- HR-BARRELS-005 COMPLY: the new `@aurora/modules/command-palette` module gets its alias in
  `frontend/tsconfig.json`, and every cross-module import goes through a barrel or a declared alias.
- HR-CODEGEN-001 COMPLY: the generated `aurora-port.providers.ts` gains the `tools` binding through the
  manifest and is edited to match; `navigation-data.ts` is not changed.
- HR-BARRELS-002 COMPLY: no `@bridges` module is touched.
- HR-FLOWS-001 COMPLY: the `manualIndex` resolver keeps its single handler; only its output shape
  grows.

## Impact

- Frontend framework: new `frontend/src/@aurora/modules/command-palette/` (palette dialog, trigger,
  ports, accent-insensitive matcher); `frontend/src/@aurora/modules/manual/` (actions in the index
  query and `ManualService`, the guided-action runner, the palette's manual and actions groups).
- Frontend application: `frontend/src/app/domains/admin/layout/` (site header trigger, the palette in
  the layout, a navigation-tree service extracted from `AppSidebar`, the navigation adapter),
  `frontend/src/app/aurora.provider.ts` (navigation binding), `frontend/src/app/aurora-port.providers.ts`
  (assistant binding), `frontend/src/app/domains/admin/apps/tools/assistant/` (runner removed, assistant
  adapter, report as a callback).
- Backend: `backend/src/@aurora/modules/manual/` (index record, GraphQL `ManualIndexChapter.actions`,
  `ManualFindIndexHandler`).
- Manual compile: `scripts/manual/compile.ts` writes the actions on each index entry.
- Package manifest: `blueprint/packages/tools.yaml` gains one `frontend.bindings` entry.
- Generator: the scaffold mirror under `packages/cli/src/templates/{backend,frontend,monorepo}/`,
  regenerated by the packager.
- i18n: `frontend/public/i18n/` keys of the palette in `es` and `en`.
- Business rules: references of BR-TOOLS-ASSISTANT-USAGE-002.
