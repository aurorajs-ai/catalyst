## Context

Aurora-Catalyst emits a create/edit dialog when a module declares `front.detailMode: dialog`. The dialog markup lives in `src/templates/codegen/partials/form/dialog-frame.eta`. Today line 55 hard-codes:

```
class="max-h-[90vh] overflow-y-auto sm:max-w-2xl"
```

`sm:max-w-2xl` gives `hlm-dialog-content` no **definite** width — only a max-width applied to a shrink-to-fit portal panel. A CSS box with no definite width is content-driven, so the dialog resizes ("dances") as the user picks different `<hlm-select>` values and the widest child changes. This is the current, live bug: the template has never emitted a definite width. (An earlier exploration pass inspected `equipment-list.component.ts` in the consumer repo, which was hand-patched to `w-[min(92vw,42rem)] sm:max-w-none` as a one-off preview of the intended fix; that file is the ONLY one of the ~27 already-generated dialog modules that carries the fix today. The template itself, and every other generated module, still has `sm:max-w-2xl`.)

This change fixes the bug and adds per-module control in one move: it replaces `sm:max-w-2xl` with a definite, viewport-relative width formula (`min(92vw, cap)`), parameterized by a named token so every module can declare its own cap instead of sharing one magic literal. Any control offered must NOT allow a return to a content-driven width — hence named tokens, not raw CSS (Decision §2).

`front` is an inline optional object on `ModuleDefinitionSchema` (`src/generator/domain/model.ts:280-324`), sibling to `detailMode`, `displayField`, `embedSupport`, `gender`, `icons`. There is no `FrontConfig` named type. `DetailMode` is a bare string-literal union at `model.ts:51`. Constant token maps live in `config.ts` (`DETAIL_MODE` at `:457-460`). The schema loader (`schema-loader.ts`) validates `front.*` enums (`validateFrontBlock`), applies defaults (`addDefaults`), and strips defaults before persisting (`stripDefaults`). Pure template helpers are re-exported through the `property-filters` barrel and reach templates as `it.filters.<name>` because the template engine spreads the `filters` namespace into the context.

## Goals / Non-Goals

**Goals:**

- Per-module, YAML-declarable dialog width via `front.dialogWidth`.
- Every emitted width is **definite + responsive** — bounded by a viewport formula so it never becomes content-driven again.
- Users declare **intent** (a size name), not CSS. No path to reintroduce the dance.
- The `md` default emits `w-[min(92vw,42rem)] sm:max-w-none`, replacing today's buggy `sm:max-w-2xl`. Regenerating an existing dialog module therefore fixes the dance — the intended outcome, not a side effect to avoid. No forced manual sweep is needed: modules pick up the fix the next time they are regenerated for any reason.
- The class map is a single pure helper — testable in isolation, no logic in the `.eta`.

**Non-Goals:**

- Raw-CSS or arbitrary-value widths (`front.dialogWidth: '55%'`, `'700px'`). Rejected — see Decisions §2.
- Configurable dialog **height** or `max-h`. Out of scope; `max-h-[90vh]` stays hard-coded.
- Applying `dialogWidth` in `view` mode. `view` mode has no dialog; the attribute is inert there (documented, not enforced at runtime — see Decisions §5).
- A responsive per-breakpoint width scale (`sm:` / `md:` / `lg:` Tailwind prefixes). The `min(92vw, cap)` formula already delivers responsiveness with one value.
- Forcing a regen of the 27 existing dialog modules. No sweep is added by this change; each module fixes itself (`sm:max-w-2xl` → `w-[min(92vw,42rem)] sm:max-w-none`) the next time it is regenerated for any reason.

## Decisions

### 1. Named tokens mapped to a `min(92vw, cap)` formula

Five tokens, each mapped to a Tailwind arbitrary-value width class:

