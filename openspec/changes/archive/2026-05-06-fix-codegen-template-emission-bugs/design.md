## Context

Four template bugs surfaced when the user regenerated `account`, `permission-role`, `role-account`, and `role` modules in `aurora-catalyst`. The errors are produced by Angular's template compiler (`ng build`) and TypeScript's strict mode:

| Class | Diagnostic | Root cause | Files emitted from |
|---|---|---|---|
| 1 | NG8113 (warning) | `NgIcon` imported but template body does not reference `<ng-icon>` | `detail.component.ts.eta` lines 113, 192 (unconditional emit) |
| 2 | NG8001 + NG8002 (errors) | Element name `<aurora-grid-select-multiple-elements>` does not match the runtime selector `au-grid-select-multiple-elements` | `partials/relationships/grid-select-multiple-elements.eta:9` |
| 3 | TS2304 / TS2552 (errors) | `IamTenant`, `IamPermission` referenced in `dataResolved` type but not imported when `detailMode === 'view'` | `list.component.ts.eta` import gate uses `dialogNeedsRelational` instead of `hasRelational` |
| 4 | TS4111 (error) | `signalForm.controls.permissionIds.value` fails because `controls` is `{ [key: string]: AbstractControl }` (untyped FormGroup) | `partials/relationships/grid-select-multiple-elements.eta:11, 16` |

Bug 2 is also a UX regression: `<aurora-grid-select-multiple-elements>` matches no Angular component, so the input field never renders. Users cannot pick permissions for a role from the form.

Bugs 1, 2, 4 live in templates this migration's predecessor (`migrate-list-template-to-paginated-data-table`) did not touch. Bug 3 lived latent in the previous list template; the new template inherited it byte-for-byte. None were introduced by the predecessor.

The runtime is the source of truth for selectors. `au-grid-select-multiple-elements` is the new Spartan-migrated selector. Its sibling `aurora-grid-select-element` (for the single-pick variant) still uses the legacy `aurora-` prefix. That inconsistency lives in the runtime repo and is out of scope for this change.

## Goals / Non-Goals

**Goals:**

- Make `ng build` and `tsc --noEmit` pass cleanly for any module regenerated after this change, regardless of `detailMode` and regardless of whether the module declares relational widgets.
- Restore the runtime UX of `grid-select-multiple-elements` (currently broken — element does not bind).
- Eliminate the cosmetic NG8113 warning emitted by every pivot or icon-less module's detail component.

**Non-Goals:**

- Resolve the pivot aggregate emission strategy (Class 5). Pivots without `id`/`name` will still fail to compile after this change. That deserves its own design discussion (`/opsx:propose` follow-up).
- Resolve aggregates without a `name` field (e.g. `account`). Same scope deferral — needs `front.displayField` schema or per-template fallback.
- Refactor the runtime selector for `grid-select-element` from `aurora-` to `au-`. That is a runtime change in `aurora-catalyst`, not a CLI template change.
- Change the FormBuilder typing convention (untyped vs typed FormGroup). Bracket access is the minimal fix; a typed FormGroup is a larger refactor.

## Decisions

### Decision 1 — `detail.eta`: gate `NgIcon` on `moduleIcon`

The `importsArray` entry for `@ng-icons/core` and the `componentImports` push for `NgIcon` are wrapped in `if (moduleIcon) { ... }`. The `provideIcons({...})` provider is already conditional and stays.

**Why over alternative (suppress NG8113 globally):** the warning is correct — the import is dead code. Suppressing the linter would mask the real bug and ratchet up other genuine cases. The conditional gate is a 4-line change and matches the existing `if (moduleIcon)` already in the template at line 217 (`provideIcons`).

### Decision 2 — `grid-select-multiple-elements`: defer to SPEC-19 (NOT a selector swap)

**Original plan (rejected after preflight):** change `<aurora-grid-select-multiple-elements>` to `<au-grid-select-multiple-elements>` in the partial.

**Why rejected:** the runtime component (`@aurora/components/grid-select-multiple-elements/grid-select-multiple-elements.component.ts`) is the SPEC-10 manager pattern — not the simple `[value]/[options]/[columns]` selector the partial assumed. Required inputs are `linkedColumns` + `candidatesColumns`. The component emits `(linkRequested)` / `(unlinkRequested)` instead of `(valueChange)`. The orchestrator that drives it is `useRelationshipPivot<TLinked, TCandidate, TPivot>`, instantiated in a shell, not in the form leaf. A 1-line selector swap would still leave the component bound with the wrong API (NG8002 on every input, NG8008 on missing required inputs). The proper fix is a full rewrite (orchestrator + shell wiring + pivot mutations) — that's SPEC-19 territory.

