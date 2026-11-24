## Context

The `add-front-display-field` change (archived `2026-05-06`) introduced two parallel attributes on aggregate schemas:

- `front.displayField`: bare property identifier, default `'name'`. Consumed by the list-component delete confirmation toast and by the FK column auto-include accessor.
- `front.templateDisplayField`: optional `{placeholder}` interpolation template (e.g. `'{code} - {name}'`). Implemented in `getTemplateDisplayFieldExpr()` and exhaustively tested.

Audit (`rg -n 'getTemplateDisplayFieldExpr' src -g '!*.test.ts'`) confirms `getTemplateDisplayFieldExpr` is exported and re-exported via `property-filters.ts` but **never invoked from any `.eta` template or handler**. It is dead production code preserved by tests alone. The umbrella archive memo at `openspec/changes/archive/2026-05-07-pivot-and-displayfield-emission-strategy/archive-memo.md:48` already flags this: "Composite display rendering in Angular bindings (the `templateDisplayField` schema attribute) is registered but the codegen ignores it for v1."

The simplest justification for keeping two attributes — disambiguation between an identifier and a template — does not hold: a bare JS identifier never contains `{` or `}`, so a template can be detected unambiguously by the presence of a `{<identifier>}` placeholder. One attribute carrying both shapes is information-equivalent to the current pair.

The catalyst monorepo (`blueprint/**/*.aurora.yaml`) declares zero usages of `templateDisplayField` today, so the breakage surface is zero. Acting now — before the first composite-label aggregate appears and lock-in begins — costs ~10 small edits and converts dead code into a live, single-attribute API.

## Goals / Non-Goals

**Goals:**
- Collapse `front.displayField` + `front.templateDisplayField` into a single `front.displayField` attribute that accepts either a bare identifier or a `{placeholder}` template.
- Activate the template-mode emission path so that the moment a real composite-label aggregate appears, the codegen produces `${row.code} - ${row.name}` without further schema work.
- Preserve byte-equivalent output for every current aggregate (zero regen diff post-change for `aurora-catalyst`).
- Reduce the schema's surface area: one attribute, one mental model.

**Non-Goals:**
- Renaming or relocating `front.displayField` (stays at `front.displayField`).
- Changing how cross-schema resolution loads target schemas (`getTargetDisplayField` keeps the same loader contract).
- Introducing new placeholder grammar features (escaping, nested fields like `{user.email}`, default fallbacks). The existing grammar — `{<JS-identifier>}`, anything else literal — carries forward unchanged.
- Adding runtime validation. TypeScript still catches missing properties at `tsc -p tsconfig.app.json`; we do not add a separate validation pass.
- Migrating any existing schema (none use `templateDisplayField`).

## Decisions

### Decision 1: Auto-detect template mode by presence of `{<identifier>}` placeholders

Single attribute `front.displayField: string`. The codegen distinguishes modes at emit time:

- **Identifier mode**: value matches `/^[a-zA-Z_$][a-zA-Z0-9_$]*$/` → treat as bare property name (existing semantics of `displayField`).
- **Template mode**: value contains at least one `{<identifier>}` placeholder → treat as interpolation template (existing semantics of `templateDisplayField`).
- **Pathological input** (e.g. `'{not.a.field}'`, `'{}'`, `'literal text'`): degrades gracefully. Following the existing `templateDisplayField` grammar, non-matching segments emit verbatim. If the entire value is literal with no placeholders AND not a bare identifier, we treat it as template mode and emit it verbatim — the developer sees a useless string in the UI and fixes it in YAML. We do NOT throw at codegen; the existing pattern is "TS catches missing properties at compile time; no separate validation pass" and we preserve it.

**Why not a discriminator field (`displayFieldMode: 'identifier' | 'template'`)?** Adds one knob users must remember and learn. The presence of `{` is a perfect, zero-cost discriminator.

**Why not allow only template mode and require `{name}` for the simple case?** Forcing `{name}` on every aggregate that lacks an explicit `displayField` is gratuitous churn. ~95% of aggregates use the bare-identifier shape; the schema should optimize for that.

### Decision 2: Unified helper API

Replace the existing pair of helpers with a single function whose **return type narrows** based on input shape, preserving compile-time safety at call sites:

```ts
// src/generator/domain/display-field.ts (new shape)

/** Resolve the display ref for an aggregate, classifying it as identifier or template. */
export type DisplayFieldRef =
  | { kind: 'identifier'; field: string }       // 'name' | 'email' | …
  | { kind: 'template'; template: string };     // '{code} - {name}'

export const getDisplayField = (schema: ModuleDefinitionSchema): DisplayFieldRef;

/** Compose a JS template-string fragment for the display label, given a row reference. */
export const getDisplayFieldExpr = (
  schema: ModuleDefinitionSchema,
  rowExpr: string,
): string;
```

- `getDisplayField()` returns the discriminated union. Call sites that need ONLY the bare property name (FK accessor-key emission, delete-toast `.<field>` access) MUST narrow on `kind === 'identifier'`; if they encounter `kind === 'template'`, they fall through to a documented behavior (Decision 4).
- `getDisplayFieldExpr()` is the high-level helper that always produces a JS template-string fragment (`${row.code} - ${row.name}` or `${row.name}`), regardless of mode. New consumers SHOULD prefer this helper.

