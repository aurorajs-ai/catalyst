## Context

Aurora-Catalyst generates Angular reactive forms whose `FormGroup` already carries `Validators.required` for any property where `nullable === false && type !== 'boolean'` (see `src/generator/domain/property-validators.ts:24`). However, the form templates do not surface that requiredness visually before submit — the user has to trigger validation to discover which fields are mandatory.

Today, every field partial under `src/templates/codegen/partials/fields/` and every relationship partial under `src/templates/codegen/partials/relationships/` emits its own `<label hlmLabel for="...">{{ t('...') }}</label>` independently. There is no shared label-emission helper, so any new rule (required marker, hint icon, tooltip) would otherwise have to be duplicated across ~15 templates.

This change introduces a centralized partial for label emission and applies the visual + ARIA semantics for required fields uniformly across all form widgets.

## Goals / Non-Goals

**Goals:**

- Communicate "required field" visually **before** submit, with a discreet marker that does not compete for attention with the field's label.
- Single source of truth for label emission — future changes (icon, tooltip, multi-language tweaks) require touching one partial only.
- Full screen-reader support: a sighted user sees `Nombre *`, a screen-reader user hears "Nombre, required" — never "Nombre, asterisk".
- Zero new runtime dependencies. No new ng-icons. No new Spartan primitives.
- Visual + validator rules stay in lockstep: same predicate (`property.nullable === false && property.type !== 'boolean'`).

**Non-Goals:**

- Marking _optional_ fields with a "(optional)" suffix (Gov.uk style). Considered and rejected — see Decisions §3.
- Using a Lucide icon (`lucideAsterisk`, `lucideDot`, etc.) for the marker. Considered and rejected — see Decisions §2.
- Per-aggregate or per-project configuration of the marker (e.g. YAML flag `front.requiredMark`). Out of scope; the marker is a hard-coded convention for now.
- Changing the validator emission rule. The visual rule MIRRORS the validator rule by reading the same predicate; no new logic in `property-validators.ts`.
- Touching `boolean-field.eta`. Booleans are exempt by design — `<hlm-switch>` always carries a value.

## Decisions

### 1. Single label-emission strategy across all form widgets

Every partial (except the disabled stub `grid-select-multiple-elements`) emits its `<label>` through the same centralized partial `src/templates/codegen/partials/form/field-label.eta`. The asterisk + ARIA rule applies uniformly:

- **Field partials** (`varchar`, `text`, `number`, `password`, `enum`, `date`) — replace inline `<label>` with `include('/partials/form/field-label', it)`. `boolean-field` is the only exception (booleans never carry a required marker).
- **Spartan-native relationship partials** (`select`, `multiple-select`) — same pattern, label goes through the partial.
- **Aurora wrapper relationship partials** (`search-select`, `multiple-search-select`, `async-search-select`, `async-multiple-search-select`, `grid-select-element`) — wrap the Aurora component inside `<hlm-field>` and emit the label via the partial BEFORE the wrapper element.

For the Aurora wrappers, the partial-emitted `<label for="<propCamel>">` connects to the internal focusable `<input>` via the wrapper's `[inputId]` input — see Decision §2.

**Why centralize across all partials:**

- **Single point of evolution.** Marker color, size, position, tooltip, hint icon — every cosmetic decision lives in ONE file. Across 13 active partials the divergence risk is real.
- **Mirrors existing structure.** The codebase already centralizes `partials/form/view-frame.eta` and `partials/form/dialog-frame.eta`; `field-label.eta` follows the same pattern.
- **Uniform UX.** Users see a consistent label + asterisk above every field, regardless of widget type. No "this field has a marker, that one has it inside the placeholder" inconsistency.

**Alternative considered:** inline the conditional snippet in each partial. Rejected because of divergence risk across 13 templates and the inevitable second iteration of this feature (tooltip, hint icon, etc.).

**Alternative considered (initial draft, rejected after design review):** keep Aurora wrappers without a label and concatenate `' *'` onto their `[placeholder]` when required. Rejected because:

1. Once a value is selected, the placeholder disappears — users lose the field identity entirely (the original UX defect that drove this change).
2. Placeholders fail WCAG 1.3.1 — they are not a valid label substitute.
3. The Family A/B split adds spec complexity without solving the underlying defect.

### 2. Aurora wrappers expose `[inputId]` so `<label for=>` connects to the real focusable element

