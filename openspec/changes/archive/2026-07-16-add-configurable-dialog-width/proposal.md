## Why

When `front.detailMode: dialog`, the create/edit dialog "dances": its width tracks whatever `<hlm-select>` value the user picks, so the dialog visibly resizes as fields change. The root cause is that `hlm-dialog-content` never receives a **definite** width — the template only sets a `max-width` plus `w-full` against a shrink-to-fit portal panel, so the panel's width is content-driven and jitters with its contents.

The current template (`dialog-frame.eta:55`) emits `class="max-h-[90vh] overflow-y-auto sm:max-w-2xl"` — still the buggy, content-driven width described above. (An earlier exploration pass inspected a single hand-patched preview file in the consumer repo, `equipment-list.component.ts`, which carries `w-[min(92vw,42rem)] sm:max-w-none` as a manual one-off fix; that preview was mistaken for the template's actual current output. It is not — the template itself has never emitted a definite width.) A wide form (many tabs, long relationships) and a two-field form both get the same shrink-to-fit, content-driven box today. There is no way to declare, per module, that a dialog should be narrow or wide, and no safe way to do it: letting users type raw CSS would let them reintroduce the content-driven dance this change is meant to close.

## What Changes

- Add a new optional per-module schema attribute `front.dialogWidth` with **named tokens** `sm | md | lg | xl | full`, default `md`. It only applies when `front.detailMode: dialog`.
- Each token maps to a Tailwind width class wrapped in a safe `min(92vw, <cap>)` formula (except `full`), so the emitted width is always **definite + responsive** — never content-driven. Named tokens (not raw CSS) mean users declare **intent** and cannot reintroduce the dance.

  | Token | Emitted class | Cap |
  | --- | --- | --- |
  | `sm` | `w-[min(92vw,28rem)] sm:max-w-none` | 448px |
  | `md` (DEFAULT) | `w-[min(92vw,42rem)] sm:max-w-none` | 672px |
  | `lg` | `w-[min(92vw,56rem)] sm:max-w-none` | 896px |
  | `xl` | `w-[min(92vw,72rem)] sm:max-w-none` | 1152px |
  | `full` | `w-[min(95vw,90rem)] sm:max-w-none` | near-full, ultrawide-capped |

  Every emitted class carries `sm:max-w-none` alongside the `width` utility. This is load-bearing, not decoration: Spartan's `HlmDialogContent` host carries a base `sm:max-w-md` (448px) `max-width` cap. `width` and `max-width` are different CSS properties, so a bare `w-[min(...)]` utility does not override that cap — `twMerge` only drops the host's `sm:max-w-md` when a later `sm:max-w-*` utility is present in the merged class list. Without `sm:max-w-none`, every token except `sm` would silently render clipped at 448px (confirmed live in the browser). See `design.md` Decision §1b for the full root-cause writeup.

- Add a pure helper `getDialogWidthClass(token)` in a new `src/generator/domain/dialog-width.ts`, re-exported through the `property-filters` barrel so templates reach it as `it.filters.getDialogWidthClass(it.schema.front?.dialogWidth)`. The class map lives in the helper, NOT inlined in the `.eta`.
- Wire `dialog-frame.eta:55` to call the helper for the `w-[...]` segment; `max-h-[90vh]` and `overflow-y-auto` are unchanged.
- Extend the schema loader: validate the `dialogWidth` enum, default it to `md`, and strip it when equal to `md` before persisting.
- Add the `dialogWidth` enum to the companion `aurora-json-schema` `frontDefinition` (which is `additionalProperties: false`), bump the schema version/catalog, and add an example YAML.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `frontend-module-generator`: Adds a new requirement covering the `front.dialogWidth` schema attribute (tokens, default, strip semantics) and amends the existing shell-frame-partials requirement to lock the dialog-content width class to the resolved token instead of a hard-coded literal.

## Impact

- **Schema model**: `src/generator/domain/model.ts` gains a `DialogWidth` union type and a `dialogWidth?` field on the inline `front` object of `ModuleDefinitionSchema`.
- **Config**: `src/generator/domain/config.ts` gains a `DIALOG_WIDTH` token map next to `DETAIL_MODE`.
- **Loader**: `src/generator/domain/schema-loader.ts` — `validateFrontBlock` enforces the enum, `addDefaults` applies `md`, `stripDefaults` removes `md`.
- **Helper + barrel**: new `src/generator/domain/dialog-width.ts` (`getDialogWidthClass`) re-exported via `src/generator/domain/property-filters.ts`.
- **Template**: one edited line in `src/templates/codegen/partials/form/dialog-frame.eta`.
- **JSON schema (companion repo)**: `aurora-json-schema/aurora-2.0.json` `frontDefinition` gains the `dialogWidth` enum; `catalog.json` (stale at 1.2) gets a version bump; a new example YAML under `test/`.
- **Generated output**: The `md` default emits `w-[min(92vw,42rem)] sm:max-w-none`, replacing the buggy `sm:max-w-2xl` the template emits today. Regenerating an already-generated dialog module therefore **fixes the width-dancing bug** — this is the intended, desirable outcome of a regen, not a regression. There is **no forced manual sweep**: existing modules adopt the fix organically the next time they are regenerated for any reason; the diff produced IS the bug fix landing. (One module, `equipment`, already matches the `md` class because it was hand-patched in the consumer repo as an early preview of this change, so it alone sees zero diff.) Modules opt into a width other than `md` only by declaring `front.dialogWidth` in YAML and regenerating.
- **Tests**: new unit test for the pure helper; loader test extended for parse/default/strip; a new test asserting the emitted `dialog-frame.eta` width class per token (no such test exists today).
- **Documentation**: `CLAUDE.md` "Frontend module emission" gains a `dialogWidth` note.
