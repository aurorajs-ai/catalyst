## Context

See proposal.md (Why) for the incident. The current state that shapes the approach:

- `businessPartnerPortalValidatePurchaseInvoiceTaxes`
  (`backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts`)
  is a pure function with three rules. Rule 1 calls `candidatesOf(percentage, amount, input)`, which
  keeps only withholdings when `round(amount) < 0`. Rule 3 sums
  `businessPartnerPortalPurchaseInvoiceTaxContribution(amount, tax)`, which returns `-|amount|` for a
  withholding and `amount` otherwise. Each `TaxRow` already carries its `base` (`positionTotal` for a
  position tax, `base` for a breakdown row).
- `businessPartnerPortalDerivePurchaseInvoiceReview`
  (`backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts`)
  derives every amount as `base × percentage`, so a derived amount always has the sign of its base.
  It calls the validation over the derived rows and computes `taxAmount` with the same contribution
  function (~line 375). These are the only two callers of the contribution function.
- `businessPartnerPortalDeduceBreakdownTaxRate` already excludes withholdings and is untouched.
- Frontend: `readPurchaseTaxCatalog` (`data-access/purchase-invoice-review.fetcher.ts`) queries
  `fiscal/tax` ordered by name and requests no relation. The generated `FiscalTaxFields` fragment
  selects `taxGroup { id rowId code name isActive }`, but the backend fills a relation only when the
  query asks for it in `relations` (as `tax.resolvers.ts` does with `getRelationsNode`). The form maps
  the catalog with `taxOptionOf` into `{ value, label: "name (n%)" }` and passes the flat list to the
  lines grid, which binds it to `au-multiple-search-select`.
- `fiscal_tax_group` has `id`, `rowId` (auto-increment), `code`, `name`, `isActive`; no explicit sort
  field. `fiscal_tax.taxGroupId` is non-nullable. Seeded groups, in creation order: VAT, Equivalence
  surcharge, IGIC, Withholdings, Other.
- `au-multiple-search-select` renders `@for (opt of options())` inside `hlmComboboxList`. Spartan's
  `BrnComboboxGroup` hides itself (`data-hidden`) when none of its items is visible, so filtering
  already hides an emptied group.

## Goals / Non-Goals

**Goals:**

- One signed-contribution implementation shared by validation and derivation, so preview, save and
  identification can never disagree on a sign.
- The grouped selector reads every group name from catalog data.
- Zero observable change for the ~15 existing usages of `au-multiple-search-select`.

**Non-Goals:**

- Re-running the identification over invoices already in review: the new rules apply on the next
  identification run, preview or save.
- Changing the row-amount rule (BR-BPP-PURCHASE-INVOICE-HEADER-011), the header `taxAmount` fallback,
  or the unassigned-read-breakdown explanation.
- Grouping in any other selector (`au-search-select`, `au-async-multiple-search-select`).

## Decisions

### DD1 — The base gives the sign; a missing or zero base keeps today's contribution

`businessPartnerPortalPurchaseInvoiceTaxContribution(amount, base, tax)`:

| Case | Contribution |
| --- | --- |
| `amount` null | 0 |
| no catalog tax (unmatched, ambiguous, stored tax not in catalog) | `amount` as read |
| `base` null or rounds to 0 | withholding `−|amount|`, other tax `amount` as read |
| withholding (`WITHHOLDING_CATEGORIES`) | `−sign(base) × |amount|` |
| any other catalog tax (`PASS_THROUGH` included) | `sign(base) × |amount|` |

The base is passed explicitly rather than inferred inside the function, because the validation and
the derivation each own their row shape. Alternative considered: `sign(null) = +1`. Rejected: it
would flip a non-withholding row read negative without a base (today added as read) with no
incident behind it, and it would break the existing pass-through-without-base case. Keeping today's
behaviour where the base gives no information is the smallest change that fixes the measured bug.

### DD2 — Opposite sign narrows to withholdings; base decided per row

