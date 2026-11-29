# Proposal

Backlog task: **T-461** — Dar a cada tabla una identidad estable y conservar su estado de trabajo en la URL.

## Why

A list loses its working state (search, filters, sort, page) when the user leaves the route or reloads: `usePaginatedDataTable` keeps it in plain signals with no persistence, `au-table-filters` owns its `activeFilters` signal with no initial-value input (`table-filters.component.ts:174`), and the route resolver always fetches page 0 with the default sort (`tag.resolvers.ts:19-23`). The column configuration is persisted, but under `au-data-table-state:<router.url>:<tableId>` (`column-toggle.component.ts:439-441`): the key changes with the query string and with `/:id`, and two tables on one route collide because no generated list passes `tableId` (it defaults to `''`). This change is the first of four (T-461 → T-255, T-462, T-463); saved views and type-aware filters need a stable table identity and a serializable, validated working state first.

## What Changes

- **Stable table identity.** Every table declares `tableId = <bc>.<module>.<variant>`, where the variant distinguishes tables of the same module (main list, m2m manager, selection dialog), e.g. `iam.tag.list`. The `<bc>` and `<module>` segments use the same casing as the permission names (`businessPartnerPortal.businessPartner.get`), so T-462 can derive the read permission `<bc>.<module>.get` from the id by replacing the variant.
- **Generator.** The CLI list template (`__module_name__-list.component.ts.eta`) emits the `tableId` from the YAML (generation-contract change, consented by the owner on 2026-11-28). Every generated list in `frontend/src/app/domains/admin/apps/` is regenerated and its `.origin` files reconciled; hand-written lists declare their own id in the same format.
- **Column-config key.** `au-column-toggle` persists `{columnPinning, columnVisibility, columnOrder}` under a key built from the `tableId` only, no longer from `router.url`. **BREAKING (user data):** layouts saved under the old `router.url` key are not migrated; each user reconfigures columns once per list. The column config moves to the server default view in T-462, so a migration would only live until then.
- **Working state in the URL.** The URL is the source of truth for a list's working state:
  - readable params `search`, `sort` (column key, `-` prefix for descending, e.g. `-issuedAt`), `page`, `size`; the name `view` is reserved and has no effect until T-463;
  - one param `filter` = base64url of a compact JSON tree. A node is `{ "and": [...] }`, `{ "or": [...] }` or a leaf `{ "c": <columnKey>, "o": <operator>, "v": <value> }`; maximum depth 2 (root group plus one level of subgroups). The tree stores UI intent (`contains`, `equals`, …), never the translated Query DSL `where`; translation stays in `build-filter-where.ts`. The format admits AND/OR groups, while this change's UI only produces AND (today's flat filter list maps to one root `and` group). No compression library.
- **Restore from localStorage.** A copy of the last URL state is kept per `tableId`. Entering a list with no params (e.g. from the sidebar) restores that copy; a reload keeps search, filters, sort and page.
- **Strict parser with an allow-list.** A pure function reads the URL state against the table's metadata: valid base64url, maximum length, guarded `JSON.parse`; only the node shapes above, no extra keys, maximum depth and node count; the column must be a filterable column of that table and the operator allowed for it; the value type-checked as far as the current column metadata allows, with per-type rules as an injectable input so T-255 adds them without reshaping the parser; `sort` on a sortable column with a valid direction; `page` an integer ≥ 0; `size` one of the page-size options. If any part of `filter` is invalid, the WHOLE filter is discarded (never a single leaf: dropping a branch of an OR silently changes the result); an invalid scalar param is dropped. Either case shows a visible notice and rewrites the URL clean. The same parser will read saved-view `jsonb` in T-462/T-463. Covered by table-driven tests with malicious inputs.
- **Scope of URL binding.** Only the list that owns its route binds its working state (`search`, `sort`, `page`, `size`, `filter`, reserved `view`) to the URL. Secondary tables (embedded lists in `mode="embed"`, the m2m manager, selection dialogs) get a `tableId` for column config (and, later, views) but keep their working state in memory.
- **Docs.** `frontend/.claude/skills/catalyst-data-table-management/SKILL.md` documents the `tableId` format and the URL parameter format.

