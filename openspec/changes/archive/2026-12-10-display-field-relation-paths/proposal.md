# Proposal

Backlog task: **T-360**.

## Why

A relational selector in a generated form can only label its options with fields of the target
aggregate itself. Two incidents need a field of a RELATION of the target in that label:

- **IAG7 (T-341)** — the business-partner selector of `supplier-document` and
  `partner-payment-method` shows only the TIN (`blueprint/business-partner-portal/business-partner.module.yaml:12`,
  `displayField: tin`). The legal name lives in the partner's `IamTenant` (`tenant.name`,
  provisioned by BR-BPP-001), so users pick partners by tax id alone.
- **tradichem-production-planning T-12** — the campaign picker needs `code — product name`
  (`productionOrderHeader.productId -> product.name`).

Today neither the label grammar (`{<field>}` only) nor the option queries (no DSL `relations`) can
express or load such a field, on any page: resolver seed, search, or load more.

## What Changes

- `front.displayField` templates accept a **relation path placeholder** `{<relation>.<field>}`
  (for example `'{code} — {product.name}'`, `'{tenant.name} ({tin})'`). A dotted path in the
  TARGET module's `front.displayField` IS the declaration of the relation the selector loads
  (decision recorded with the owner; see design.md D1). Flat placeholders behave exactly as today.
- The generator derives the query-DSL `relations` block from the dotted paths of that template and
  sends it on every option load: the resolver option seed (sync `get` and async first page), every
  async search and every load-more page, and the list's relation-filter data source. A selector that
  labels its selected value from the record gets that value reloaded from the target by id with the
  same relations (design.md D6).
- `catalyst generate` validates each relation path at load time and fails, before writing any file,
  when the relation does not exist on the target, is not a to-one relation, crosses more than one
  hop, crosses a relation a `hasTenant: true` target does not declare
  `traversableInTenantScope: true`, or when the template has no flat placeholder at all.
- Consumers that need ONE field (FK list column accessor, delete toast, free-text search column,
  embedded-i18n detection) keep working on the first FLAT placeholder of the template.
- Runtime: `expandDisplayFieldTemplate` resolves a dotted placeholder against the nested object
  (null segment → empty string); `useAsyncSearchList` and `useRelationFilterSource` accept an
  optional `relations` node, sent on search and load-more; without it the query is unchanged.
- `business-partner.module.yaml` declares `displayField: '{tenant.name} ({tin})'`; the
  `supplier-document` and `partner-payment-method` forms are regenerated.
- Docs: `.claude/skills/catalyst-schema/front-presentation.md` documents the syntax and that it
  loads the relation.

Non-goals: searching options by the related field (already works only when the target exposes a
visible FK column; unchanged); `grid-select-element` (`webComponent.displayFields`, task T-480);
paths of two or more hops; to-many relations in a label; list columns of the target rendering the
dotted label.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `frontend-module-generator`: the `front.displayField` grammar gains relation path placeholders,
  their generate-time validation, the derived `relations` on every option loader and seed, the
  dotted rendering in the `select` / `multiple-select` / `search-select` family, the relation
  filter source, and the first-flat-placeholder fallback for single-field consumers.
- `frontend-query-dsl-composition`: `useAsyncSearchList` accepts an optional DSL `relations` node
  and sends it on every search and load-more request.

## Processes affected

None. The change alters the label of a selector inside the `supplier-document` and
`partner-payment-method` screens; no screen is added, removed, reordered or made optional
(`business-partner-portal.onboard-supplier` and `business-partner-portal.review-supplier-invoice`
keep their steps).

## Business rules affected

- BR-BPP-001 — mantiene: the selector reads the legal name from the `IamTenant` that rule
  provisions; the rule's provisioning is untouched.

## Harness rules applicable

- HR-PORTS-001 — COMPLY: the new `relations` option of `useAsyncSearchList` /
  `useRelationFilterSource` is generic query data; nothing app- or BC-coupled enters `@aurora`.
- HR-BARRELS-005 — COMPLY: no new deep-path import of an implementation file; the touched `@aurora`
  files keep their existing (leaf) imports.
- HR-BARRELS-002 — COMPLY: matched by the `frontend/src/@aurora/**` pattern only; no `@bridges`
  module or adapter barrel is touched.
- HR-CODEGEN-001 — COMPLY: the regenerated business-partner-portal files stay hand-editable; their
  `.origin` proposals are reconciled hunk by hunk (relevance first), never bulk-accepted.

## Impact

- Generator (`packages/cli`): `src/generator/domain/display-field.ts`,
  `src/generator/domain/cross-schema-resolver.ts`, `src/generator/domain/schema-loader.ts`
  (`validateFrontBlock`), templates `data-access/__module_name__.resolvers.ts.eta`,
  `features/__module_name__-detail.component.ts.eta`, `features/__module_name__-list.component.ts.eta`,
  and partials `select.eta`, `multiple-select.eta` (the `search-select` family passes the template
  verbatim and needs no change beyond the loaders). The template contract changes: a generation
  contract change agreed with the owner (option A).
- Runtime (`frontend/src/@aurora/` and its identical mirror
  `packages/cli/src/templates/frontend/application/src/@aurora/`):
  `lib/expand-display-field-template.ts`, `lib/use-async-search-list.ts`,
  `composables/presets/use-relation-filter-source.ts`. Installed apps receive them through
  `catalyst upgrade`.
- Backend: none. The declared-relation guard already admits any YAML relation; tenant-scoped
  traversal stays governed by `traversableInTenantScope`.
- business-partner-portal: `business-partner.module.yaml`, the regenerated
  `supplier-document` and `partner-payment-method` frontend files, the user manual chapters that
  describe the partner selector.
- Docs: `front-presentation.md`, the `catalyst-schema` skill summary, `packages/cli/CLAUDE.md`
  (`front.displayField` semantics paragraph).
