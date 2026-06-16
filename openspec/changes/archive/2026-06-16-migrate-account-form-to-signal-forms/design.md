## Context

`account-form.component.ts` is a hand-written `excludedFiles` override (it combines the
`IamAccount` aggregate with a nested `IamUser`). It is the last admin form on Reactive Forms;
the generator and the other 12 admin forms already use Angular Signal Forms
(`@angular/forms/signals`). The canonical migrated skeleton is `linkedSignal` model + `form()`
schema + `[formField]` bindings + per-field `@for (error of field().errors())`, with
`au-multiple-search-select` for multi-selects and the non-legacy `ValidationMessagePipe`
(reference: `bounded-context-form.component.ts`, `client-form.component.ts`). The behavioral
contract to preserve is fixed in `specs/iam-account-form/spec.md`.

Most of the form maps 1:1 onto the canonical pattern. The risk is concentrated in five cases
that have NO in-repo Signal Forms precedent: async uniqueness, the nested `user` sub-object,
edit-mode field locking, the two custom cross-field/rule validators, and the
UUID-on-submit + sanitization payload. This document fixes the approach for each so apply can
proceed test-first.

## Goals / Non-Goals

**Goals:**

- Replace Reactive Forms with Signal Forms in `account-form.component.ts`, preserving 100% of
  the behavior captured in `specs/iam-account-form/spec.md`.
- Match the canonical structure of the migrated forms (model/schema/binding/error idiom,
  `au-multiple-search-select`, `ValidationMessagePipe`).
- Remove `ReactiveFormsModule`, `FormBuilder`, `FormGroup`, `Subscription` (and `Injector` if
  async goes native) from the component.
- Land a `account-form.component.spec.ts` regression suite written test-first.

**Non-Goals:**

- No change to the component's public API (`initial`, `mode`, option inputs, `save`/`cancel`).
- No change to GraphQL operations, backend handlers, or the create/edit page that hosts the form.
- No generalization into `@aurora` of account-specific validators (Solution mode — `HR-MODES-001`).
- No change to the unrelated `role-account` / `tenant-account` overrides.

## Decisions

### D1 — Async email/username uniqueness: native `validateAsync`, compat bridge as fallback

