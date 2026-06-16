## Why

`account-form.component.ts` is the last admin form still built on Reactive Forms
(`FormBuilder`/`FormGroup`), while the Catalyst generator and the other 12 admin forms
already use Angular Signal Forms (`@angular/forms/signals`). Every release this hand-written
override (it is an `excludedFiles` entry) drifts further from the generated baseline, forces
the team to hold two mental models, and keeps `ReactiveFormsModule` plus the legacy
validation-message pipe alive in the IAM area. Aligning it removes that divergence.

## What Changes

- Migrate `account-form.component.ts` from Reactive Forms to Signal Forms, **preserving 100% of
  current behavior** (field set, conditional rendering, validation rules, submit payload). This
  is a behavior-preserving refactor, NOT a feature change.
- Replace `FormGroup`/`FormBuilder`/`formControlName` with a `linkedSignal` model + `form()`
  schema + `[formField]` bindings, mirroring the canonical pattern in the generated forms.
- Replace the `hlm-select-multiple` multi-selects (`tenantIds`, `roleIds`, `tags`, `scopes`)
  with `au-multiple-search-select [formField]`.
- Swap `ValidationMessageLegacyPipe` for the Signal Forms `ValidationMessagePipe` and the
  `@for (error of field().errors())` error-display idiom.
- Re-express the cases with no precedent in the migrated forms (approach fixed in `design.md`):
  async uniqueness (email/username), type-driven dynamic `required`, edit-mode `type` lock,
  password-rules and match-other cross-field validation, the nested `user` fields, and the
  UUID-on-submit + payload sanitization.
- Remove `ReactiveFormsModule`, `FormBuilder`, `FormGroup`, `Subscription` (and `Injector` if
  async goes native) from the component.

No **BREAKING** changes: the component's public surface (`initial`, `mode`, the option-list
inputs, and the `save`/`cancel` outputs) is unchanged.

## Capabilities

### New Capabilities

- `iam-account-form`: the behavioral contract of the IAM account create/edit form — its field
  set, conditional field visibility, validation rules (required-by-type, password rules, async
  uniqueness, password match), edit-mode `type` locking, and submit payload assembly /
  sanitization. It is captured now as the regression contract the Signal Forms migration must
  satisfy.

### Modified Capabilities

- None. No existing spec governs the account-form UI. The `iam-account-management-ui` spec
  referenced in the file header does not exist under `openspec/specs/`.

## Business rules affected

None. This is a behavior-preserving frontend refactor. No rule in the catalog defines the
account form's client-side validation, locking, or payload behavior: `BR-IAM-ACCOUNT-001`
(token `dPermissions` recomputation) and the `BR-HUB-APP-*` provisioning rules are
backend/HUB concerns and are left untouched.

## Harness rules applicable

- **HR-CODEGEN-001** (blocking) — COMPLY. `account-form.component.ts` is an `excludedFiles`
  hand-written override (`cliter/iam/account.aurora.yaml:291`); the migration edits it in
  place, creates no shadow/parallel module, and leaves `.origin` reconciliation untouched.
- **HR-MODES-001** (informational) — COMPLY. Solution mode: the change consumes the established
  Signal Forms pattern and `@aurora` building blocks on the affected form only; account-specific
  validators stay in the IAM area, with no speculative generalization.
- **HR-BARRELS-001** (informational) — COMPLY. Imports use public barrels (`@aurora`,
  `@spartan-ng/helm/*`, `@angular/forms/signals`), never deep paths.
- **HR-BARRELS-002** (blocking) — COMPLY (vacuous). No `@bridges` module or adapter barrels are
  touched.
- **HR-PORTS-001** (blocking) — COMPLY. No new cross-layer dependency is introduced into
  `@aurora`; account-specific validators/fetchers remain in the app layer (`iam/shared`),
  preserving the dependency direction (`@aurora` does not import from `app`).

## Impact

- **Code**: rewrite of
  `frontend/src/app/domains/admin/bounded-contexts/iam/account/features/account-form.component.ts`.
  Possibly Signal Forms-compatible variants of the unique-email/username async validators under
  `iam/shared/validators/` (if async goes native `validateAsync`), and a new entry in the
  validation-message rules registry for any new error `kind`s (`passwordRule`, `matchOther`).
- **Tests**: `account-form.component.spec.ts` (new/updated) is the TDD regression net for the
  behavioral contract.
- **Dependencies**: none added; removes this component's `ReactiveFormsModule` usage.
- **Consumers**: the parent create/edit page binding `[initial]`/`[mode]` and listening to
  `(save)`/`(cancel)` — unaffected (public API stable).
- **Risk**: async uniqueness and field-locking have no in-repo Signal Forms precedent;
  `design.md` fixes the approach and provides a compat-bridge fallback.