**Decision (final):** defer the widget. The codegen filters `widget.type === 'grid-select-multiple-elements'` out of `form-body.eta::isRenderableField` (analogous to `grid-elements-manager`), reduces the partial to a stub HTML comment, and hard-codes `hasGridSelectMultipleField = false` in the form templates so the orphan `GridSelectMultipleElementsComponent` import is dropped. Schemas may still declare the widget — the field simply has no UI in the generated form. SPEC-19 will replace this stub with the manager-pattern emission.

**Why over alternative (best-effort partial rewrite within this change):** the manager pattern requires shell-level orchestration with pivot membership operations and dual-table state events. That's not a "fix" — it's a feature. Conflating it with this surgical change would balloon scope 5x and entangle with Class 5 (pivot aggregates as first-class). Deferring keeps the change honest and unblocks the build.

### Decision 3 — `list.eta`: gate target-aggregate-type imports on `hasRelational`, not `dialogNeedsRelational`

The `if (dialogNeedsRelational) { ... }` block in `list.component.ts.eta` adds target aggregate types (`type Iam<TargetPascal>`) to the `aurora.types` import. The check is overly narrow: when `detailMode === 'view'` and the module has relational widgets (e.g., `account` with `tenantOptions`), the `dataResolved` type emits `tenantOptions: IamTenant[]` but `IamTenant` is not imported.

The fix: relax the gate. Target type imports run whenever `hasRelational`. The grid-columns and async-search-list-config imports stay gated on their own conditions (which already require `hasRelational`).

**Implementation detail:** the existing block already iterates `relMeta` and de-dupes types. Just rename the outer `if` from `dialogNeedsRelational` to `hasRelational` for the type-import sub-block; the columns and async sub-blocks keep their finer conditions inside.

**Why over alternative (split aggregate-type imports out completely):** the existing structure is fine; only the outer gate is wrong. Minimal diff.

### Decision 4 — `grid-select-element.eta`: bracket access for form controls

Per Decision 2, `grid-select-multiple-elements.eta` is now a stub — bracket access in the stub is irrelevant. The bracket-access fix is therefore scoped to `grid-select-element.eta` only.

`grid-select-element.eta` (lines 13, 18) changes from dotted access:

```html
[value]="signalForm.controls.<%= it.propCamel %>.value [?? []]"
…
(valueChange)="signalForm.controls.<%= it.propCamel %>.setValue($event); signalForm.markAsDirty()"
```

to bracket access:

```html
[value]="signalForm.controls['<%= it.propCamel %>'].value [?? []]"
…
(valueChange)="signalForm.controls['<%= it.propCamel %>'].setValue($event); signalForm.markAsDirty()"
```

**Why over alternative (typed FormGroup):** typing the FormGroup with a strict interface would let dotted access work, but it requires changing how `form.component.ts.eta` declares `signalForm` (currently `FormGroup` from `@angular/forms`). That refactor would propagate to every relationship partial, every primitive form-field partial, and every preserved AURORA:FORM-FIELDS region body the user has hand-edited. Way too big for this surgical change. Bracket access is identical at runtime, satisfies TS4111, and is local to two partials.

**Why does the dotted version compile for the other partials (e.g. `select.eta`)?** Because they use `formControlName="<prop>"` directive binding instead of accessing `signalForm.controls.<prop>` programmatically. The two grid-select partials use programmatic access because they consume the value as `[value]` input, not as a directive.

**Scope correction:** preflight discovered `grid-select-element.eta` (single-pick sibling) has the SAME dotted-access pattern as the multi variant — TS4111 latent, never surfaced because no canary module currently uses `widget.type: 'grid-select-element'`. Fix it preventively in this change rather than leaving a known bug for the next module that picks `grid-select-element`.

### Decision 5 — Sibling partial `grid-select-element.eta` keeps its element name

The sibling already emits `<aurora-grid-select-element>` (legacy `aurora-` prefix) and matches the runtime selector `aurora-grid-select-element` in `@aurora/components/grid-select-element/grid-select-element.component.ts`. Do NOT change the element name in the partial — Class 2 fix is scoped to the multi variant only because the runtime selector for the single variant still uses the legacy prefix.

