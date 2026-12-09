## Context

See `proposal.md` (Why) for the motivation and the specs of this change for the behavior.

The current shape that the approach builds on:

- **Guided actions.** Only `blueprint/tools/manual/actions.yaml` declares any (one: `create-key-value`).
  `scripts/manual/compile.ts` validates them (`readActions`) and copies onto every section of a chapter
  the actions whose route equals the chapter's route (line 396). The index entry (`ManualIndexEntry`)
  carries no actions. The backend reads them only per section, for the assistant
  (`manual-catalog-section-reader.ts`). GraphQL `ManualIndexChapter` exposes `id`, `title`, `route` and
  `tour`, so the frontend has no action catalog.
- **Runner.** `ToolsGuidedActionRunner` (`apps/tools/assistant/tools-guided-action-runner.service.ts`)
  navigates (a same-URL navigation counts as arrived), clicks `[data-tour$=".main-action"]` for
  `create` (waiting up to 5000 ms), starts the declared tour through `ManualService.tourById` and
  `TourRunnerService.replayWhenRendered`, and sends the turn report
  (`reportAssistantActionAssistantConversationMutation`). Only `ToolsAssistantService.runAction` calls
  it. It cites BR-TOOLS-ASSISTANT-USAGE-002.
- **Navigation.** `AppSidebar` translates `navigationData()` and filters it with `filterNavItems`
  against `CurrentAccountService.permissions()` inside the component. No service exposes the result.
- **Manual search.** `ManualSearchService` is per host and records failures and "no click" signals.
  The assistant calls `manualSearchQuery` directly with `isFailureLogged: false`.
- **Assistant.** `ToolsAssistantService` (root, `tools`) exposes `isAvailable` (the key-value switch
  `tools.assistant.isEnabled` AND the permission `tools.assistant.ask`), `open()` and `ask(text)`.
  `ask` does not open the chat. The status is loaded by the chat component
  (`tools-assistant-chat.component.ts:456-460`), which `AdminLayout` mounts as soon as the
  `HelpAssistantEntry` binding resolves its lazy component (`layout.component.ts:36-48`).
- **Composition.** Package manifests bind framework ports through `frontend.bindings`, rendered as
  `{ provide: <port>, useClass: <adapter> }` into the generated `aurora-port.providers.ts`
  (`frontend-composition.ts`, `generatePortProviders`). `tools` already binds `HelpAssistantEntry`
  there. The project's own entries go to `project.composition.ts`, which the scaffold mirror does not
  carry (`catalyst new` writes it empty). The scaffold's own port bindings live in the hand-written,
  mirrored `aurora.provider.ts` (`AuthenticationService`), as HR-PORTS-001 names.
- **UI.** `@spartan-ng/helm/command` (with `HlmCommandDialog`), dialog and kbd are installed. No
  global shortcut exists. `frontend/CLAUDE.md` forbids `@HostListener`.

## Goals / Non-Goals

**Goals:**

- One catalog of guided actions in the frontend, and one framework runner, shared by the assistant and
  the palette.
- One translated and permission-filtered navigation tree, shared by the sidebar and the palette.
- `@aurora` reaches the navigation tree and the assistant only through ports (HR-PORTS-001).

**Non-Goals:**

- No source registry or extension point for other modules to add groups: the four groups are a closed
  set. A new group is a change to the palette.
- No change to the generator, the manifest schema or the composition files' shape.
- No change to how the assistant validates or offers actions on the backend.

## Decisions

### D1 - The palette is a new framework module, `@aurora/modules/command-palette`

The palette is not part of the manual: it also navigates and asks the assistant. It gets its own
module with its barrel and the alias `@aurora/modules/command-palette` in `frontend/tsconfig.json`
(HR-BARRELS-005). The module holds:

- `CommandPaletteService` (root): `isOpen`, `open()`, `close()`, `toggle()`. The header trigger and the
  shortcut share it.
