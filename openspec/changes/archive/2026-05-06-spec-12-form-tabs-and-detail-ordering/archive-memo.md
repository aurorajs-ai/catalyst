# Archive Memo — spec-12-form-tabs-and-detail-ordering

**Archived:** 2026-05-06
**Schema:** spec-driven
**Tasks:** 29/31 (2 deferred — see "Tasks left intentionally incomplete" below)

## Summary

Implemented `widget.tab`, `widget.detailSort`, and `widget.isDetailHidden` schema attributes on aggregate properties, and the corresponding emission machinery: `form-body.eta` filters hidden fields and groups visible-sorted fields by tab; `__module_name__-form.component.ts.eta` emits `activeTab` signal + per-tab `<tabIdCamel>HasErrors` computed + `findFirstTabWithErrors()` + a tab-aware override of `submit()`; the detail shell template picks `view-frame-tabbed.eta` when tabs are declared; `front.handler.ts` warns when `detailMode: dialog` is combined with tabs (tabs ignored in dialog due to space) and the form-body falls through to the non-tabbed branch via `useFormTabs = hasFormTabs && !isDialog`. New domain helpers `getVisibleSortedFormDetailFieldsProperties`, `getFormDetailFieldsPropertiesForTab`, `getTabsFromProperties`, `hasFormTabsProperties` are wired into the `it.filters.*` template binding and unit-tested in `property-filters.test.ts` (14 new tests).

## Validation status (task 7.x recap)

| Task | Status | How verified |
|---|---|---|
| 7.1 — Canary regen produces zero `[FILE OVERWRITE]` for non-tab modules | ✓ | Re-ran `catalyst load front module --noReview -v` (NO `-f`) for `iam/{tag, bounded-context, permission, tenant, account, role}`. All produced zero overwrite log lines — disk content matches template output byte-for-byte against the post-2026-05-06 baseline. |
| 7.2 — Canary fixture YAML with 3 tabs + detailSort + isDetailHidden | DEFERRED | No YAML in `aurora-catalyst/blueprint/` currently declares `widget.tab`. The unit-test coverage in `property-filters.test.ts` (14 tests) exercises the helper logic; an end-to-end fixture is deferred to whenever a real production module needs tabs. |
| 7.3 — Manual UX smoke (tabs render, submit-jump, badges, hidden fields) | DEFERRED | Depends on 7.2. User-driven; requires running dev server. Will run organically when the first tab-using module ships. |
| 7.4 — Warning emitted for `detailMode: dialog` + tabs declared | ✓ | Verified by code-read at `src/generator/handlers/front.handler.ts:155-168`. The `console.warn('[SPEC-12 warning] tabs declared on module ${schema.moduleName} with detailMode: dialog — tabs are ignored in dialog mode (space too limited). Render proceeds without tabs.')` is wired and gated by `hasFormTabsProperties(schema.aggregateProperties)` AND `detailMode === DIALOG`. The form-body's `useFormTabs = hasFormTabs && !isDialog` ensures the rendered body falls through to the non-tabbed branch. |

## Tasks left intentionally incomplete

| Task | Reason for deferral |
|---|---|
| 7.2 — Add a canary test fixture | No production module currently needs `widget.tab`. Adding it to an existing aggregate (e.g. `iam/role`) would change a real UI for a synthetic test goal. Creating a dedicated fixture aggregate (`iam/spec-12-canary.aurora.yaml`) requires routes + i18n + design choices that don't pay back for a CLI feature already covered by unit tests. The right time to write this fixture is when a real module requires tabs — that module will be the natural canary. |
| 7.3 — Manual UX smoke against running frontend | Browser-driven, depends on 7.2. User-driven by definition; cannot be automated from the CLI. Will be exercised organically when the first tab-using module ships. |

## Migration note

This change introduces no migration warnings. Modules that do NOT declare `widget.tab` regenerate against the pre-spec-12 baseline byte-for-byte (the form-body.eta wraps tab logic in `<% if (useFormTabs) { -%>...<% } else { -%>[original markup]<% } -%>`). The only behavioral change a non-tab module sees is the new ordering rule: properties are now filtered by `isDetailHidden` and sorted by `detailSort ?? Infinity` with stable YAML index as tiebreak. Schemas that don't declare these attributes get the original YAML order (the tiebreak preserves it), so emission is byte-equivalent for any pre-spec-12 module.

NB: this byte-equivalence claim is against the **pre-spec-12 baseline at the time of this change's implementation**. The intervening `migrate-list-template-to-paginated-data-table` change (archived 2026-05-06) broke byte-equivalence with the pre-2026-05-06 baseline for ALL list components — so future contributors checking byte-equivalence against arbitrary historical commits should expect drift. The byte-equivalence guarantee is local: spec-12 itself doesn't drift non-tab emissions.

## Unblocked / unblocks

- This change was blocked on `migrate-list-template-to-paginated-data-table` (archived 2026-05-06) until that migration unblocked regen of the canary set. Specifically, task 7.1 was impossible before that migration because regen produced TypeScript errors against the new runtime barrel.
- This change does not block any specific follow-up. The next natural piece is `pivot-and-displayfield-emission-strategy` (Class 5 from `fix-codegen-template-emission-bugs` + SPEC-19 manager-pattern rewrite), which is independent.

## Pointers for future work

- When a real module requires tabs, retake 7.2 / 7.3: add `widget.tab` to that module's YAML, regen, manual browser smoke. Update `property-filters.test.ts` if any new helper edge case is discovered.
- The `view-frame-tabbed.eta` partial currently duplicates toolbar markup with `view-frame.eta` (documented in the partial header). Refactor into a shared mini-partial is parked as follow-up; not urgent.
- The `catalyst-form-composer-auditor` skill at `references/catalyst-detail-form-rules.md` lines 509-540 has "future" wording that should be removed now that spec-12 is shipped — small follow-up cleanup.