The existing `uniqueEmailValidator` / `uniqueUsernameValidator` are reactive-forms
`AsyncValidatorFn`s living in `iam/shared/validators/`. **Primary:** rewrite as Signal Forms
`validateAsync(path.email, …)` backed by a Signal `resource`/`rxResource` that wraps the same
Apollo uniqueness query, with `debounce(path.email, 'blur')` to preserve the current
`updateOn: 'blur'` timing, and the edit-mode `avoidValues` captured via `params` derived from
`initial()` + `mode()`. **Fallback** (if the native async path proves unworkable on the
project's Angular version during apply): the `@angular/forms/signals/compat` bridge
(`SignalFormControl`, as used in `auth/sign-up/signup-form.ts`) scoped to `email` + `username`
only. The async validators and any fetcher stay in the app layer (`iam/shared`), never in
`@aurora` — honoring `HR-PORTS-001` (no `@aurora` → app dependency). Decided in favor of native
because it removes `Injector`/`Subscription` and keeps the component idiomatic; the fallback
exists because this is the only truly unproven primitive in the codebase.

### D2 — Nested `user`: kept always-present in the model, nulled only at submit

The `user` sub-group becomes a **non-null nested object inside the `linkedSignal` model at all
times** (`signalForm.user.name`, `signalForm.user.password`, …). It is set to `null` only when
assembling the SERVICE payload in `submit()`. Keeping it always-present sidesteps the untested
"null sub-tree" field-access risk while preserving the natural domain shape (the emitted
`IamAccount` carries a nested `user`). USER-only validators are gated with
`{ when: () => model().type === 'USER' }`. **Alternative considered:** a flat model with a
`user_` prefix and reassembly at submit — rejected as less faithful to the domain and noisier in
the template, kept only as a fallback if nested `[formField]` binding misbehaves.

### D3 — Edit-mode `type` lock: `readonly()` over `disabled()`

Lock `type` in edit mode with Signal Forms `readonly(path.type, { when: () => mode() === 'edit' })`.
`readonly()` keeps the value in the model and therefore in the submitted payload — matching the
original intent (lock the UI, keep the value). `disabled()` is rejected because SF excludes a
disabled field's value from submission, which would drop `type` from the edit payload.
**Fallback:** if `readonly()` is unavailable, render the `hlm-select` visually disabled gated by
`mode() === 'edit'` and keep `type` in the model (it is never re-read from the control).

### D4 — Custom validators rewritten as SF `validate()`

`passwordRulesValidator` and `matchOtherValidator` are reactive-forms `ValidatorFn`s and have no
SF equivalent. Rewrite both as SF `validate(path, ctx => ValidationError[])` callbacks that read
sibling/own values from `model()` directly (the match check reads `model().user.password`
vs `model().user.repeatPassword`). Emit stable `kind`s (`passwordRule`, `matchOther`) and
register them in the validation-message rules registry consumed by `ValidationMessagePipe` so
messages render. These stay local to the IAM area (`HR-MODES-001`, Solution-mode YAGNI). The
USER-scoped rules carry `{ when: () => model().type === 'USER' }`; the new-mode `required`
carries `{ when: () => model().type === 'USER' && mode() === 'new' }` (precedent:
`application-form.component.ts` conditional `required`).

### D5 — Multi-selects, error display, imports

`tenantIds` / `roleIds` / `tags` / `scopes` move from `hlm-select-multiple` to
`au-multiple-search-select [formField]` with `[options]="opts() | toOptions: 'name'"`. Errors
move to the `@for (error of signalForm.x().errors(); track error.kind)` idiom with
`ValidationMessagePipe` (drop `ValidationMessageLegacyPipe`). Imports use public barrels only
(`@aurora`, `@spartan-ng/helm/*`, `@angular/forms/signals`) per `HR-BARRELS-001`. The file is
edited in place as the `excludedFiles` override — no shadow module (`HR-CODEGEN-001`).

### D6 — Test strategy and runner (test-first)

Tests are written **before** the implementation (red → green → refactor), one test per scenario
in `specs/iam-account-form/spec.md`. Runner: **`pnpm --filter aurora-front test`** (builder
`@angular/build:unit-test`, Vitest), scoped to `account-form.component.spec.ts`. Template to
mirror: `o-auth/scope/features/scope-form.component.spec.ts` (the "Signal Forms pilot" spec) for
`TestBed` setup of a Signal Forms component. Async uniqueness tests mock the GraphQL uniqueness
query; the suite asserts: required-by-type, edit-mode lock keeps `type` in payload, async
uniqueness (duplicate rejected / own value accepted in edit), password rules + match, name/
surname required for USER, and submit sanitization + UUID generation. Each test must fail if the
covered behavior is broken (no tautological assertions on mocks).

## Risks / Trade-offs

- **Native `validateAsync` unproven in this repo** → Mitigation: D1 fallback to the compat bridge
  scoped to two fields; resolve in the first apply task (spike the async path before the rest).
- **Nested `user` field-access untested in admin forms** → Mitigation: D2 keeps `user` non-null
  always; flat-prefix fallback documented.
- **Behavior drift during a large rewrite** (the real danger of a refactor) → Mitigation: the
  spec-derived test suite is written first and is the acceptance gate; `judgment-day` dual review
  runs before archive, judging test quality (would each test fail if the logic broke?).
- **New error `kind`s not rendering** if the message registry entry is missing → Mitigation: D4
  registers `passwordRule`/`matchOther`; a test asserts the messages surface.

## Migration Plan

1. Spike D1 (native async) in a throwaway branch slice to confirm the primitive; pick native or
   the compat fallback. 2. Write the failing spec suite (D6). 3. Rewrite the component
   (model → schema → template → submit). 4. Register new message `kind`s. 5. Green the suite +
   typecheck/build (`pnpm --filter aurora-front build`). 6. `judgment-day` dual review; fix
   confirmed findings. **Rollback:** revert the single component (+ spec + registry entry); the
   public API is unchanged so no consumer migration is needed.

## Open Questions

- Does the project's Angular version expose `validateAsync` + a clean Apollo→`resource` bridge,
  or is the compat path required? Resolve in apply step 1 (the D1 spike); does not block planning.