- `CommandPalette` component, mounted once in `AdminLayout` beside `au-manual-help-panel`. It renders
  `hlm-command-dialog` (state bound from `isOpen`) and listens for the shortcut with
  `host: { '(document:keydown)': ... }`. The modifier is `metaKey` on macOS (`navigator.userAgentData`
  platform, falling back to `navigator.platform`) and `ctrlKey` elsewhere. The shortcut toggles the
  palette and prevents the browser default.
- `CommandPaletteTrigger` component, placed in `site-header.ts` immediately before the help action:
  `hlmBtn variant="outline"` with a search icon, the label "Search…" and an `hlm-kbd` with `⌘ K` or
  `Ctrl K`. On narrow widths only the icon is shown, with the label as `sr-only`.
- The two ports of D6 and D7, and the matcher of D3.

Alternative considered: put the palette in `@aurora/modules/manual`. Rejected: two of its four groups
have nothing to do with the manual, and the manual module would then depend on navigation and the
assistant.

### D2 - Four fixed groups, composed inside the palette

The groups are a closed set in a fixed order: `actions`, `goTo`, `manual`, then the assistant row. The
palette composes them itself from four inputs: the action catalog (D4), the navigation port (D6), the
manual search (D5) and the optional assistant port (D7). Each row is
`{ id, group, label, context?, icon?, choose(): void }`, where `choose` closes the palette first and
then acts. Keyboard navigation and `Enter` come from `hlm-command`.

Alternative considered: a multi-provider source registry (`InjectionToken` with `multi: true`, as
`AURORA_WIDGET`). Rejected by the owner. A package can only reach the root providers through its
manifest, and `frontend.bindings` renders single `useClass` providers. A registry would have needed a
new manifest field and a generator change for the one package-provided group (the assistant). Ports
give the same decoupling with the existing mechanism.

### D3 - Client-side matching: every word, without diacritics or case

A pure function `normalizeForMatch(text)` applies `NFD`, strips the combining marks
(`\p{Diacritic}`), lowercases and splits on whitespace. An entry matches when its normalized label
contains every word of the normalized text. Matching keeps declaration order (reading order for
actions, tree order for navigation). No fuzzy ranking: the catalogs are a few dozen entries, and the
order the user knows is the sidebar's.

Alternative considered: `Intl.Collator` with `sensitivity: 'base'`. Rejected: it compares whole strings
and has no "contains" operation.

### D4 - The guided actions travel inside the `manualIndex` chapter entry

- **Compile:** `ManualIndexEntry` gains `actions: ManualAction[]`, the same filtered list the sections
  already get (`action.route === source.route`), empty for a general chapter.
- **Backend:** `ManualIndexRecord.actions` mirrors it. `ManualFindIndexHandler` maps it through to its
  output. `manual.graphql` adds `type ManualIndexAction { id: ID!, route: String!, kind: String!,
  label: String!, tourId: String }` and `ManualIndexChapter.actions: [ManualIndexAction!]!`. The
  permission filter needs no new rule: an action's permission is the permission of its route in the
  navigation tree, which is the chapter's permission, so the chapter filter
  (`isManualChapterAllowed`) already drops the actions of a forbidden screen. The record's
  `permission` field stays out of the GraphQL type.
- **Frontend:** `manualIndexQuery` selects `actions`. `ManualService` adds `actions` (a computed list
  of every action of the index, in reading order) and `actionsForChapter(chapterId)`.

Alternatives considered:

- A separate `manualActions(lang)` query. Rejected: a second request, and a second load that would
  have to follow the account and language reloads that `ManualService.start` already performs for the
  index.
- Derive the chapter's actions in the handler from its first section's copy. Rejected: the chapter
  owns the declaration. The section copy exists for the assistant's per-section read and stays.

### D5 - The manual group calls the search without recording

The palette calls `manualSearchQuery` with `isFailureLogged: false` and no `route`, like the assistant.
It does not use `ManualSearchService`, whose failure and "no click" telemetry belongs to searches a
user submits (spec `user-manual-search`). The text is debounced by 200 ms and the latest request wins
(`switchMap`). Empty text sends no request. A failed request shows no manual group, since the global
error link already reports it.

