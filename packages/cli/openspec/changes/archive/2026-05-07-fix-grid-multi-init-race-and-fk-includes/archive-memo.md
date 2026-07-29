# Archive Memo — fix-grid-multi-init-race-and-fk-includes

**Archived:** 2026-05-07
**Schema:** spec-driven
**Tasks:** 8/9 (1 deferred — see below)

## Summary

Surgical follow-up to `grid-multi-manager-pattern-emission` (sub-change C, archived 2026-05-07). Fixes two bugs in the detail-shell template's manager-pattern emission, both surfaced when editing `iam/role` at `/iam/role/edit/<id>`:

1. **Initial-load race condition** in the hand-rolled `init()` callback — fixed by sequencing `<rel>Membership.refresh()` BEFORE `<rel>LinkedTable.refetch()` instead of running them in parallel.
2. **Missing FK includes** in the manager's tables — fixed by computing `<rel>RelationIncludes = getRelationIncludes(<rel>LinkedColumns)` once per widget and passing it to both `usePaginatedDataTable` configs.

## Verification status

| Concern | Before fix | After fix | Evidence |
|---|---|---|---|
| Linked table loads on edit | 0 rows visible (race condition) | 489 rows paginated 10/page across 49 pages | Browser snapshot at `/iam/role/edit/99b06044-fff5-4267-9314-4bae9f909010` — uid=2_113 shows `0 de 489 fila(s) seleccionada(s)` and uid=2_116 `Página 1 de 49` |
| FK column "Bounded Context" populated | All cells empty + 12 console warnings per page | Cells show `ProductionPlanning` / `RealEstate` / etc. | Snapshot uid=2_67/72/77/82/87/92/97/102/107/112 |
| Console clean of nested-key warnings | 12 × `"boundedContext" in deeply nested key "boundedContext.name" returned undefined` per page | 0 such warnings (only icon-not-found + missing-i18n warnings, both unrelated) | `list_console_messages` after reload: 3 messages, none nested-key related |
| `tsc --noEmit -p tsconfig.app.json` | EXIT=0 (the bugs were runtime, not type) | EXIT=0 | unchanged |
| Byte-equivalence for non-grid-multi modules | N/A | Confirmed during apply | All gated on `hasGridMulti` |

## Why both bugs in one change

Same template, same lines region, same regen + verification cycle. Splitting into two changes would double the apply work for two trivially-coupled fixes. The proposal documents both clearly with separate decisions in design.md.

## Why the bugs existed

Both came from copying the runtime `useRelationshipPivot` preset's design without re-validating the assumptions:

1. The runtime's `init()` runs linked + membership in `Promise.all` because it ASSUMES `linked.paginate` queries the PIVOT directly with a `parentField` filter — independent of `linkedIds`. Our codegen took a DIFFERENT design (linked queries TARGET filtered by `linkedIds`), which makes the linked table data-dependent on membership state. Sequential is required.

2. The list-component template (post SPEC-17) routinely passes `relationIncludes` to its `usePaginatedDataTable` config to populate FK column nested data. The manager-pattern emission introduced in sub-change C didn't carry that pattern across — an oversight in the original implementation.

Both bugs were invisible to `tsc --noEmit` (they're runtime/data issues, not type issues). Required browser verification to surface, which is why sub-change C's archive memo notes `ng build` and manual UX smoke as deferred user-driven verification.

## Tasks left intentionally incomplete

| Task | Reason |
|---|---|
| 4.1 — Archive memo | This is the archive memo. ✓ |

## Pointers for future work

- **Manager-pattern testing**: a future sub-change could add a Playwright/Cypress integration test that loads `/iam/role/edit/<id>` and asserts the linked table populates. Out of scope here; would prevent regressions like these.
- **Effect-based auto-refetch follow-up**: an effect that watches `membership.linkedIds()` and triggers `linked.refetch()` would make the bundle more reactive and would auto-correct any future paginate config that depends on membership state. The current sequential `init()` + manual refetch in `link`/`unlink` is correct but less self-healing. Defer until a real need appears.
- **Documentation**: future template authors emitting `usePaginatedDataTable` configs SHOULD always pass `relationIncludes` when the columns factory includes FK columns. Missing this is a silent bug (no compile error). The codegen's existing list-component template is the canonical example.
