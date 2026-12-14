## Context

See `proposal.md` (Why). The backend of `automation/rules-engine-decision` is complete: read-only
GraphQL queries (`automationPaginateRulesEngineDecisions`, `automationFindRulesEngineDecisionById`,
...), `@Auth('automation.rulesEngineDecision.get')` on every resolver and controller, permissions
seeded in `backend/src/@app/automation/automation.seed.ts` (`.access`, `.get`, ...), and the Drizzle
relations `entity` (`automation.relations.ts`) and the cross-BC `account` → `iamAccount`
(`backend/src/@config/drizzle/aurora-drizzle-schema.ts`). The frontend types exist in
`frontend/src/app/aurora.types.ts` (`facts` and `rules` typed as `Scalars['JSON']`); no frontend
module and no GraphQL documents exist.

The read-only precedent with a screen is `automation/state-machine-history`: same
`excludedOperations`, a list route only, the generated detail/form components left unrouted.

Measured facts about the generator (`packages/cli/src`) that shape the list:

- `getGridFieldsProperties` drops timestamps and `id`; the columns template emits no column for a
  non-FK `type: id`. So `createdAt`, `itemId` and `stoppedAtRuleId` get no generated column.
- A `jsonb` or `varchar` property gets a plain scalar column (`cell: \`${value}\``), so `facts` and
  `rules` would render `[object Object]`, and `contentHash` a 64-character hash.
- The many-to-one `entity` gets a relation column `entity.label` with a `relation` filter on
  `entityId` and a `useRelationFilterSource` over `rules-engine-entity` — exactly the entity filter
  the spec asks for. The history precedent shows the cross-BC `account` relation gets no column.
