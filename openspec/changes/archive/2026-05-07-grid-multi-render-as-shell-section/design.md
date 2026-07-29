## Context

Sub-change C established the `grid-select-multiple-elements` widget emission with the form receiving a 10-port I/O contract and the widget rendering inside `form-body.eta`'s relational dispatch. That decision (Modelo X.1 in C's design) was based on a misread of an earlier user correction. The user's actual stance — clarified now by visual comparison of the two existing manager-widget patterns in the canary — is that manager-style widgets render OUTSIDE the form in the detail shell as their own section, mirroring `grid-elements-manager` (SPEC-15).

The visual comparison:
- `iam/bounded-context/edit/<id>` (grid-elements-manager): form card with name field, then a SEPARATE `<section hlmCard>` below for the embedded permissions list. Manager has full container width.
- `iam/role/edit/<id>` (grid-select-multiple-elements, post sub-C): form card with name + manager widget INSIDE, all constrained to `max-w-3xl`. Manager has limited width and looks visually cramped.

Both intents are managing membership of related entities to the parent — they should look the same.

## Goals / Non-Goals

**Goals:**

- Align grid-select-multiple-elements emission with grid-elements-manager pattern: section in detail shell, full container width, gated by `mode === 'edit'`.
- Restore the form to a dumb leaf without the 10-port manager passthrough.
- Preserve all the work from sub-C and `fix-grid-multi-init-race-and-fk-includes`: the orchestrator bundle (`<rel>Pivot`), sequential init, relationIncludes wiring. Only the rendering location changes.

**Non-Goals:**

- Touching the runtime `useRelationshipPivot` or `usePivotMembership` composables. The hand-rolled bundle stays.
- Changing dialog-mode behavior — the warning + skip from `front.handler.ts` stays.
- Re-introducing parallel `init()` or removing the relationIncludes wiring. Those were correct fixes; they survive the rendering-location change.

## Decisions

### Decision 1 — Detail shell emits `<section hlmCard>` per grid-multi widget

The detail shell template's body emits, after the `view-frame.eta` / `view-frame-tabbed.eta` include, an additional emission loop per grid-multi widget. Pattern mirrors the existing grid-elements-manager emission (lines 228-231 of pre-change detail.eta):

```eta
<% if (hasGridMulti) { -%>
<% for (const meta of gridMultiMeta) { -%>
      @if (mode() === 'edit') {
        <section
          class="mt-4"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('<bcKebab>.<modKebab>.<TitleKey>') }}</h3>
          </div>
          <div hlmCardContent>
            <au-grid-select-multiple-elements
              [linkedData]="<rel>Pivot.linked.data()"
              [linkedColumns]="<rel>LinkedColumns"
              [candidatesData]="<rel>Pivot.candidates.data()"
              [candidatesColumns]="<rel>CandidatesColumns"
              [linkedIds]="<rel>Pivot.membership.linkedIds()"
              [loading]="{ linked: <rel>Pivot.linked.loading(), candidates: <rel>Pivot.candidates.loading() }"
              [title]="t('<bcKebab>.<modKebab>.<TitleKey>')"
              [dialogTitle]="t('<bcKebab>.<modKebab>.<TitleKey>')"
              (linkRequested)="<rel>Pivot.link($event)"
              (unlinkRequested)="<rel>Pivot.unlink($event)"
            />
          </div>
        </section>
      }
<% } -%>
<% } -%>
```

The translation key for the section title uses the same i18n convention as form-body partials — `<bcKebab>.<modKebab>.<TitlePascal>` where `Title` is the relPascal name (e.g., `iam.role.PermissionIds`).

**Why over alternative (keep widget inside form-body via partial):** the visual cramping is real and fixable. The grid-elements-manager precedent is established. Symmetry between the two manager widgets matches user intent. Future contributors find one pattern, not two.

### Decision 2 — Form template drops grid-multi I/O contract

`__module_name__-form.component.ts.eta` no longer emits, for grid-multi widgets:
- 6 input signals (`<rel>LinkedData`, `<rel>LinkedColumns`, `<rel>CandidatesData`, `<rel>CandidatesColumns`, `<rel>LinkedIds`, `<rel>Loading`).
- 4 output signals (`<rel>LinkedStateChange`, `<rel>CandidatesStateChange`, `<rel>LinkRequested`, `<rel>UnlinkRequested`).
- `GridSelectMultipleElementsComponent` import in `auroraImports`.
- `DataTableData`, `ManagerLoadingState`, `ServerTableState` type imports.

The form is once again a dumb leaf with simple field FormControls, validators, and the AURORA:FORM-FIELDS preservation region. Same applies to `__module_name__-form-embed.component.ts.eta`.

**Implementation detail**: the existing `meta.needsManagerColumns` flag (added in sub-C) becomes the gate for "this property is a manager — skip its I/O emission". The form's `relMeta` builder still records `widgetType` so the per-widget conditionals know to skip.