Accents (owner decision 2026-11-06, criterion 7 of T-370): the manual search ignores accents for every
caller, because the palette must find «configuración» when the user types «configuracion». The cause
was measured: the Spanish stemmer knows the suffix «ación» but not «acion». The engine gives the Orama tokenizer one pipeline per word, on indexing and on querying alike: strip
diacritics, restore the accent of the stemmer's accented derivational suffixes («acion» -> «ación»,
«ucion» -> «ución», «logia» -> «logía», «logias» -> «logías»), stem, then strip diacritics from the
stem. Both spellings therefore produce the same tokens by construction and the same ordered results,
and inflected forms still match («configuración» finds «configuraciones» and «configurar»). The
verbal accented suffixes of the stemmer are not restored: their unaccented forms («ia», «io») end
ordinary nouns. The stored documents keep their accents, so excerpts show the original text.

### D6 - Navigation reaches `@aurora` through the `CommandPaletteNavigation` port

- **Port (`@aurora/modules/command-palette`):** `abstract class CommandPaletteNavigation { abstract
  readonly entries: Signal<CommandPaletteNavigationEntry[]> }`, with
  `{ title: string; context: string[]; url: string; icon?: string }`. `context` holds the titles of the
  groups above the entry.
- **Shared tree (app layer):** `NavigationTreeService` (root, `layout/sidebar/`) takes over from
  `AppSidebar` the translation (re-run on the `navigation` scope load and on language change) and the
  `filterNavItems` derivation. It exposes `navMain`, `projects` and `navSecondary`. `AppSidebar` reads
  them, so the sidebar and the palette cannot diverge.
- **Adapter (app layer):** `SidebarCommandPaletteNavigation` flattens `navMain` and `projects` into
  leaf entries (an item with children contributes its children, not itself). `navSecondary` is left
  out: it holds no screens of the application.
- **Binding:** `{ provide: CommandPaletteNavigation, useClass: SidebarCommandPaletteNavigation }` in
  `aurora.provider.ts`. This is the wiring point that HR-PORTS-001 names. It is mirrored into the
  scaffold, while `aurora-port.providers.ts` is rendered from the manifests and `project.composition.ts`
  is not mirrored. The palette injects the port as required: every application built from the scaffold
  binds it.

### D7 - The assistant reaches `@aurora` through the `CommandPaletteAssistant` port

- **Port:** `abstract class CommandPaletteAssistant { abstract readonly isAvailable: Signal<boolean>;
  abstract ask(text: string): void }`.
- **Adapter (`tools`):** `ToolsCommandPaletteAssistant`, in its own file
  `apps/tools/assistant/tools-command-palette-assistant.ts`. `isAvailable` is
  `ToolsAssistantService.isAvailable`. `ask(text)` calls `open()` then `ask(text)` on the service.
- **Binding:** a second entry in `frontend.bindings` of `blueprint/packages/tools.yaml`, the same shape as
  `HelpAssistantEntry`. This is a data entry in an existing manifest field, rendered by the existing
  generator code: the generation contract does not change. The monorepo's generated
  `aurora-port.providers.ts` is edited to match the render (HR-CODEGEN-001), and
  `package-manifest-catalog.test.ts` asserts the rendered binding.
- **Palette:** injects the port with `optional: true`. The row exists when the port is bound,
  `isAvailable()` is true and the text is not blank. Reading `isAvailable` is not a safety net: the
  switch and the permission are runtime state of the user, not wiring.
- **Status timing:** no change to `loadStatus`. The chat component that loads the status is mounted by
  `AdminLayout`, which also mounts the palette, and it loads the status as soon as the permissions
  load. Until the answer arrives, `isAvailable()` is false and the row is absent, which is the correct
  answer while availability is unknown.

Alternative considered: extend `HelpAssistantEntry` with `isAvailable` and `ask`. Rejected: its
contract is one layout component, and its own documentation says each other layout element needs its
own token.

### D8 - The runner moves to `@aurora/modules/manual` as `GuidedActionRunner`

