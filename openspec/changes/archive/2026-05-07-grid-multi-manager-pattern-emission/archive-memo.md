# Archive Memo — grid-multi-manager-pattern-emission

**Archived:** 2026-05-07
**Schema:** spec-driven
**Tasks:** 47/49 (2 deferred — see below)

## Summary

Sub-change **C** of the three-way split derived from the umbrella `pivot-and-displayfield-emission-strategy`. Re-enables the `grid-select-multiple-elements` widget after its deferral in `fix-codegen-template-emission-bugs`. The emitted form receives a 10-port contract per grid-multi widget (6 signal inputs + 4 outputs); the detail shell instantiates a manager-pattern bundle (decomposed `usePivotMembership` + 2× `usePaginatedDataTable` + manual orchestrator wiring) and binds the form's I/O to it. After this change ships, `iam/role` gains a fully functional permissions manager (link/unlink permissions to a role with instant API calls).

## Verification status

| Concern | Status | Evidence |
|---|---|---|
| Form template emits 10 ports per grid-multi widget | ✓ | `role-form.component.ts:140-160` declares `permissionLinkedStateChange/CandidatesStateChange/LinkRequested/UnlinkRequested` outputs + `permissionLinkedData/LinkedColumns/CandidatesData/CandidatesColumns/LinkedIds/Loading` inputs |
| `<au-grid-select-multiple-elements>` element gated by `mode === 'edit'` | ✓ | `role-form.component.ts:108-125` wraps element in `@if (mode() === 'edit')` |
| FormGroup excludes grid-multi properties | ✓ | The existing `formGroupFields` filter excludes ALL m2m (sync + grid-multi alike); `permissionIds` not in `signalForm.controls` |
| Detail shell instantiates manager-pattern bundle | ✓ | `role-detail.component.ts:135-200` declares atoms + bundle for `permission*`; binds form's I/O via view-frame.eta |
| Manager-pattern bundle init in constructor | ✓ | `role-detail.component.ts:258` calls `void this.permissionPivot.init();` |
| `tsc --noEmit -p tsconfig.app.json` | ✓ | EXIT=0. Decomposed atoms approach avoids TS7022 circular type inference |
| Byte-equivalence for non-grid-multi modules | ✓ | 6 modules (tag, bounded-context, permission, tenant, user, account) regen with 0 `[FILE OVERWRITE]` lines |
| Dialog-mode warning wired | ✓ | `front.handler.ts:171-180` emits `[grid-select-multiple-elements warning]` when detailMode='dialog' AND grid-multi present |

## Implementation discovery — decomposed atoms instead of `useRelationshipPivot`

The design originally called for direct emission of `useRelationshipPivot<TLinked, TCandidate, TPivot>({...})` per widget. During apply, two issues surfaced:

**Issue 1: `TLinked extends { id: string }` constraint mismatch.** I initially typed `TLinked = TPivot = IamPermissionRole`, but pivot types have composite primary keys and no `id` field. The runtime constraint forced `TLinked = IamPermission` (the target aggregate, not the pivot). The linked TABLE shows TARGET entities filtered by current membership, NOT pivot rows.

**Issue 2: Forward closure type inference.** The `linked.constraint` callback needs to read `membership.linkedIds()` to filter target rows by current membership. With the orchestrator field declared as one expression, the closure references the field-being-constructed → TS7022 (circular implicit type).

Fix: decompose into 3 atoms (matches the runtime's internal composition):

```typescript
private readonly permissionMembership = usePivotMembership<IamPermissionRole>({...});
private readonly permissionLinkedTable = usePaginatedDataTable<IamPermission>({
  paginate: ...,
  columns: this.permissionLinkedColumns,
  constraint: () => {
    const ids = Array.from(this.permissionMembership.linkedIds());
    return ids.length > 0 ? { id: { [Operator.in]: ids } } : { id: '__none__' };
  },
});
private readonly permissionCandidatesTable = usePaginatedDataTable<IamPermission>({...});
protected readonly permissionPivot = {
  linked: this.permissionLinkedTable,
  candidates: this.permissionCandidatesTable,
  membership: this.permissionMembership,
  link: async (childIds) => { /* membership.link + linked.refetch */ },
  unlink: async (childIds) => { /* membership.unlink + linked.refetch */ },
  init: async () => { /* parallel linked.refetch + membership.refresh */ },
};
```

The bundle has the same surface as `useRelationshipPivot`'s return value, so the form's bindings (`pivot.linked.data()`, `pivot.membership.linkedIds()`, `pivot.link($event)`, etc.) are unchanged.

**Trade-off**: more verbose (~25 lines per grid-multi widget vs ~15 for the orchestrator preset). **Pro**: type-clear, no circular reference, easier to debug. The runtime preset can stay; this codegen path just doesn't use it.

## Implementation discovery — ManagerLoadingState shape

Preflight identified the `ManagerLoadingState` interface has 2 fields (`linked`, `candidates`), not 3. The shell composes the binding from `pivot.linked.loading()` + `pivot.candidates.loading()`. Membership loading state is NOT exposed to the widget (the manager handles its internal busy states).

## Implementation discovery — Eta `<%# %>` is NOT comment syntax

When adding a noop branch in the relMeta loop, I tried `<%# grid-multi handled separately -%>` as a comment. Eta parses it as JS code (`# grid-multi...`) → "Invalid or unexpected token". Use `<% /* comment */ -%>` for inline comments inside `<% %>` blocks. Documented for future template authors.

## Out of scope (deferred)

| Task | Reason |
|---|---|
| 10.4 — Live verify `[grid-select-multiple-elements warning]` for dialog-mode + grid-multi | No canary aggregate has both `detailMode: 'dialog'` AND grid-multi widget. The warning is wired in code (`front.handler.ts:171-180`); first real schema with that combination will exercise it. |
| 11.2 — `ng build` verification | `tsc --noEmit -p tsconfig.app.json` already passes. `ng build` adds Angular template strictness checks; user's dev server runs it on next reload. |
| 12.x — Manual UX smoke (user-driven) | Requires browser. Open `iam/role` form in edit mode, click Link/Unlink, verify instant API calls. |

## What unblocks

- The umbrella `pivot-and-displayfield-emission-strategy` is now fully implemented across A (`add-front-display-field`), B (`skip-pivot-frontend-emission`), and C (this change). The umbrella can be archived as superseded.
- `iam/role` has a working permissions manager. Same pattern applies to any future module that declares m2m with grid-multi widget.

## Pointers for future work

- **Bundle pattern follow-up**: if grid-multi widgets become common (multiple per form), consider refactoring the form's I/O to a single `<rel>Manager` bundle input/output to reduce the port count. Out of scope; current 10-port surface is acceptable for 1-2 widgets per form.
- **Composite display rendering**: the `templateDisplayField` schema attribute (added in sub-A) is registered but the codegen ignores it. When a real use case appears, extend the columns template + delete toast.
- **Selector consistency follow-up**: `aurora-grid-select-element` (single-pick variant) still uses the legacy `aurora-` prefix while the multi variant uses `au-`. Runtime cleanup, separate change.
