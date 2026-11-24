## Context

`@aurora/components/color-picker` (`au-color-picker`) already exists, is standalone, brings its own icons, and is Signal Forms-native: it exposes `value = model<string | null>(null)` and satisfies `FormValueControl<string | null>`, so it binds with `[formField]` exactly like `au-date-picker`. What is missing is the path from schema to component.

The widget vocabulary lives in three layers, each its own repository:

1. **`aurora-json-schema/aurora-1.4.json`** — `#/definitions/widgetDefinition/properties/type` is a **closed enum** (9 values today). It validates `*.aurora.yaml` and drives editor autocomplete.
2. **`aurora-catalyst-cli/src/generator/domain/widget-type.ts`** — the `WidgetType` const ("const-as-type"): the runtime token AND the inferred union. Injected into every template as `it.widgetType` via `handler-utils.ts`. This is the source of truth the templates branch on.
3. **`aurora-catalyst-cli` `.eta` templates** — `form-body.eta`'s `dispatchField()` routes each field to a partial; the form-component template (`__module_name__-form.component.ts.eta`) collects imports in an inline preamble.

Today's dispatch is split: relationship widgets route by `widget.type`; scalar widgets (date, dateTime, boolean, enum, …) route by `property.type`. `color-picker` is the first **scalar** widget routed by `widget.type`. The closest existing analog is `date-field.eta` — a non-relational, non-primitive field that emits a self-contained `@aurora` component bound with `[formField]`.

## Goals / Non-Goals

**Goals:**
- A scalar `varchar`/`char` property can declare `widget: { type: color-picker }` and the front-module generator emits `<au-color-picker [formField]="signalForm.<field>">`.
- The change is purely additive across the three layers; no existing widget, field, or module changes behavior.
- Apply the widget to `blueprint/hub/app.aurora.yaml` `color` and regenerate `hub/app`.

**Non-Goals:**
- No change to the `au-color-picker` component itself (already production-ready).
- No color rendering in the **data-table cell** or **detail read view** — this change covers the **form input** only. (Possible follow-up, out of scope here.)
- No backport of the enum to older schema versions (`aurora-1.3.json` and earlier); only the latest published `aurora-1.4.json` is edited.
- No new dispatch mechanism — we extend the existing `dispatchField()` switch.

## Decisions

### D1 — Route the scalar color-picker by `widget.type`, mirroring `date-field`

The `dispatchField()` switch already checks `widget.type` first (for relationship widgets) and falls back to `property.type`. We add one branch: `if (widgetType === it.widgetType.COLOR_PICKER) return include('/partials/fields/color-picker-field', …)`, placed alongside the existing `widget.type` branches and **before** the `property.type` fallback. The new partial `color-picker-field.eta` is a near-verbatim copy of `date-field.eta`:

```eta
<hlm-field class="<%= it.colSpan %>">
  <%~ include('/partials/form/field-label', it) %>
  <au-color-picker
    inputId="<%= it.propCamel %>"
    [formField]="signalForm.<%= it.propCamel %>"
  />
  <%~ include('/partials/form/field-errors', it) %>
</hlm-field>
```

*Alternative considered:* a generic "scalar widget registry" abstraction so future scalar widgets are data-driven. **Rejected** — YAGNI for a single widget; it would be a larger architectural change. We mirror the proven `date-field` pattern and keep the door open for a future refactor if a third scalar widget appears.

### D2 — `color-picker` is NOT a relational type

It is not added to `RELATIONAL_TYPES`; it needs no `Options` input and no `relationship` block. The `renderedFields` filter already includes a bare `varchar` (non-ID, non-relational), so no change to field-collection logic is required. The component receives only `inputId` and `[formField]`.

### D3 — Import wiring gated by a per-field predicate

In the form-component template preamble, add `const hasColorPickerField = renderedFields.some(p => p.widget?.type === it.widgetType.COLOR_PICKER);` and, guarded by it, push `'ColorPickerImports'` to both `auroraImports` (drives `import { … } from '@aurora'`) and `componentImports` (the `@Component.imports` array). This mirrors how `hasDateField` drives `DatePicker`. Gating per field guarantees the "no color-picker field → form untouched" scenario and keeps existing modules byte-stable.

### D4 — Edit `aurora-1.4.json` enum only

`color-picker` is appended to the `widgetDefinition.type` enum in `aurora-1.4.json` (the latest published version, per the user). Keeping the enum closed preserves validation strength (unknown widgets still rejected). Older versions are frozen; modules on older schema versions don't get the widget until they bump — acceptable, the consumer uses 1.4.

### D5 — Test strategy and runner (TDD on the generator)

The hand-written logic lives in `aurora-catalyst-cli` (the const + templates). TDD is active: write the failing test first, see it fail, then implement.

- **Runner:** `pnpm --filter @aurorajs.dev/catalyst-cli test` (scoped to the CLI package; confirm the exact package name and existing test harness before writing — match the repo's current generator/template test style).
- **What to test:** (a) `WidgetType.COLOR_PICKER === 'color-picker'`; (b) a generator/template-render test feeding a fixture module with a `color-picker` varchar field asserts the rendered form HTML contains `<au-color-picker` + `[formField]="signalForm.<field>"`, and the rendered `*-form.component.ts` imports `ColorPickerImports` from `@aurora`; (c) a negative test: a fixture without a color-picker field renders neither the import nor the element.
- The schema enum (`aurora-1.4.json`) and the consumer YAML/regen are config/data, not hand-written logic — verified by schema validation and the regen output, not unit tests.

### D6 — Cross-repo ordering

The three repos must change in dependency order: schema enum → CLI (const + templates) → consumer (YAML + regen). The CLI consumes the widget token; the consumer consumes the new CLI. If the consumer uses the published CLI, the CLI change must be linked/built locally before the regen step (note for apply: prefer `link:` over a stale `dist`, per the project's core-back lesson).

## Risks / Trade-offs

- **[Generated form `.origin` on regen]** → The `hub/app` form regen may produce `.origin` files if the on-disk form diverged from the last skeleton hash. Mitigation: follow the `catalyst-cli` reconciliation workflow (`catalyst origin list/diff/accept`), adopt template improvements, preserve genuine customizations. HR-CODEGEN-001 COMPLY.
- **[First scalar widget routed by `widget.type`]** → mixes the two dispatch criteria more visibly. Mitigation: it already coexists in `dispatchField`; documented in D1. A future generic scalar-widget registry can absorb it.
- **[CLI not linked during regen]** → regen would run the old generator and silently not emit the widget. Mitigation: D6 — build/link the CLI locally before the consumer regen; verify the rendered output contains `<au-color-picker>`.
- **[Schema vs generator drift]** → if the enum is edited but `WidgetType` is not (or vice versa), YAML validates but nothing renders, or renders but fails validation. Mitigation: both edits are in the same change, sequenced in tasks; the negative-path spec scenario guards it.

## Migration Plan

Additive, no data migration. Rollback = revert the enum entry, the `WidgetType` member, the new partial, the `form-body`/form-component template edits, and the `blueprint/hub/app.aurora.yaml` widget line, then regenerate. No runtime/state impact.

## Open Questions

- Exact CLI package name and test-harness convention for the generator/template tests (resolve by reading `aurora-catalyst-cli/package.json` + existing tests during apply; does not block design).