Frontend validation is not the security boundary (any user can send arbitrary GraphQL). Its goals are to never send the backend a query the UI could not produce and to never break the screen. Measured: the backend rejects an unknown relation and an unknown order column, but with a 500 (`InternalServerErrorException`, `drizzle.criteria.ts` ~:687, ~:717). Whether it rejects an unknown column inside `where` is **not measured**; design must measure it.

### Non-goals

- Type-aware column filters, the AND/OR group builder UI and async relationship filters (T-255).
- Backend `tools/table-view` module storing personal and shared saved views (T-462).
- Saved-views manager UI and the behavior of the `view` param (T-463).
- Namespaced or prefixed URL params for secondary tables; added only if a real need appears.

## Capabilities

### New Capabilities

- `data-table-working-state`: stable table identity (`tableId` format), the serializable working state of a list, its URL codec (readable params plus the `filter` tree), the localStorage copy and restore-on-entry, and the strict allow-list parser with its discard-and-notify policy.

### Modified Capabilities

- `data-table-user-pinning`: the requirement "Toggle state SHALL persist across sessions" changes its key from route plus optional `tableId` to the `tableId` alone.
- `data-table-composables`: the `usePaginatedDataTable` requirement gains an initial working state (hydrated from the parsed URL) and exposes state changes for the URL binding; today it only starts from defaults.
- `frontend-module-generator`: the `<mod>-list.component.ts` template emits the `tableId`, and the resolver prefetch (`List-component resolver prefetch via paginated.seed()`) fetches the first page with the parsed URL working state instead of always page 0 with the default sort.

## Processes affected

None. The change is framework infrastructure (`bc:framework`, which has no `processes.yaml`); no business process of a regenerated BC changes its steps.

## Business rules affected

- `BR-REPORT-015` — mantiene: CSV/Excel export of numeric columns is untouched; the rule is referenced because its index path covers `frontend/src/@aurora/components/data-table/**`.

The other rules whose paths cover regenerated lists (e.g. `BR-BPP-*`, `BR-HUB-APP-*`, `BR-TOOLS-*` on `frontend/src/app/domains/admin/apps/<bc>/<module>/**`) are untouched: the regeneration only adds the `tableId` and the URL binding to the list shell.

### Nuevas

None.

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY: the `tableId` is emitted by the CLI template and every list is regenerated with its `.origin` files reconciled; no generated file is customized by hand outside the reconciliation.
- `HR-PORTS-001` — COMPLY: the codec and parser are pure functions in `frontend/src/@aurora/` with no dependency on an app BC; per-type rules arrive as data from the column metadata.
- `HR-BARRELS-002` — COMPLY: new public symbols are exported through the existing `@aurora/components/data-table` and `@aurora/composables` barrels, with no deep imports from app code.
- `HR-BARRELS-005` — COMPLY: same barrels, no new barrel layer.

## Impact

- **Framework (`frontend/src/@aurora/`):** `components/data-table/components/column-toggle.component.ts` (storage key), `table-filters.component.ts` (initial value), `table-search.component.ts` (already has a controlled `value` input), `lib/build-filter-where.ts` (consumes the parsed tree), `types.ts` (`ServerTableState`), `composables/presets/use-paginated-data-table.ts` and `composables/atoms/data-table/*`; new codec, parser and URL/localStorage binding beside them.
- **Generator (`packages/cli/src/templates/codegen/frontend/module/`):** `__module_name__-list.component.ts.eta`, `data-access/__module_name__.resolvers.ts.eta`; possibly `__module_name__.columns.ts.eta` if the parser needs column metadata the columns do not yet expose.
- **Generated and hand-written lists:** about 73 list components under `frontend/src/app/domains/admin/apps/` use `au-column-toggle`; all are regenerated or edited, and the package mirrors under `packages/cli/src/templates/frontend/` follow through the packager.
- **Open measurements for design:** whether the backend rejects an unknown column inside `where`; how the allow-list treats synthetic custom-field columns, whose definitions load asynchronously after mount (`resolveFilter` in `usePaginatedDataTable`).
- **User data:** column layouts saved under the old `router.url` key are abandoned (no migration; see What Changes).