| Token | Emitted class | Cap (px) |
| --- | --- | --- |
| `sm` | `w-[min(92vw,28rem)] sm:max-w-none` | 448 |
| `md` (DEFAULT) | `w-[min(92vw,42rem)] sm:max-w-none` | 672 |
| `lg` | `w-[min(92vw,56rem)] sm:max-w-none` | 896 |
| `xl` | `w-[min(92vw,72rem)] sm:max-w-none` | 1152 |
| `full` | `w-[min(95vw,90rem)] sm:max-w-none` | 1440 |

The `min(92vw, <cap>)` construction is the crux: `92vw` keeps the dialog inside the viewport on small screens (responsive), and the `<cap>` is a definite upper bound. Because BOTH operands are viewport- or absolute-defined (never `auto`, never content-derived), the resulting width is always definite — the property that kills the dance. `md` is the DEFAULT token — it is what every dialog module gets unless it opts into a different size — and its class, `w-[min(92vw,42rem)] sm:max-w-none`, replaces today's `sm:max-w-2xl` literal, not a preexisting `w-[...]` literal (see Context above).

The token→class mapping is a pure function `getDialogWidthClass(token: DialogWidth): string` in `src/generator/domain/dialog-width.ts`, backed by a `DIALOG_WIDTH` const map in `config.ts` (mirroring `DETAIL_MODE`). The `.eta` calls the helper; it never carries the class strings. This keeps the map in one testable place and off the whitespace-sensitive template.

### 1b. `sm:max-w-none` is REQUIRED alongside the width class — the load-bearing detail this design originally missed

Live browser verification (viewport 1920px) found that the token classes above, taken alone, do NOT render at their intended width: `getDialogWidthClass` was shipped emitting only `w-[min(92vw,<cap>)]`, and every token except `sm` rendered clipped at 448px regardless of the applied `width`.

**Root cause:** Spartan's `HlmDialogContent` (consuming monorepo's `libs/ui/dialog`) host carries a BASE class `sm:max-w-md` (`max-width: 28rem` = 448px). `width` and `max-width` are different CSS properties — a `w-[min(...)]` utility does not override `max-width`. The template's OLD literal, `sm:max-w-2xl`, happened to override that cap because it targets the SAME property and breakpoint namespace as the host's `sm:max-w-md`; `twMerge` drops the earlier `sm:max-w-*` utility in favor of the later one in the merged class list. Once `sm:max-w-2xl` was replaced by a `width` utility, nothing in the merged class list still targeted `max-width`, so the host's `sm:max-w-md` silently won — capping every token's `width` at 448px, coincidentally matching `sm`'s intended value and masking the defect for that one token.

**Fix:** `getDialogWidthClass` appends `sm:max-w-none` to every token's width class (constant across tokens). `twMerge` then drops the host's `sm:max-w-md` in favor of `sm:max-w-none`, so `max-width` no longer constrains the box and the `width` utility takes full effect. Verified live: with `sm:max-w-none` present, `computedMaxWidth` becomes `none` and `computedWidth` matches the intended token (e.g. 672px for `md`), stable across content changes — the dance stays dead AND the width is no longer silently capped.

**Test limitation:** the unit/emission tests assert the emitted CLASS STRING, not the rendered computed style — `twMerge`'s actual conflict resolution against Spartan's real host classes requires a DOM/browser and was verified manually, not by these tests. A passing string assertion proves the correct class is emitted; it does not by itself prove the correct width renders.

**Why named tokens over raw values:** a token is an intent (`lg` = "this is a wide form"), decoupled from the pixel math. If we later re-tune caps (e.g. bump `xl` to 80rem), every module tracks the change with no YAML edit. Raw values would freeze the pixel decision into each schema and, worse, let a user write a content-driven width and bring the dance back.

### 2. Reject raw-CSS / arbitrary-value widths

`front.dialogWidth: '700px'` or `'60%'` is rejected. A percentage against a shrink-to-fit portal panel is exactly the content-driven trap the change exists to close; an unconstrained `px` value breaks the small-screen `92vw` guard. The enum is the guard rail. If a project genuinely needs a width outside the five tokens, that is a schema-gap conversation (add a token), not a per-module escape hatch.