This keeps two helpers but with clearer roles: one returns the **classification + raw value**, the other returns the **emission-ready expression**. Both replace the prior pair `getDisplayFieldRef` + `getTemplateDisplayFieldExpr` 1:1.

### Decision 3: Default behavior preserved

When `front.displayField` is unset, the helper returns `{ kind: 'identifier', field: 'name' }` — byte-equivalent to today's `getDisplayFieldRef` default. Aggregates without a `name` property and no explicit `displayField` continue to produce code that fails at `tsc -p tsconfig.app.json`. This is the same trade-off accepted in the prior change (no separate validation pass).

### Decision 4: FK accessor-key emission for template-mode targets

`__module_name__.columns.ts.eta` emits `accessorKey: '<rel>.<targetDisplayField>'` for FK columns. This requires a **single property name**, not a template. When the target aggregate uses template mode, there is no single field to emit.

Resolution: when the target's `displayField` is in template mode, `getTargetDisplayField()` returns the **first identifier** found in the template (e.g. `'{code} - {name}'` → `'code'`). The accessorKey becomes `'<rel>.code'`. The column header label and cell rendering remain the developer's responsibility; `templateDisplayField` was already explicitly out of scope for FK column rendering in the prior change ("FK column header rendering (when no `templateDisplayField` is declared)" — see archived spec line 2145).

This is a deliberate degradation: composite labels were never meant to drive FK accessors. The first-identifier rule is documented in the spec and emitted in a comment when the codegen falls back to it, so a downstream maintainer can spot the heuristic.

**Alternative considered**: emit a synthetic computed column that joins the template fields. Rejected: complicates `<mod>.columns.ts` enormously for a feature with zero current consumers. We can revisit when a real use case appears.

### Decision 5: Migration is YAML find/replace, not codegen-driven

Today: zero `templateDisplayField` usages in `blueprint/`. Future hypothetical migration: one-line per occurrence (`templateDisplayField: 'X'` → `displayField: 'X'`, removing the original `displayField` if redundant). No `aurora` CLI subcommand is added for this; it is a documentation note in the archive memo.

## Risks / Trade-offs

- **[Risk]** A user pastes a value with stray `{` characters intending literal text. The auto-detection misclassifies it as a template, runs through the placeholder regex, and emits literal output (graceful degrade per Decision 1). → **Mitigation**: spec explicitly documents "anything not matching `{<JS-identifier>}` is emitted verbatim" — same as today's `templateDisplayField` grammar. The existing test cases for `'{not.a.field}'`, `'{}'`, `'{123invalid}'` carry forward unchanged under the unified helper.

- **[Risk]** A future consumer needs the bare property name for emission (e.g. a hypothetical `where: { <field>: ILIKE … }` filter generator) and the schema declares template mode. → **Mitigation**: the `kind: 'template'` branch fails compile-time for any narrow that requires `'identifier'`. Authors must either provide a non-template `displayField` or accept the first-identifier fallback (per Decision 4 in the FK case).

- **[Risk]** Tests for `getTemplateDisplayFieldExpr` exhaustively cover edge cases (literal text, `{}`, `{not.a.field}`, repeated identifiers); collapsing into one helper risks dropping coverage. → **Mitigation**: tasks.md mandates that every existing test case in `display-field.test.ts` is preserved as a `getDisplayFieldExpr` case, just re-keyed from `templateDisplayField` to `displayField`.

- **[Trade-off]** Two-attribute schema is more "explicit" (you see at-a-glance which mode an aggregate uses). One-attribute is more **compact** and forces fewer concepts on the YAML reader. The dead-code status of `templateDisplayField` tips the balance: its presence is a worse cognitive cost than auto-detection. The composite-label scenario remains addressable with one extra YAML character (`{`).

- **[Trade-off]** Removing a documented schema attribute is a breaking change for downstream consumers of `aurora-catalyst-cli` outside this monorepo. Surface is unknown, but given templateDisplayField was never wired to a template, no `blueprint` schema in any consumer can depend on its emission. The breakage is theoretical only.

## Migration Plan

1. **Implementation order** (small change, single PR):
   - Update `ModuleDefinitionSchema` in `src/generator/domain/model.ts` (drop `templateDisplayField`, document expanded `displayField`).
   - Rewrite `src/generator/domain/display-field.ts` with the unified API.
   - Update `src/generator/domain/cross-schema-resolver.ts::getTargetDisplayField` to handle template-mode fallback (Decision 4).
   - Update `src/generator/domain/property-filters.ts` re-exports.
   - Update consuming `.eta` templates to call the unified helper (output should be byte-equivalent for all current aggregates).
   - Rewrite `test/generator/domain/display-field.test.ts` against the unified API (every old case preserved).
   - Update `openspec/specs/frontend-module-generator/spec.md` via the delta in `specs/frontend-module-generator/spec.md` of this change.

2. **Smoke verification**:
   - `pnpm test` passes.
   - Run codegen against `aurora-catalyst` repo (`pnpm exec catalyst gen`) and confirm `git diff` is empty.

3. **Rollback**: revert the PR. Schema is additive-equivalent: aggregates that adopted the new template syntax via `displayField: '{code} - {name}'` would need a one-line revert to `templateDisplayField: …`, but no consumer is doing that yet.

## Open Questions

(none — every decision has a chosen path)