`candidatesOf(percentage, amount, base, input)` narrows to withholdings only when
`round(amount)` and `round(base)` are both non-zero and of opposite sign. The rest of the selection
(rounded percentage, territory, national withholdings always added, fiscal position) is untouched.
Consequence worth stating: in the review derivation the amounts are `base × percentage`, so a derived
row never has the opposite sign; an unmatched derived row now considers every candidate, where
before a negative base forced withholdings. That is the D2 behaviour applied consistently, and it is
covered by a derivation test. No text-based tie-break (owner decision; IGIC 7 % / IRPF 7 % stays
`TAX_AMBIGUOUS`).

### DD3 — Business rules: derogate and replace -010 and -012; -018 inherits; -011 assumption edited

Semantic changes to an `Enunciado` are derogate + new, never in-place edits
(`business-rules-guard`). BR-BPP-PURCHASE-INVOICE-HEADER-010 and -012 are derogated and replaced by
two new rules declared under `Nuevas`; `/business-rules:promote` assigns the ids after archive.
BR-BPP-PURCHASE-INVOICE-HEADER-018 says "las retenciones restan" in its summary, but case 8
explicitly delegates the sign to -012 and the derivation calls the same contribution function, so it
is recorded as `mantiene` (resolution c, no real conflict) instead of a third derogation. The -011
assumption "un signo equivocado en una fila de IVA lo atrapa la suma de -012" stops holding for a
row with a catalog tax (DD1 signs it by its base); since it is an `Asunciones a verificar` bullet,
not the `Enunciado` nor the case table, it is updated in place during promote.

`@rule` citations: until promote assigns the new ids, the changed functions keep citing
-010/-011/-012 (the rules they implement at apply time; citing a not-yet-existing id would be an
orphan). The promote task swaps them to the new ids in the same pass that fills the new rules'
`Implementa` and `Tests`. `br:validate` only checks `Implementa` paths, and no file is deleted, so
derogation leaves no broken path.

### DD4 — Group order by `taxGroup.rowId`, option order by percentage then name

Groups are ordered by the group's `rowId` (creation order), which reproduces the seed's intended
order (VAT, Equivalence surcharge, IGIC, Withholdings, Other) and places a client-created group at the
end. Ordering by group name was rejected: it puts "Other" before "VAT". Inside a group, options are
ordered by percentage ascending, then by name: ordering by name alone sorts "10%" before "4%" because
the seeded names embed the rate as text. The ordering is a pure frontend function over the catalog
rows (`taxOptionsOf` or equivalent in `purchase-invoice-review.derive.ts`), unit-tested, so the
server query keeps its simple `order: name`.

### DD5 — The catalog query requests the `taxGroup` relation

`readPurchaseTaxCatalog` adds the `taxGroup` relation to its query (the same mechanism the fiscal tax
list resolver uses). `PurchaseTaxCatalogItem` gains a required `taxGroup: { rowId: number; name:
string }`. No fallback group for a tax without its group: `taxGroupId` is non-nullable, so a missing
group means the relation was not requested — a wiring defect the fetcher spec pins and the screen
shows at a glance (golden rule 2: no safety net).

### DD6 — Grouping in `au-multiple-search-select` through an optional `group` on the option

The component exports `MultipleSearchSelectOption = Option & { group?: string }` and its `options`
input accepts it. The shared `Option` type is not changed: a `group` field on it would be silently
ignored by every other selector. Rendering:

- no option has a `group` → the current template branch, byte-for-byte (flat `@for` in
  `hlmComboboxList`);
- otherwise → a computed list of sections in order of first appearance (ungrouped options first,
  without label), each rendered as `<div hlmComboboxGroup>` with `<div hlmComboboxLabel>` and its
  `hlm-combobox-item`s, all inside the same `hlmComboboxList`.

