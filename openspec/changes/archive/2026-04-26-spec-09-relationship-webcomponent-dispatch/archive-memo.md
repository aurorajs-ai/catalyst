# Archive Memo — spec-09-relationship-webcomponent-dispatch

**Archived:** 2026-04-26
**Memo authored:** 2026-05-06 (retroactively, during `restructure-claude-md-conventions`)

## Migration notes (extracted from CLAUDE.md on 2026-05-06)

### Source: `CLAUDE.md` "Frontend module emission matrix" section (line 271)

**Migration note:** modules with FK relations regenerated after SPEC-09 will get a new resolver shape (`{ item, <rel>Options }` instead of `item`). Hand-edited resolvers will trigger `.origin` review on first regen — accept the new shape if you want options pre-loaded. The FK-select Material legacy caveat from SPEC-08 is now resolved.

### Source: `CLAUDE.md` "Frontend module emission matrix" section (line 267, partial)

The original CLAUDE.md sentence "Module-without-relations regeneration is byte-identical to pre-SPEC-09" was a one-shot byte-equivalence claim against the pre-SPEC-09 baseline. That claim is no longer true after `migrate-list-template-to-paginated-data-table` (archived 2026-05-06 — pending) which broke byte-identity for all list components. Captured here for historical record.

### Why this lives here now

These entries are one-time migration warnings aimed at projects upgrading from a pre-SPEC-09 baseline. Once a project has regenerated past SPEC-09, the warning is dead weight in `CLAUDE.md`. The convention introduced by `restructure-claude-md-conventions` (2026-05-06) is that one-shot migration prose lives in the archive memo of the change that introduced it.

The current present-state of the resolver shape (it returns `{ item, <rel>Options }` for relational aggregates and `item` otherwise) is documented in `CLAUDE.md` under the "Frontend module emission matrix" section without the SPEC-N tag.