- Generating one front module rewrites `automation.navigation.ts` and
  `automation-icons.providers.ts` from a partial view, with no `.origin` (catalyst-cli skill, "The
  blind spot"). The current navigation groups rules-engine screens under a hand-shaped "RulesEngine"
  group.

## Goals / Non-Goals

**Goals:**

- A generated module customized only where the YAML cannot express the need (four list columns, the
  item filter, the view action, the read-only detail).
- The JSON of a decision projected into a typed view model by pure functions, so the logic is unit
  tested without rendering.

**Non-Goals:**

- Any backend, API, permission or migration change.
- Sorting or filtering by account or by matched rules; the default list order (kept as generated).
- Resolving recorded codes (fields, operators, action types) to catalog labels, or recorded ids
  (rule, definition, row) to current configuration: the decision is a frozen copy
  (BR-AUTOMATION-RULES-ENGINE-035, case 7).
- A guided action, a guided tour, a screen-context contribution for the assistant.
- Any change to the portal invoice timeline.

## Decisions

### D1. The detail is its own read-only component; the portal timeline is not extracted

The detail is written inside `frontend/src/app/domains/admin/apps/automation/rules-engine-decision/`.
The portal timeline (`business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-timeline.*`)
is neither imported nor changed; its `view.ts` (`projectReasons`/`projectActions`, ~88-107) is read
only as a reference for the JSON shape.

Rejected alternative — extract the timeline's decision block into a shared component used by both
screens. The block is inline in the timeline and shows a summary: unmatched rules hidden in a
collapsed "Why", only matched-rule actions, only the facts read by conditions. This screen shows
everything. A shared component would be a new cross-BC artifact (Architectural Artifact Gate) with no
incident behind it, and would have to serve two different levels of detail (YAGNI). Decided by the
owner on 2026-12-14.

### D2. Generate the frontend module; hide three properties from the list in the YAML

`catalyst generate front module --name=automation/rules-engine-decision` (after `pnpm cli:build`)
emits the module. Before it, the YAML gets `widget: { isListHidden: true }` on `facts`, `rules` and
`contentHash` — the declarative way to keep unreadable columns out (catalyst-schema, "Hide a property
from the list"). `isListHidden` only drops the column: the list query still returns whole rows, so
`rules` stays available to the matched-rules column (measured in tasks; see Risks). No backend regen:
`widget` is front-only.

Alternative rejected: delete the three columns by hand in `rules-engine-decision.columns.ts`. Every
regen would bring them back; the YAML expresses this need, so it lives there (schema-first).

### D3. Four hand-written list columns in `rules-engine-decision.columns.ts`

Following HR-CODEGEN-001 (edit the generated file in place, reconcile on regen), the columns file
gains, inside `#region customizations` blocks where the template offers them and otherwise as plain
edits reconciled through `.origin`:

| Column | Source | Sort | Filter |
| --- | --- | --- | --- |
| Date | `createdAt`, `DateCell` with `kind: 'dateTime'` | yes | no |
| Item | `itemId` | no | `text`, rewritten to an exact match (D4) |
| Account | `account.email` (IamAccount `displayField: email`), `relation: { association: 'account' }` so the list eager-loads it | no | no |
| Matched rules | names of the rules with `isMatched`, in recorded order, joined by `, ` | no | no |

The entity column stays as generated. The matched-rules accessor calls a pure function of D5.

### D4. The item filter is an exact match

`itemId` is a `uuid` column; the `text` filter's default operator `contains` compiles to `iLike`, and
`drizzle.criteria.ts` maps it to `ilike` with no cast, which Postgres rejects on `uuid`. The list (and
its resolver, which builds the same `where`) passes a `resolveFilter` to `usePaginatedDataTable` that
rewrites any leaf on `itemId` to `equals` on the trimmed value; a value that is not a well-formed UUID
becomes `equals` on the nil UUID, which no generated (v4) id can equal, so the list is empty instead
of failing. The rewrite is a pure function with its own spec.

The first apply step measures the failure (a `contains` on `itemId` against the running backend). If
the backend does not fail, D4 is dropped and the plain `text` filter stays — no code over an
unproven error.

Alternative rejected: a dedicated "item" input in the toolbar feeding the `constraint` option. It
would bypass the URL working state and saved views that the filter tree already gives for free.

### D5. Pure projection of the decision JSON in `data-access/rules-engine-decision.derive.ts`

Per the frontend decision tree ("logic worth unit-testing → `data-access/[module].derive.ts`"), pure
functions with no Angular imports turn a decision into a view model:

- `matchedRuleNames(rules)` — for the list column.
- `projectFacts(facts)` — `{ fieldCode, value, hasValue }[]`; null → no value; arrays and objects
  rendered as text with all their elements.
- `projectRules(decision)` — every rule in recorded order with `isMatched`, `isStoppedAt`
  (`ruleId === stoppedAtRuleId`), its conditions (operand = `value` or `values` joined; `fact` read
  from `facts[fieldCode]`, `hasFact` false when the key is absent; outcome; error message) and its
  actions (type, `sort` order, parameters as name/value pairs, status, error message).

The JSON is narrowed defensively (missing arrays → empty) because it is typed `JSON`; the shape is
the one documented in the YAML description of `rules`. The functions are written test-first.

### D6. The detail edits the generated detail component in place; routing adds `:id`

The generated `features/rules-engine-decision-detail.component.ts` is an edit-form shell for an
update operation the YAML excludes. Per HR-CODEGEN-001 (case 2: no parallel file to avoid touching a
generated one), it is rewritten in place as the read-only view: header (date, entity, item, account),
facts, rules with conditions and actions, a back link to the list, no save control. The generated
form component stays unrouted, as in the history precedent. Later regens propose `.origin` files that
are reconciled per hunk.

`automation.routes.ts` gains two routes: `rules-engine-decision` (list, generated list resolver) and
`rules-engine-decision/:id` (detail, generated detail resolver over `findById`). The detail needs the
`entity` and `account` relations: the first apply step checks whether `findById` resolves them from
the fragment selection; if not, the detail resolver passes `relations` in its query statement. The
list reaches the detail through a hand-written `features/rules-engine-decision-list-actions-cell.component.ts`
with one "View" item, following the module actions-cell pattern of
`rules-engine-action-type-list-actions-cell.component.ts`; the generator emits none for this module
because `update` is excluded.

Alternative rejected: a separate `rules-engine-decision-view.page.ts`. The detail IS the module's
detail; a page beside an unused generated detail component is the parallel-file case HR-CODEGEN-001
forbids.

### D7. Navigation and icon are restored by hand after the regen

After the regen, `automation.navigation.ts` and `automation-icons.providers.ts` are reverted to their
pre-regen content (`git checkout` of the two files), then edited by hand: one entry
`navigation.RulesEngineDecisions` → `/automation/rules-engine-decision`, icon `lucideScale`,
permission `automation.rulesEngineDecision.access`, as the last item of the "RulesEngine" group; and
`lucideScale` added to the icon providers. No `permissionGuard` on the route: no `automation` route
has one, and the data is protected by `.get` on the server (proposal, AC #3 rewording).

### D8. Texts and manual

Module labels (`automation.rules-engine-decision.*`, including outcome `held | not-held | error` and
status `succeeded | failed | excluded`, with the raw value as fallback for an unknown one) go to
`frontend/public/i18n/automation/{en,es}.json`; the nav key to `frontend/public/i18n/navigation/{en,es}.json`.
The manual chapter `rules-engine-decision.md` (es, en) follows `state-machine-history.md`: purpose,
reading the list (generic list actions linked to `general.02-listados`), reading a decision. No tour
(every list element is generic; the detail has no `data-tour` roles of its own) and no guided action.

### D9. Test strategy

Runner: `pnpm --filter aurora-front test --include=src/app/domains/admin/apps/automation/rules-engine-decision/**/*.spec.ts --watch=false`.
Test-first for hand-written logic: the derive functions (D5), the item-filter rewrite (D4), the
hand-written columns (date, item, account, matched rules — accessor values and flags), the actions
cell (emits the row to the view callback), and the detail component (renders facts, every rule with
its conditions and actions, the stop marker, no write control). CLI-generated output that stays as
generated is not tested.

## Risks / Trade-offs

- [The list query might not return `rules` once it is list-hidden] → measured right after the regen
  (a list row carries `rules`); if not, the matched-rules column requests it explicitly in the list
  query, never by un-hiding the column.
- [`findById` might not load `account`] → measured in the same step; the detail resolver then adds
  the relation to its statement.
- [A regen of any `automation` module rewrites navigation and icons again] → existing, BC-wide risk;
  the hand edits are reapplied per the catalyst-cli skill. Not mitigated here.
- [Large `rules` payloads in the list (every row carries its full snapshot)] → accepted; no incident.
  Revisit only if the list is measured slow.
- [Labels are codes, not catalog labels] → accepted: the record is a frozen copy and a code is what
  ran; the manual explains it.

## Migration Plan

Frontend and blueprint only. Deploy with the next release; rollback is a revert. No data migration.