`<au-search-select>`, `<au-multiple-search-select>`, `<au-async-search-select>`, `<au-async-multiple-search-select>`, and `<aurora-grid-select-element>` are extended (in the companion `aurora-catalyst` repo) with a single optional `inputId: input<string>('')` that is bound straight onto the internal `<hlm-combobox-input>` (or equivalent), which Spartan already designed to accept an external id via `[inputId]`.

The CLI partials emit `[inputId]="'<propCamel>'"` and `<label for="<propCamel>">` so click-on-label focuses the combobox input and screen readers associate label↔control via the native `for=` mechanism. No `aria-labelledby` shim is needed.

**Why a separate `inputId` input over the alternative "add a `[label]` input to the wrapper":**

- **Minimal coupling.** The wrapper exposes a seam (`inputId`) and lets each consumer decide how to render the label. The wrapper does NOT take a stance on label styling, i18n, asterisk presentation, or position.
- **Cheap on the wrapper side.** ~10 lines of code across 5 wrappers (one input + one `[inputId]="inputId()"` binding per file). Zero breaking changes — `inputId` defaults to empty, in which case Spartan continues to auto-generate one.
- **Reversible.** If a future Spartan release introduces `[label]` natively, the CLI removes the `<hlm-field>` wrapper and switches to `[label]="t(...)"`. No throw-away work.

**Dependency on `aurora-catalyst`:** this change ASSUMES the `inputId` input exists on the Aurora wrappers by the time consumers run `catalyst generate`. A separate PR/change in `aurora-catalyst` lands the `inputId` plumbing (10 lines). This change is CLI-only by user decision (see implementation log) — the CLI emits the binding unconditionally; if the wrapper does not yet support it, Angular logs a benign "unknown input" warning until the wrapper PR ships.

**Alternative considered:** ship the wrapper PR in this change too. Rejected by the user — they want the CLI change merged on its own pace and will regenerate against an updated wrapper later. Accepted.

### 2. Marker: ASCII asterisk styled with Tailwind, NOT a Lucide icon

The marker is `<span aria-hidden="true" class="text-muted-foreground/70 text-xs align-top ml-0.5">*</span>` — a literal ASCII `*` (U+002A) wrapped in a span for both CSS styling and ARIA isolation.

**Why over a Lucide icon (`lucideAsterisk`):**

- **Cost.** Each `<ng-icon>` requires an entry in the BC's icons aggregator (`<bc>-icons.providers.ts`) and a `provideIcons({ lucideAsterisk })` call in every form component. For 8 required fields in one module, that is 8 `<ng-icon>` instances per form. Asterisco textual: 0 bytes of JS, render gratis.
- **Determinism.** Text renders identically on every OS, every font, every assistive technology. SVG icons depend on the icon library's bundling and runtime.
- **The "sutile" goal is achievable with CSS.** `text-xs` (smaller than the label), `align-top` (raised, footnote-style), `text-muted-foreground/70` (lower contrast), `ml-0.5` (minimal spacing) — these knobs deliver visual subtlety without an SVG.

**Why ASCII `*` over Unicode alternatives (`∗` U+2217, `⁎` U+204E, `⋆` U+22C6):**

- Unicode "operator" asterisks render inconsistently across fonts and platforms (some fonts render `∗` identical to `*`, others noticeably different). For generated production code that runs on any OS with any system font, this is too fragile. ASCII `*` plus CSS gives the same visual result with no font dependency.

### 3. Required marker, NOT optional marker

We mark **required** fields with `*`, NOT optional fields with `(optional)`.

**Why over the Gov.uk "(optional)" pattern:**

- The convention is `*` for required. Spartan-ng, Material, shadcn, Bootstrap, Ant Design — every framework Aurora's users have touched marks required. Breaking the convention burdens the user with re-learning what should be automatic.
- The asymmetry argument ("if most fields are required, marking optional ones is less noisy") is real but secondary. In Aurora aggregates the required/optional ratio is property-dependent and not consistently skewed one way. Keeping a single convention beats adapting per aggregate.

### 4. ARIA: `aria-hidden` on the asterisk + `aria-required` on the underlying control

The asterisk span always carries `aria-hidden="true"` so assistive technologies never announce the literal character. The underlying form control receives `aria-required="true"` so screen readers announce "required" via ARIA semantics.

- Without `aria-hidden`, screen readers announce "Name asterisk" — a meaningless suffix.
- With only `aria-hidden` and no `aria-required`, screen readers announce "Name, editbox" with no requiredness signal.
- With both, screen readers announce "Name, required, editbox" — the correct semantic.