`GuidedActionRunner` (root) keeps the behavior of `ToolsGuidedActionRunner`: navigate, open the
creation form, optional tour. Its signature drops the assistant's turn:

```ts
run(action: GuidedAction, options?: { withTour?: boolean; onTourCompleted?: () => void }): Promise<boolean>
```

`GuidedAction` is `Pick<ManualIndexAction, 'id' | 'route' | 'kind' | 'tourId'>`. The result is `true`
when the screen was reached. The runner sends no mutation. `ToolsAssistantService.runAction` maps its
`ToolsGuidedAction` (`actionId` → `id`), awaits `run`, sends the opened report when it resolves `true`,
and passes `onTourCompleted` to send the tour-completed report. The two reports stay in `tools`
(BR-TOOLS-ASSISTANT-USAGE-002 case 11). The runner keeps the `@rule BR-TOOLS-ASSISTANT-USAGE-002`
citation, and the rule's "Implementa" and "Tests" references are repointed.
`ToolsGuidedActionRunner` and its spec are removed. Their test cases move to the framework spec, except
the report cases, which move to `tools-assistant.service.spec.ts`.

The palette calls `run(action)` with no tour (spec `command-palette`, "An action opens its screen").

Alternative considered: a `GuidedActionReporter` port the runner calls. Rejected: the report is the
caller's concern. A return value and one callback say it without a third port.

### D9 - "On this screen" reads the route when the palette opens

When the palette opens, it reads `Router.url` once and resolves `ManualService.chapterForRoute(url)`,
the longest-prefix rule the help action uses. The section shows that chapter (choose →
`ManualHelpService.openHelp(chapterId)`) and `actionsForChapter(chapterId)`. The URL is not tracked
while the palette is open: the dialog is modal, so the route behind it does not change.

### D10 - Architectural Artifact Gate

This change creates three artifacts that change the shape of the project. It needs the owner's
explicit consent before `/opsx:apply` (tasks group 0).

1. **Reason, with evidence.**
   - The palette must show navigation and an assistant row from `@aurora`. The tree lives in the app
     layer (`AppSidebar`, `navigation-data.ts`) and the assistant lives in `tools`. HR-PORTS-001 forbids
     `@aurora` importing either, so two ports are needed: `CommandPaletteNavigation` and
     `CommandPaletteAssistant`.
   - The palette must run guided actions, and the only runner is in `tools`. `@aurora` cannot import
     it, and an application without `tools` would have no runner. So the runner moves to
     `@aurora/modules/manual`.
   - The palette itself is a new `@aurora` module (D1).
2. **Conflict check, mechanism by mechanism.**
   - `AURORA_WIDGET` / `provideWidget`: a multi-provider registry. Packages reach it only through the
     `widgets` manifest field, whose meaning is dashboard widgets, so it would need a new field and a
     generator change. Rejected by the owner (D2).
   - `HelpAssistantEntry`: a port whose contract is one lazy layout component. Its documentation
     reserves a separate token for every other element. It does not fit the assistant row (D7).
   - `AUTHENTICATED_INITIALIZER`: a multi-provider of start-up hooks. It runs code at sign-in and
     carries no data or operations, so it does not fit.
   - A plain service in `@aurora`: it cannot read the sidebar tree or the assistant without importing
     the app layer or `tools` (HR-PORTS-001 case 3).
   - `ToolsGuidedActionRunner` where it is: `@aurora` cannot import it, and it ties every run to an
     assistant turn.
   - `CurrentAccountService`: the established port-plus-adapter idiom. It is the pattern both new ports
     follow, not a mechanism that already covers them.
3. **Impact on the architecture.**
   - `@aurora` gains one module and two ports. The scaffold always binds the navigation port. `tools`
     binds the assistant port.
   - `tools` loses the runner and keeps only its reporting.
   - The `manualIndex` contract grows by one field. Every package with `actions.yaml` gets the palette
     for free.
   - The groups are closed (D2): adding one later is a palette change, not a registration.
   - Removing the palette later means deleting the module, the two bindings and the layout mount. The
     runner and the catalog stay useful to the assistant.
   - The packager mirrors all of it into the scaffold and the `tools` package templates.
