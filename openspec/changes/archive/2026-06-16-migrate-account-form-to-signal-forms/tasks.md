## 1. Spike and failing tests (test-first)

- [x] 1.1 Spike D1: confirm native `validateAsync` + an Apollo→Signal `resource`/`rxResource` bridge works on this Angular version; decide native vs the `@angular/forms/signals/compat` fallback (scoped to `email`/`username`). Record the choice in `design.md` Open Questions.
- [x] 1.2 Write the FAILING `account-form.component.spec.ts` covering every scenario in `specs/iam-account-form/spec.md` (mirror `o-auth/scope/features/scope-form.component.spec.ts`; mock the GraphQL uniqueness query). Run `pnpm --filter aurora-front test` scoped to the file and confirm it is RED.

## 2. Model and schema

- [x] 2.1 Build the `linkedSignal` model from `initial()`/`mode()`, including the always-present nested `user` object (D2); map `tenants`/`roles` to `tenantIds`/`roleIds`.
- [x] 2.2 Define the `form()` schema: `required`/`maxLength`; conditional `required` for password/name/surname (`when: type === 'USER' (&& mode === 'new')`, D4); `readonly(path.type, { when: mode === 'edit' })` lock (D3); async uniqueness on `email`/`username` with `debounce(... , 'blur')` and edit-mode `avoidValues` (D1).
- [x] 2.3 Rewrite `passwordRulesValidator` and `matchOtherValidator` as SF `validate()` callbacks reading `model()` (D4); register the `passwordRule` and `matchOther` error `kind`s in the validation-message rules registry consumed by `ValidationMessagePipe`.

## 3. Template and submit

- [x] 3.1 Convert the template to `[formField]` bindings; replace `hlm-select-multiple` (`tenantIds`/`roleIds`/`tags`/`scopes`) with `au-multiple-search-select` + `toOptions`; switch error display to `@for (error of signalForm.x().errors(); track error.kind)` with `ValidationMessagePipe`; remove `[formGroup]`/`(ngSubmit)` from `<form>`.
- [x] 3.2 Rewrite `submit()` with the SF `submit()` helper: generate UUIDs in `new` mode (account `id`, `user.id` + `accountId`), lowercase `email`/`username`, strip `repeatPassword`, null `user` for `SERVICE` (D2).
- [x] 3.3 Port the autoselect effects (single tenant / single client in `new` mode) to `model.update(...)`; keep `onTypeChange`/`onClientChange` side-effects as `(valueChange)` outputs alongside `[formField]`.
- [x] 3.4 Remove `ReactiveFormsModule`, `FormBuilder`, `FormGroup`, `Subscription` (and `Injector` if async went native); fix imports to public barrels (`HR-BARRELS-001`). Edit the file in place — no shadow module (`HR-CODEGEN-001`).

## 4. Green and static checks

- [x] 4.1 Make the spec suite GREEN (`pnpm --filter aurora-front test` scoped to `account-form.component.spec.ts`); refactor while keeping it green.
- [x] 4.2 Typecheck/build the workspace: `pnpm --filter aurora-front build`; confirm no barrel-lint regressions.

## 5. Verification gates (FRESH context — not the implementer)

- [x] 5.1 `/security-review` over the change diff (`iam/` + client-side password handling): confirmed no new exposure — password never logged, `repeatPassword` stripped, `user` nulled for `SERVICE`, no payload leak. Verdict: clean.
- [x] 5.2 `judgment-day` dual review (Complex): two rounds. R1 found and fixed 4 real defects (tags name→UUID, dropped email format, tautological uniqueness tests, submit not awaiting async, clientId required scope). Browser verification (claude-in-chrome) then caught a CRITICAL runtime crash (NG0950: `readonly()` reads required `mode` input eagerly → blank form); fixed by making `mode` a defaulted input + keeping native `readonly()`. R2 minor: save-button now disabled while async pending; linkedSignal/autoselect `clientId` fragility documented as not user-reachable. Verified: 39/39 unit tests + browser render/console-clean/type-locked.