### 3. `full` carries an ultrawide cap of `90rem` — RESOLVED (open question)

**Decision: yes, `full` is capped.** `full` emits `w-[min(95vw,90rem)] sm:max-w-none`, NOT a bare `w-[95vw]`.

A bare `w-[95vw]` on a 3840px ultrawide monitor produces a ~3648px dialog — a single-column form stretched across a metre of glass, with input fields kilometres from their labels. That is a worse UX than a too-narrow dialog. Capping at `90rem` (1440px at the default 16px root) keeps `full` genuinely full on laptops and normal desktops (where `95vw < 90rem`, so `95vw` wins) while bounding it on ultrawide displays (where `90rem < 95vw`, so the cap wins). `95vw` (vs `92vw` for the other tokens) is intentional: `full` should hug the edges more tightly than the bounded sizes, signalling "as wide as sensible".

**Cap value: `90rem` (1440px).** Rationale: 1440px is the widest common design-target desktop width; a form wider than that stops being a form and becomes a layout. This keeps `full` on the same `min(92vw|95vw, cap)` shape as every other token, so the "always definite" invariant holds uniformly — there is no special-case bare-viewport token that could behave differently.

### 4. Loader: validate → default → strip, mirroring `detailMode`

- `validateFrontBlock` (`schema-loader.ts:98-118`): add an enum check for `dialogWidth` against the five tokens, alongside the existing `detailMode` enum check at `:109`. An unknown token is a load-time error.
- `addDefaults` (`:137-155`): set `dialogWidth ?? 'md'` next to the existing `detailMode` default at `:149`/`:152`.
- `stripDefaults` (`:174-215`): strip `dialogWidth` when it equals `md` before persisting (in the `:199-212` block), so round-tripped schemas stay minimal and a `md` module never shows a redundant attribute.

### 5. `dialogWidth` is inert in `view` mode — documented, not enforced

`dialogWidth` only affects `dialog-frame.eta`, which is emitted solely in `detailMode: dialog`. In `view` mode the attribute is simply never read. We do NOT add a loader error for "`dialogWidth` set while `detailMode: view`" — it is harmless, and a hard error would be an annoyance for someone toggling `detailMode` back and forth during design. The inertness is documented in the spec and `CLAUDE.md`.

### 6. Companion JSON-schema change is in-scope for tasks, out-of-scope for this repo's code

`aurora-json-schema/aurora-2.0.json` `frontDefinition` is `additionalProperties: false`, so `dialogWidth` MUST be added explicitly or a schema-aware editor will flag valid YAML as invalid. The delta and tasks cover it, but the edit lands in the companion repo. `catalog.json` is stale (tops out at 1.2); the version bump + publish follow the SchemaStore convention documented in `references/schema-versioning.md`. This is tracked as a distinct task group, not folded into the CLI code tasks.

## Risks / Trade-offs

- **Risk**: A consumer hand-edited the `w-[...]`/`sm:max-w-2xl` class in a generated dialog list component. **Mitigation**: on regen the `.origin` flow surfaces the diff; the consumer reconciles via `catalyst origin diff`. The one existing hand-patch (`equipment`, already at the `md` class) sees zero diff; every other module sees the dance-fix diff land.
- **Risk**: JSON-schema drift — the CLI accepts `dialogWidth` before `aurora-2.0.json` publishes it, so editors briefly flag valid YAML. **Mitigation**: land the companion JSON-schema PR in the same rollout; note it in the archive memo.
- **Trade-off**: Five discrete tokens instead of a continuous scale. Accepted — discreteness is the guard rail; a continuous knob is exactly what lets the dance back in.
- **Trade-off**: `full` is capped, so a user who truly wants edge-to-edge on ultrawide cannot get it. Accepted — the capped behaviour is the better default; an uncapped token would be a footgun.

## Open Questions

_None._ The `full`-cap question is resolved in Decisions §3 (capped at `90rem`).