4. **Documentation for future AI executions.**
   - A `README.md` beside the module (`frontend/src/@aurora/modules/command-palette/README.md`) states
     what belongs in it (the four groups, the two ports and their bindings, the matcher) and what does
     not: no tours, no header commands, no record search, no registry.
   - It also states that a new group is a palette change, and that guided actions come only from
     `actions.yaml`.
   - `.claude/skills/catalyst-user-manual/SKILL.md`, where `actions.yaml` is taught, points to it: a
     declared action now appears in the palette as well as in the assistant.
5. **Consent.** Requested with tasks 0.1. Without it, nothing of groups 1-8 starts.

### D11 - i18n

The palette's labels live in a `command-palette` scope (`frontend/public/i18n/command-palette/es.json`
and `en.json`), loaded the way the `manual` scope is (skill `transloco-i18n`):

- `Trigger` ("Buscar…" / "Search…")
- `Placeholder`
- `Groups.Actions`, `Groups.GoTo`, `Groups.Manual`, `Groups.OnThisScreen`
- `AskAssistant` ("Preguntar al asistente: «{{ text }}»" / "Ask the assistant: “{{ text }}”")
- `Empty`

Action labels are already translated by the compile. Navigation titles come translated from the tree
service.

### D12 - Test strategy

TDD, red then green, with these runners:

- Manual compile: `pnpm test:manual` (`scripts/manual/compile.test.ts`). The index entry carries the
  chapter's actions, and a chapter without a declaration carries an empty list.
- Backend: `pnpm --filter aurora-back test src/@aurora/modules/manual`.
  - `manual-find-index.handler.spec.ts`: actions of a readable chapter, none from a forbidden one.
  - `manual-graphql-schema.spec.ts`: the `actions` field.
- Frontend: `pnpm --filter aurora-front test --include <path> --watch=false`.
  - `manual.service.spec.ts`: `actions` and `actionsForChapter`.
  - `guided-action-runner.service.spec.ts`: moved cases, plus no mutation at all, and the return value.
  - `tools-assistant.service.spec.ts`: report on open and on tour completion.
  - `command-palette/*.spec.ts`: matcher, groups and order, "On this screen", choose per group,
    assistant row present or absent, shortcut per platform, no recording.
  - `navigation-tree.service.spec.ts`: translation and filtering moved from the sidebar.
  - The navigation adapter spec: leaves and context.
  - `tools-command-palette-assistant.spec.ts`: `ask` opens the chat and asks.
  - `site-header.spec.ts`: the trigger and its place before the help action.
- Generator: `pnpm cli:test` (`package-manifest-catalog.test.ts`, the new binding).

Each new test must fail when the logic it covers is broken: for example, the "no recording" test
asserts the query variables, not a mock's call count.

## Risks / Trade-offs

- [The assistant adapter is eager (bindings sit in the root providers) and imports
  `ToolsAssistantService`, pulling its data-access into the initial bundle] → Measure the
  initial-bundle delta of `pnpm --filter aurora-front build` before and after (task 6.4). If it is
  material, the adapter defers the service behind a dynamic import, as `ToolsHelpAssistantEntry` does
  for the chat.
- [An action declared for a route that no chapter documents reaches neither the assistant nor the
  palette] → The current compile behavior, unchanged. A screen with actions has a chapter in practice,
  because the actions are authored with its manual.
- [The `create` path depends on the list's `main-action` tour role] → Unchanged from today's runner.
  The generated lists carry the role.
- [Two consumers of the runner can diverge in what they report] → The runner reports nothing. Each
  caller owns its telemetry.
- [`Cmd+K` is also the browser's search-bar shortcut in some browsers] → `preventDefault` only while
  the admin layout is mounted. This is the convention of comparable applications.

## Migration Plan

No data migration. The change ships in one PR: compile, backend, frontend, the `tools` manifest
binding, and the regenerated scaffold mirror, so a scaffold never carries a palette without its
bindings. An installed project receives it through `catalyst upgrade`. Rollback is the revert of
that PR.
