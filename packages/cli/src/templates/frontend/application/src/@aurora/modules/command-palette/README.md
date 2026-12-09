# Command palette

A global dialog, opened with `Cmd K` / `Ctrl K` or the header trigger, that lets the user jump to
anything without leaving the keyboard. `AdminLayout` mounts `CommandPalette` once; the shortcut and
the trigger share `CommandPaletteService`.

## What belongs here

The palette composes a **closed set of four groups**, in this order, from its own inputs:

| Group     | Source                                                                                                                                                   |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Actions   | Guided actions of `ManualService.actions()` (declared in `blueprint/<bc>/actions.yaml`), run with `GuidedActionRunner` (module `guided-action`) and no tour |
| Go to     | `CommandPaletteNavigation` port: the translated, permission-filtered navigation tree                                                                     |
| Manual    | `manualSearchQuery` with `isFailureLogged: false` (no telemetry), debounced, latest request wins                                                         |
| Assistant | `CommandPaletteAssistant` port: one row that opens the chat and asks the typed text                                                                      |

With no text, the palette shows "On this screen": the manual chapter of the current route and its
actions.

- `normalizeForMatch` / `matchesAllWords`: an entry matches when its label contains every typed
  word, ignoring case and diacritics. Declaration order is kept; there is no ranking.
- Labels live in the `command-palette` i18n scope.

## The two ports

`@aurora` cannot import the app layer or a package (HR-PORTS-001), so both groups that need them go
through a port:

| Port                       | Binding                                                                                                                        | Required                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| `CommandPaletteNavigation` | `SidebarCommandPaletteNavigation` in the scaffold's `aurora.provider.ts`                                                       | Yes: every application binds it                 |
| `CommandPaletteAssistant`  | `ToolsCommandPaletteAssistant`, through `frontend.bindings` of the `tools` manifest (rendered into `aurora-port.providers.ts`) | No: without a binding there is no assistant row |

Constraint for any adapter bound in a manifest: it must never reach a feature service through a
static import. Bindings sit in the root providers, and generated resolvers import the root `@aurora`
barrel, so a static import drags every component of that feature into the initial bundle.
`ToolsCommandPaletteAssistant` loads `ToolsAssistantService` with a dynamic `import()` for this
reason.

## What does not belong here

- Guided tours: the palette runs actions without a tour.
- Header commands or any other command that is not one of the four groups.
- Record search (the manual search covers documentation only).
- A source registry or extension point: a new group is a change to the palette, not a registration.
- Guided actions declared anywhere but `actions.yaml`: the palette reads the catalog and never
  invents actions.