`selectedOptions`, `optionToString`, `optionEqual` and `onValueChange` work over the flat `options()`
and do not change. Alternatives considered: a second input `groups: { label, options }[]` (rejected:
two sources of options, and an undefined precedence when both are bound); a `groupBy` function input
(rejected: less declarative than data on the option). Spartan composition rule honoured: items live
inside their group, the group has a label. `HlmComboboxImports` already includes both directives.
HR-PORTS-001 COMPLY: the input is presentational, with no dependency towards app code.

The story (`multiple-search-select.stories.ts`) gains a `Grouped` story and the `argTypes.options`
description mentions the optional `group`; `parameters.aurora` is unchanged (the siblings it
disambiguates are the same).

### DD7 — Label is the catalog name

`taxOptionOf` returns `{ value: tax.id, label: tax.name, group: tax.taxGroup.name }`. Seed names are
out of scope (client data).

### DD8 — Test strategy and runners (TDD active)

Red → green → refactor for every task that writes hand-written logic:

- Backend (Vitest), scoped: `pnpm --filter aurora-back test src/@app/business-partner-portal/`.
  - `business-partner-portal-purchase-invoice-tax-rules.function.spec.ts`: rule 1 sign cases (credit
    line VAT 10 % −13.18/−1.32 matches VAT; opposite sign on positive and negative base → only
    withholdings; same sign, zero amount, null amount, null base → every candidate); rule 3 cases
    (credit note −106 with withholding printed either sign; matched VAT printed with the wrong sign;
    null base keeps today's behaviour). Existing tests whose names state the old model ("a negative
    amount", "the category decides, not the sign") are renamed to the new model where their
    expectation still holds.
  - `business-partner-portal-derive-purchase-invoice-review.function.spec.ts`: credit line totals
    (`taxAmount` −6.00, `totalAmount` −106.00), mixed invoice with a credit line, and an unmatched
    derived row on a negative base considering every candidate.
- Frontend (Angular unit tests), scoped — never `--`:
  `pnpm --filter aurora-front test --include=<spec glob> --watch=false`.
  - `multiple-search-select.component.spec.ts`: ungrouped renders no group/label element (fails if
    grouping leaks into the flat path); grouped renders headers in first-appearance order with their
    items; selection emits the same ids.
  - `purchase-invoice-review.derive.spec.ts`: `taxOptionOf` label without percentage and with group;
    ordering by group `rowId`, then percentage, then name.
  - `purchase-invoice-review.fetcher.spec.ts`: the catalog query requests the `taxGroup` relation.
  - `purchase-invoice-header-form.component.spec.ts`: the grid receives grouped, ordered options.
  - `purchase-invoice-lines-grid.component.spec.ts`: the selector receives the options with groups.

Every new test must fail if the logic it covers is broken (for example, a test that a credit-note
withholding adds must use a catalog-matched withholding and a negative base, not an unmatched row
that already adds as read).

## Risks / Trade-offs

- [A VAT row printed with the wrong sign on a positive base and a catalog tax no longer fails the
  total check] → intended by D1 (the magnitude is right and the base decides); the BR-011 assumption
  is updated so nobody relies on the sum catching it. An unmatched row still adds as read and still
  fails visibly.
- [Invoices already in `IN_REVIEW` with `TAX_UNMATCHED` from the old rule stay there] → the reviewer
  resolves them in the screen; the preview already applies the new rules. No data migration (YAGNI:
  no production data; development invoice 123 is re-run by hand if needed).
- [Exported signature change of the contribution function] → both callers are in this change; the
  type checker fails any caller left behind.
- [A shared-component change with ~15 usages] → the flat path keeps the existing template branch;
  the component spec pins "no group element without groups", and the existing specs of the usages
  run unchanged.

## Migration Plan

No schema, data or API migration. Deploy is the normal backend + frontend release; rollback is a
revert of the PR. After archive, `/business-rules:promote` derogates -010 and -012 and scaffolds
their replacements, which are filled by hand and set `active`.