The bracket-access fix from Decision 4 DOES touch this partial (form control access pattern) — but the element name `<aurora-grid-select-element>` stays. Verify the runtime selector during the implementation as preflight.

## Risks / Trade-offs

- **[Risk] Modules with `widget.type: 'grid-select-multiple-elements'` lose UI for that field (the widget is deferred).**
  Until SPEC-19 lands, the field has no editor in the form. The data is still readable from the pivot table; users just can't link/unlink from the parent's form. → Mitigation: document in archive memo and CLAUDE.md; users running into this either await SPEC-19 or hand-author an override.

- **[Risk] `[REGION DROPPED]` warnings on AURORA:FORM-FIELDS regions if developers had a custom body referencing the old `<aurora-grid-select-multiple-elements>` element.**
  Improbable but possible. → Mitigation: document in archive memo; developers reading the regen log will see the dropped region message.

- **[Risk] The `hasRelational` gate change in list.eta could over-import target types in edge cases.**
  If a module has relational widgets but the resolver doesn't actually populate `<rel>Options` (would be a different bug), the import would still run. → Mitigation: any module with `hasRelational` already emits `<rel>Options` signal-fed code, so the import is always actually consumed. No false-positive over-imports.

- **[Trade-off] Bracket access vs typed FormGroup.**
  Bracket access is a band-aid. The clean fix is a typed FormGroup with explicit interface, which propagates a refactor through every form-field partial. Choosing the band-aid because the typed-FormGroup migration is a real spec, not a fix.

- **[Trade-off] Class 5 stays broken after this change.**
  Pivots (`permission-role`, `role-account`) and aggregates without `name` (`account`) will still fail TS2339. → Mitigation: covered explicitly in proposal "Out of scope" and tasks "Known follow-up". Recommend `/opsx:propose pivot-and-displayfield-emission-strategy` next.

## Migration Plan

1. Apply the template edits:
   - Class 1: `__module_name__-detail.component.ts.eta` — gate `NgIcon` import + `componentImports` push on `moduleIcon`.
   - Class 2 (deferral): `partials/relationships/grid-select-multiple-elements.eta` reduced to a stub HTML comment; `partials/form/form-body.eta::isRenderableField` filters out `GRID_SELECT_MULTIPLE_ELEMENTS`; `__module_name__-form.component.ts.eta` and `__module_name__-form-embed.component.ts.eta` hard-code `hasGridSelectMultipleField = false`.
   - Class 3: `__module_name__-list.component.ts.eta` — split the import gate so target aggregate types run on `hasRelational`, and column factory + list-config stay on `dialogNeedsRelational`.
   - Class 4: `partials/relationships/grid-select-element.eta` — bracket access for form controls. Sibling partial `grid-select-multiple-elements.eta` is now a stub, no bracket-access concern.
   - Doc: `CLAUDE.md` — replace the `<aurora-...>` selector entry with a deferred-SPEC-19 annotation; add a deferral paragraph next to the existing `grid-elements-manager` deferral.
2. Regenerate the affected modules in `aurora-catalyst`:
   - `account` (Class 3 — view-mode + relational + missing `name`).
   - `role` (Class 2 deferral — the `permissionIds` widget is now silently dropped from the form). The auto-derived pivots `permission-role` and `role-account` regen along with their parents.
3. Run `pnpm exec tsc --noEmit` and `ng build` (or trust the dev server reload) and confirm:
   - Bugs 1, 2 (deferred), 3, 4 → no diagnostics.
   - Bug 5 (pivots) → still fails on `id` / `name`. Document as known issue in archive memo.
4. Manual smoke: open `iam/role` form in the browser and verify the form renders without the permissions widget (was broken before too — now silently absent and explicitly documented).

**Rollback**: revert the modified template files. No CLI runtime code changes.

## Open Questions

- Should the runtime selector `aurora-grid-select-element` be renamed to `au-grid-select-element` to standardize? Out of scope for this change — runtime work in `aurora-catalyst`, not CLI templates.
- Should SPEC-19 introduce a `front.displayField` schema attribute alongside the manager rewrite to also resolve Class 5 (pivots / `account` without `name`)? The two concerns are entangled enough that bundling them is reasonable. Decide when proposing the SPEC-19 follow-up.
