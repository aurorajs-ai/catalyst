## Context

The codegen emits frontend modules for pivot aggregates the same way it emits them for first-class aggregates: full set of list/detail/form/columns components. Since pivot types lack a single `id` and a `name` field, the emitted code fails TS2339 when the developer regenerates and runs `tsc -p tsconfig.app.json`. Sub-change A resolved the `name`-related errors for non-pivots by introducing `front.displayField`, but pivots still emit `<row>.id` accessors that have no resolution because composite-PK pivot types are structurally incompatible.

The architectural rule (confirmed by the project owner during the umbrella's exploration): pivot aggregates are NEVER first-class frontend subjects. They exist as backend storage for an m2m relationship and as a typed surface for the future manager widget (`grid-select-multiple-elements`, sub-change C). Their UI representation is the widget on the m2m field on one or both parent aggregates. Therefore the codegen MUST skip emission of pivot UI components, while keeping their data-access plumbing.

The pivot regen path:

```
catalyst load front module -n iam/role
  ├─ generateModuleFiles(role)              ← role's own UI (kept)
  ├─ generateModulePivotFiles(role)
  │   ├─ for each m2m on role:
  │   │   ├─ buildPivotSchema(pivot)        ← synthesize pivot's schema
  │   │   └─ generateFromTemplate(...)      ← runs the full frontend/module template tree
  │   │       which emits 7+ UI files plus data-access
  │   └─ ← THIS CHANGE: augment excludedFiles to suppress UI files only
  └─ addReferences(...)
```

The least-invasive intervention is at `generateModulePivotFiles`: after `buildOptions` constructs the pivot's options, we extend `pivotOptions.excludedFiles` with the UI file list. The `frontend/module` template tree itself is untouched — Aurora's existing exclusion mechanism (`isFilePathAllowed` matching by `endsWith` or exact match) handles the rest.

## Goals / Non-Goals

**Goals:**

- Resolve the 4 remaining TS2339 errors (`permissionRole.id` × 2, `roleAccount.id` × 2) by ensuring the broken files (`*-list.component.ts`) stop being generated.
- Keep emitting pivot data-access (`<mod>.list-config.ts`, `<mod>.detail-config.ts`, `<mod>.graphql.ts`, `<mod>.resolvers.ts`) so the future manager widget (sub-change C) can consume them.
- Keep emitting pivot type entries in `aurora.types.ts` so the `TPivot` generic in `useRelationshipPivot` resolves at compile time.
- Print a clear `[ORPHAN PIVOT FILES]` warning so developers know which existing files to delete after the change ships.

**Non-Goals:**

- Re-enabling the `grid-select-multiple-elements` widget. That is sub-change C; this change only stops the bleeding from pivot UI emission.
- Auto-deletion of orphan pivot files. The codegen NEVER deletes user files (sacred rule from `fix-codegen-template-emission-bugs`'s archive memo).
- Modifying any `.eta` template. The decision lives in the handler, not the templates.
- Pivot detection via cross-schema lookup. Structural detection (all-FK properties) is enough and avoids loading other schemas during pivot processing.
- Backend pivot emission. Sub-change B is frontend-only. Backend pivots continue to emit normally.

## Decisions

### Decision 1 — Augment `excludedFiles` in `generateModulePivotFiles`, not in `buildPivotSchema`

The intervention point is `front.handler.ts::generateModulePivotFiles`. After `buildOptions(buildPivotSchema(pivot), ctx)` constructs the pivot's options, extend `pivotOptions.excludedFiles` with the pivot UI file list:

```typescript
const pivotOptions = buildOptions(buildPivotSchema(pivot), ctx);
const pivotModKebab = toKebabCase(pivot.moduleName);
pivotOptions.excludedFiles = [
  ...(pivotOptions.excludedFiles ?? []),
  ...getPivotFrontendExcludedFiles(pivotModKebab),
];
```

`getPivotFrontendExcludedFiles(modKebab)` returns:

```typescript
[
  `${modKebab}-list.component.ts`,
  `${modKebab}-detail.component.ts`,
  `${modKebab}-form.component.ts`,
  `${modKebab}-form-embed.component.ts`,
  `${modKebab}-list-actions-cell.component.ts`,
  `${modKebab}.columns.ts`,
  `index.ts`,  // pivot's barrel re-exports columns; without columns it would dangle
]
```

**Why over alternative (modify `buildPivotSchema`):** `buildPivotSchema` is shared with `back.handler.ts`. Backend pivots SHOULD emit their full set of files; modifying `buildPivotSchema` would have to gate by which handler called it. Augmenting in the frontend handler keeps the change scoped.

### Decision 2 — `isPivotAggregate(schema)` uses structural detection

For the orphan-warning emitter, we need to know whether a target directory's pre-existing files are pivot UI (orphan) or non-pivot UI (legitimate). The detection rule:

A schema is a pivot aggregate iff EVERY non-system property is a `relationship.type === 'many-to-one'`. System properties are: `id`, `rowId`, `createdAt`, `updatedAt`, `deletedAt`.

Examples:
- `IamPermissionRole` has `permissionId + roleId` (both many-to-one FKs) → pivot ✓
- `IamRoleAccount` has `roleId + accountId` (both many-to-one FKs) → pivot ✓
- `IamRole` has `name + defaultRedirection + isMaster + permissions(m2m) + accounts(m2m)` — properties include non-FK values + m2m → NOT a pivot ✓

**Why over alternative (cross-schema lookup):** loading every parent's YAML to find m2m declarations whose `pivot.aggregateName === this.aggregateName` works but adds I/O during emission. Structural detection is in-memory and unambiguous for the well-formed pivots Aurora supports.

**Note:** during normal regen, `generateModulePivotFiles` already KNOWS each pivot at construction time (it iterates `getManyToManyRelationshipProperties`). The orphan-warning needs `isPivotAggregate` only when scanning pre-existing files (to distinguish pivot orphans from non-pivot legitimate files). For the warning's purposes, structural is enough.

### Decision 3 — `[ORPHAN PIVOT FILES]` warning is informational; no auto-deletion

After `generateModulePivotFiles` runs, emit `emitOrphanPivotFilesWarning(pivotSchema, outputBase)` per pivot. The function:

1. Lists existing files at `outputBase/<pivotModKebab>/{features/*, *.columns.ts, index.ts}`.
2. Prints them in red (always visible, not gated by `--verbose`):

```
[ORPHAN PIVOT FILES] iam/permission-role/ — these files are no longer generated by the codegen. The aggregate is a pivot (auto-derived from a many-to-many relationship) and is not represented as a standalone module. Safe to delete:
  ✗ features/permission-role-list.component.ts
  ✗ features/permission-role-detail.component.ts
  ✗ features/permission-role-form.component.ts
  ✗ features/permission-role-form-embed.component.ts
  ✗ features/permission-role-list-actions-cell.component.ts
  ✗ permission-role.columns.ts
  ✗ index.ts
  ✓ data-access/permission-role.list-config.ts (KEEP)
  ✓ data-access/permission-role.detail-config.ts (KEEP)
  ✓ data-access/permission-role.graphql.ts (KEEP)
  ✓ data-access/permission-role.resolvers.ts (KEEP)
```

3. The codegen does NOT delete any file. The developer reviews the list and runs `rm` manually.

**Why over alternatives (auto-delete or skip warning):** auto-deletion is dangerous if a developer hand-edited a pivot file (would lose work silently); skipping the warning leaves orphans without informing the developer.

### Decision 4 — Skip `index.ts` even though it's a one-line barrel

The pivot's `index.ts` re-exports `<mod>.columns` and resolvers. Skipping `<mod>.columns` emission while keeping `index.ts` would leave `index.ts` referencing a nonexistent module → TS2305 (Module not found). Two options:

- **(a)** Skip `index.ts` entirely. The orphan version on disk becomes broken too — but it's listed in the warning for deletion.
- **(b)** Modify the `index.ts.eta` template to conditionally exclude the columns export when the schema is a pivot.

Option (a) is chosen because it requires no template changes and the `index.ts` is unused (BC-level files don't import from pivot barrels — verified via grep on `aurora-catalyst/frontend`).

**Why over (b):** option (b) is invasive (modifies a template) and requires distinguishing pivot from non-pivot at template-time, which means exposing `isPivotAggregate` to the templates. Option (a) keeps the change handler-only.

## Risks / Trade-offs

- **[Risk] A non-pivot aggregate with all-FK properties is misclassified as a pivot.**
  Hypothetical: `audit-log` with only FK references to other aggregates and no own state. → Mitigation: this change does NOT use `isPivotAggregate` to decide which schemas get UI emission — that decision is made earlier via `generateModulePivotFiles` iterating m2m relationships in parent YAMLs. `isPivotAggregate` is used only for the orphan-warning's pre-existing file scan, where false positives at most produce a warning (not data loss).

- **[Risk] Developer hand-edited a pivot UI file (e.g. added a custom toolbar action) and loses the work after orphan deletion.**
  → Mitigation: the orphan warning lists every file before deletion; developers see it and can rescue customizations from `git log` before running `rm`. Documented in archive memo.

- **[Risk] BC-level barrel (`iam/index.ts`) or routes file (`iam.routes.ts`) imports from a pivot.**
  Verified by grep — no imports today. → Mitigation: if this changes in the future, the orphan warning's "safe to delete" list will surface the broken state at the next regen.

- **[Trade-off] Orphan cleanup is manual.**
  Yes, the developer has to run `rm`. Sacred rule. The friction is one-time per pivot upgrade.

- **[Trade-off] Pivot data-access keeps emitting even though sub-change C hasn't shipped.**
  The list-config/detail-config/graphql/resolvers files for pivots will exist before any consumer (the manager widget) needs them. They're harmless dead code in the meantime.

## Migration Plan

1. Add `src/generator/domain/pivot.ts` with `isPivotAggregate(schema)` and `getPivotFrontendExcludedFiles(modKebab)`.
2. In `front.handler.ts::generateModulePivotFiles`, augment `pivotOptions.excludedFiles` with the new helper's output.
3. Add `emitOrphanPivotFilesWarning(pivotSchema, outputBase)` and call it after each pivot regen.
4. Add unit tests for `isPivotAggregate`: pivot with two FKs (positive), aggregate with FKs + non-FK fields (negative), aggregate with no FKs (negative), aggregate with FKs + m2m (negative — m2m means it's a parent of pivots, not a pivot).
5. Rebuild CLI; regen `iam/role` (which auto-derives `permission-role` and `role-account`) and `iam/account` (which auto-derives `tenant-account`). Verify the orphan-warning prints for each.
6. Manual cleanup: developer runs `rm` on the listed orphan files in `aurora-catalyst/frontend/.../iam/{permission-role,role-account,tenant-account}/`.
7. Run `pnpm exec tsc --noEmit -p tsconfig.app.json`. Expected: EXIT=0 (all 4 remaining Class 5 errors resolved).

**Rollback**: revert handler edits and the new `pivot.ts` file. The orphan files (if user has not deleted them yet) need no action. If the user deleted them, restoring requires `git checkout`.

## Open Questions

- Should the orphan warning include a one-line `rm` command suggestion to copy/paste? Could reduce friction. Defer until first user feedback.
- When sub-change C ships and the manager widget uses the pivot data-access, is `<mod>.resolvers.ts` actually needed? Resolvers are for routes and pivots have no routes. The resolvers file may be dead code. Verify during sub-change C and consider extending the excluded list.
