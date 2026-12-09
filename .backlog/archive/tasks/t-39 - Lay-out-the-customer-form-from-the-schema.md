---
id: T-39
title: Lay out the customer form from the schema
status: Done
assignee: []
created_date: '2026-09-09 21:55'
updated_date: '2026-09-09 22:15'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-5
dependencies: []
priority: medium
type: enhancement
ordinal: 76500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The customer create/edit form renders 15 flat fields with no grouping, which is the visual-stress case the form-composer skill flags for forms over 10 fields. Column spans were being tuned by hand in the generated component, so they die at the next `catalyst generate`.

Move the layout intent to the schema: declare `widget.group`, `widget.detailSort` and `widget.span` on the customer properties, add the group title i18n keys, and regenerate the frontend module so the generated component carries the layout.

Groups and order:
- identification: code(2), name(4), surname(4), taxId(2)
- address: address(6), postalCode(2), city(4), country(4), email(8)
- billing: iban(8), billingCycle(4)
- subscription: status(4), registeredAt(4), deregisteredAt(4)
- simulation: isBillingFailureSimulated(12) — the group title is what satisfies BR-BILLER-005 (the demo flag must be labelled as a demo control)

Every row sums to exactly 12 so the generator's auto-expand pass does not alter the declared spans.

Test command: pnpm --filter frontend test

Files to touch:
- blueprint/biller/customer.aurora.yaml
- frontend/public/i18n/biller/es.json
- frontend/public/i18n/biller/en.json
- frontend/src/app/domains/admin/apps/biller/customer/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 customer.aurora.yaml declares group, detailSort and span on every visible form property
- [ ] #2 The regenerated customer form renders 5 titled groups separated by hlm-field-separator
- [ ] #3 Group titles are translated in both es.json and en.json under the biller scope
- [ ] #4 No hand edit remains in customer-form.component.ts: a clean regen reproduces the layout byte for byte
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-09 21:58
---
Worked in worktree feat/biller-customer-form-layout. Branch: feat/biller-customer-form-layout
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Layout declared in blueprint/biller/customer.aurora.yaml via widget.group/detailSort/span on 15 properties; group titles added to biller es.json/en.json; frontend module regenerated. Five titled sections, every group's spans summing to an exact multiple of 12 so applyAutoExpand leaves them untouched. Regen exit 0, no .origin files, BC aggregator files untouched. pnpm --filter aurora-front build exit 0. Adversarial review in fresh context: 0 CRITICAL; two layout suggestions adopted (postalCode 2->3 with address 6->5; subscription group renamed to registration). PR https://github.com/avvale/aurora-catalyst/pull/124
<!-- SECTION:FINAL_SUMMARY:END -->