The `hasGridSelectMultipleField` flag in form.eta loses its purpose (no imports to gate). Either remove it entirely or repurpose. Verify during apply.

### Decision 3 — `partials/form/view-frame.eta` and `view-frame-tabbed.eta` drop grid-multi bindings

The `<au-<mod>-form>` tag emission in both partials currently includes:

```eta
<% if (ccGridMultiByRel.has(meta.relSingular)) { -%>
            [<rel>LinkedData]="<rel>Pivot.linked.data()"
            ... (10 bindings)
<% } else if ... -%>
```

This branch is removed. The form tag no longer receives any grid-multi-related bindings. Sync m2m widgets (`multiple-select`, etc.) and async-search widgets keep their existing bindings unchanged.

### Decision 4 — `partials/relationships/grid-select-multiple-elements.eta` reduced to stub

The partial is no longer dispatched (the form-body filter skips the widget in all modes). Reduce to a stub HTML comment for defensive no-op:

```eta
<%_
  // Stub: grid-select-multiple-elements widgets render OUTSIDE the form in
  // the detail shell as <section hlmCard>. The form-body filter skips this
  // widget; this partial is unreachable from the dispatch but kept as a
  // defensive no-op for any direct caller.
_%>
<!-- grid-select-multiple-elements: rendered by detail shell, not by form-body. Property: <%= it.propCamel %> -->
```

**Why keep the file at all:** if a downstream consumer added a manual `include` to this partial, removing the file would break their build. A stub keeps backward compatibility while making the intent explicit.

### Decision 5 — form-body filter extends to view mode

Currently `partials/form/form-body.eta::isRenderableField` skips grid-multi only in dialog mode (post sub-C):

```eta
if (
  field.widget?.type === it.widgetType.GRID_SELECT_MULTIPLE_ELEMENTS &&
  it.schema.front?.detailMode === 'dialog'
) {
  return false;
}
```

Change to skip in ALL modes:

```eta
if (field.widget?.type === it.widgetType.GRID_SELECT_MULTIPLE_ELEMENTS) {
  return false;
}
```

This matches the existing grid-elements-manager filter (which is unconditional) and is the structural reason the partial becomes unreachable.

The dialog-mode warning emitted by `front.handler.ts:171-180` remains intact — it's an awareness signal for developers, separate from the form-body filter.

## Risks / Trade-offs

- **[Risk] Hand-edited downstream forms have stale grid-multi I/O port references.**
  After regen, the form no longer emits those ports. Any downstream code (or external test) that bound to `permissionLinkedData` etc. on the form breaks. → Mitigation: not a real risk for the canary (auto-generated from templates). Documented in archive memo for any downstream Aurora project.

- **[Risk] The translation key for the manager section title may not exist in i18n JSON.**
  Same risk as the form's existing `t('<bcKebab>.<modKebab>.PermissionIds')` key — will surface as "Missing translation" warning in console (already observed). → Acceptable; i18n is owner's responsibility per the existing convention.

- **[Trade-off] Partial becomes orphan but kept on disk.**
  ~10 LOC of dead-but-defensive code. Acceptable; removing the file would risk breaking direct callers (improbable but possible). The file's preamble comment makes the intent explicit.

- **[Trade-off] Two consecutive changes have moved this widget back and forth.**
  Sub-C put it inside the form; this change moves it outside. The architectural intent was confused; this change settles it. The archive memo documents the rationale to prevent future flips.

## Migration Plan

1. Update form-body filter to skip grid-multi unconditionally.
2. Update detail.eta to emit a `<section hlmCard>` per grid-multi widget after the view-frame include, mirroring the grid-elements-manager pattern.
3. Strip grid-multi I/O signals from form.eta and form-embed.eta.
4. Strip grid-multi bindings from view-frame.eta and view-frame-tabbed.eta.
5. Reduce grid-select-multiple-elements.eta to stub comment.
6. Build CLI; regen `iam/role`; browser-verify at `/iam/role/edit/<id>`:
   - Form card shows simple fields only.
   - Below the form card, a separate `<section hlmCard>` with full container width contains the permissions manager.
   - Manager loads 489 permissions paginated correctly (the sequential init + relationIncludes from previous changes still applies).
7. Regen non-grid-multi modules; verify byte-equivalence (no `[FILE OVERWRITE]` lines).

**Rollback**: revert the touched template files. Detail shell's orchestrator instantiation (`<rel>Pivot` bundle) is unchanged — it stays in the class body regardless of where the widget renders.

## Open Questions

- Should the section title use a more semantic key like `<bcKebab>.<modKebab>.PermissionsManager` instead of reusing the form-field's title key (`PermissionIds`)? The existing grid-elements-manager emission uses `<childBcKebab>.<childModKebab>.Title` — different convention. For grid-select-multiple, the manager refers to the parent's m2m field name (e.g., `permissions`), not the target's title. Verify during apply; default to `<bcKebab>.<modKebab>.<RelPascal>` (i.e., `iam.role.Permissions`) which mirrors form-field naming.