**Where `aria-required` goes per widget type:**

| Partial type | Element receiving `aria-required="true"` |
|---|---|
| `varchar-field`, `text-field`, `number-field`, `password-field` | native `<input>` / `<textarea>` |
| `date-field` | `<hlm-date-picker>` |
| `enum-field` (single) | `<hlm-select-trigger>` |
| `enum-field` (multi) | `<hlm-select-trigger>` inside `<hlm-select-multiple>` |
| `select` (relational) | `<hlm-select-trigger>` |
| `multiple-select` | `<hlm-select-trigger>` inside `<hlm-select-multiple>` |
| `search-select`, `multiple-search-select` | Aurora wrapper host (`<au-search-select>`, `<au-multiple-search-select>`) |
| `async-search-select`, `async-multiple-search-select` | Aurora wrapper host |
| `grid-select-element` | `<aurora-grid-select-element>` host |
| `grid-select-multiple-elements` | Stub partial — defensive no-op, NOT modified (unreachable from dispatch) |

For the Aurora wrappers, the host-level `aria-required` is intentionally declarative — propagation to the internal focusable `<input>` is the wrapper's responsibility (downstream change in `aurora-catalyst`, alongside the `inputId` plumbing).

### 5. Boolean exemption is explicit in the partial

The condition `property.nullable === false && property.type !== 'boolean'` lives inside `field-label.eta`. Even though `boolean-field.eta` will not call the partial in the normal flow (its label wraps the switch differently), keeping the predicate inside the partial means no caller can mistakenly mark a boolean if a future widget type collapses to the same partial.

## Risks / Trade-offs

- **Risk**: Hand-crafted edits in users' generated `.component.ts` files might already include their own label HTML in preservation regions or outside them. **Mitigation**: The label in each generated component lives **outside** the `AURORA:FORM-FIELDS-START/END` preservation region (the region wraps the field body, not the label). Regeneration will produce `.origin` files for affected components; `catalyst origin` flow handles the diff. Document in archive memo.

- **Risk**: A Spartan wrapper (`<hlm-select-trigger>`) might not forward `aria-required` to its rendered `<button>` element, leaving the ARIA attribute "stuck" on a wrapper without a focusable role. **Mitigation**: Out-of-scope here — we emit the declarative intent; verifying propagation in Spartan is a downstream a11y audit. Open question logged below.

- **Risk**: Visual designers may later request a non-Tailwind color for the marker (e.g. dimmed brand color). **Mitigation**: The color lives in ONE place (the partial). Single-line change.

- **Trade-off**: Adding `aria-required` indiscriminately to every required control is more permissive than the W3C-recommended minimal form (where the validator + `:invalid` pseudo-class can suffice for some patterns). We accept this; explicit beats implicit for screen-reader users, especially in dialog-mode forms where focus management is brittle.

- **Trade-off**: The marker is invariant across modes (view, dialog, tabbed). Users do not get a per-mode opt-out. Acceptable — uniformity is the point.

## Migration Plan

1. Land the partial + template changes. Snapshot tests update.
2. Existing consumers run `catalyst generate`; affected components produce `.origin` files. Document the asterisk + ARIA additions in the archive memo so users know what to expect on `catalyst origin diff`.
3. No rollback DB or wire-protocol concerns — change is template-only.

## Open Questions

- **Spartan ARIA propagation.** Does `<hlm-select-trigger aria-required="true">` actually forward the attribute to its inner `<button>`? Pending verification by DOM inspection on a generated form. If not, mirror the attribute on a nested element.
- **Aurora wrapper `[inputId]` propagation.** Confirm via DOM inspection that the new `[inputId]` input on the Aurora wrappers actually lands on the focusable `<input>` (Spartan's `<hlm-combobox-input>` already supports this; the wrapper just needs to forward it). Done as part of the separate `aurora-catalyst` PR.
- **Aurora wrapper `aria-required` propagation.** The CLI emits `aria-required="true"` on the wrapper host. The wrapper should also forward it (or its boolean equivalent via an input) to the internal `<input>`. Tracked alongside `inputId` in the `aurora-catalyst` PR.
- **Future per-project override.** Should we eventually expose `front.requiredMark: 'asterisk' | 'none'` in YAML for projects that want to suppress the marker entirely (e.g. internal admin tools with all-required forms)? Not now; revisit if requested.
