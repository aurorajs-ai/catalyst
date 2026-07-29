# Archive Memo — spec-18-boolean-cell-dispatch

**Archived:** 2026-05-02
**Memo authored:** 2026-05-06 (retroactively, during `restructure-claude-md-conventions`)

## Migration notes (extracted from CLAUDE.md on 2026-05-06)

### Source: `CLAUDE.md` "Frontend module emission matrix" section (line 288)

**Migration note (SPEC-18):** modules with boolean properties regenerated after this SPEC will get a diff in `<mod>.columns.ts` (cell factory replaced by `flexRenderComponent(BooleanCell)`). Hand-edited columns with per-module cells (e.g. `tenant-list-active-cell.component.ts` in `iam/tenant`) trigger `.origin` review on first regen — accept the override and delete the per-module cell file. The `iam/tenant` module is the canonical migration case resolved by this SPEC.

### Source: `CLAUDE.md` "Cell renderer reactivity gotcha" section (fragment of line 286)

The original prose included a one-shot byte-equivalence claim: "aggregates without booleans regenerate byte-identical to pre-SPEC-18". That claim is no longer true after `migrate-list-template-to-paginated-data-table` (archived 2026-05-06 — pending) which broke byte-identity for all list components. Captured here for historical record.

### Why this lives here now

These entries are one-time migration warnings aimed at projects upgrading from a pre-SPEC-18 baseline. Once a project has regenerated past SPEC-18, the warning is dead weight in `CLAUDE.md`. The convention introduced by `restructure-claude-md-conventions` (2026-05-06) is that one-shot migration prose lives in the archive memo of the change that introduced it.

The current present-state of boolean cell dispatch and the cells/components folder split is documented in `CLAUDE.md` under the "Frontend module emission matrix" section without the SPEC-N tag.
