## 1. Test-first: mailer module wiring (TDD red)

- [x] 1.1 Write a FAILING unit test `backend/src/@aurora/modules/mailer/mailer-client.module.spec.ts` (runner: `pnpm --filter aurora-back test`, scope to this file). Cover: (a) with `MAILER_ENABLED !== 'true'`, `forRootAsync()` returns a bare module with no `imports`; (b) with `MAILER_ENABLED === 'true'`, the configured template adapter is an instance of `MjmlAdapter`; (c) the `t` i18n helper is registered (assert on the helper-assembly the factory builds — `t` is a function — not on `MjmlAdapter` privates). The test MUST fail against the current `HandlebarsAdapter` setup.
- [x] 1.2 Run the scoped test and CONFIRM it fails for the right reason (red).

## 2. Dependencies and supply-chain gate

- [x] 2.1 In `backend/package.json`: remove the `handlebars-helpers` dependency and add `mjml` at `^5.3.0`.
- [x] 2.2 Run `pnpm install` (backend workspace) to regenerate the lockfile.
- [x] 2.3 GATE: inspect the new transitive tail introduced by `mjml@5` (e.g. `pnpm --filter aurora-back why <suspect>` / lockfile diff). If `mjml@5` reintroduces a deprecated tail comparable in severity to the removed `handlebars-helpers` tail (security-deprecated `lodash.*`, abandoned highlighter, etc.), STOP and surface it for an explicit decision before continuing. Otherwise record that the tail is clean and proceed.

## 3. Implementation: adopt MjmlAdapter (TDD green)

- [x] 3.1 In `backend/src/@aurora/modules/mailer/mailer-client.module.ts`: remove `import handlebarsHelpers from 'handlebars-helpers'` and the `...handlebarsHelpers()` spread. Keep `customI18nHelper` and the `I18nService` injection.
- [x] 3.2 Replace the import `HandlebarsAdapter from '@nestjs-modules/mailer/adapters/handlebars.adapter'` with `MjmlAdapter from '@nestjs-modules/mailer/adapters/mjml.adapter'`.
- [x] 3.3 Construct the adapter as `new MjmlAdapter('handlebars', { inlineCssEnabled: false }, { handlebar: { helper: { t: customI18nHelper(i18nService) } } })`. Note the SINGULAR keys `handlebar` / `helper` (verified against the installed `.d.ts` + `.js`; see design D2). Leave the template-level `options: { strict: true }` block unchanged.
- [x] 3.4 Run the scoped test from 1.1 and CONFIRM it passes (green). Run a backend typecheck.

## 4. Email templates

- [x] 4.1 Add a minimal-but-valid base MJML layout under `backend/src/assets/email/templates/` (valid `<mjml>` skeleton).
- [x] 4.2 Add one sample MJML template under the same dir that references `{{t '<key>'}}` so the i18n helper is exercised. Ensure the referenced key exists (or is sensibly absent) under `backend/src/i18n/{en,es}/`.

## 5. Verification gate (FRESH context — not the implementer)

- [x] 5.1 Medium change → run `/code-review` over the full diff in fresh context. The review MUST judge test QUALITY (would 1.1 fail if `t` were dropped or the adapter type were wrong?), the singular-keys wiring (D2), the supply-chain gate result (2.3), and HR-PORTS-001 COMPLY (no `@aurora → app` coupling introduced). Fix confirmed findings. **COMPLETED**: code-review ran; tautological t-helper test fixed and replaced with compile()-driven test proven to fail without helper slot; re-verified all 5 tests pass + build clean.

## 6. Out-of-scope follow-up (separate repo — do NOT edit here)

- [ ] 6.1 **DEFERRED / FOLLOW-UP ONLY** (do not implement in this change): port the same fix to the CLI scaffold template in the separate `aurora-catalyst-cli` repo — `aurora-catalyst-cli/src/templates/backend/.../mailer-client.module.ts(.ejs)` and the template's `package.json` (drop `handlebars-helpers`, add `mjml`). The mailer module is init-time scaffold, so a fresh `catalyst init` reproduces the old setup until the template is fixed. The CLI repo is outside this working directory and has its own CLAUDE.md. This task is tracked but explicitly deferred to a separate issue/PR in the CLI repository.
