# Tasks

TDD is mandatory for every task that writes hand-written logic: write the failing test, run it and see it fail,
then implement (red → green → refactor, `superpowers:test-driven-development`). Unit runner:
`pnpm --filter aurora-back test <path>`; e2e: `pnpm --filter aurora-back test:e2e <file>`.

## 1. Outbound mailbox port: html or text

- [x] 1.1 RED: add a type-level test beside `backend/src/@bridges/tools/mailbox/ports/tools-mailbox-sender.port.ts` (`// @ts-expect-error` on a mail with neither `html` nor `text`; plain assignments for html-only, text-only and both) and a case in `tools-mailbox-sender.service.spec.ts` (real-mailer block) that sends a text-only mail typed WITHOUT `as never`; verify it fails to compile with `pnpm --filter aurora-back exec tsc --noEmit -p tsconfig.json`
- [x] 1.2 GREEN: replace the required `html` of `ToolsMailboxOutgoingMail` with the envelope + `html | text` union of design D6, rewrite the port comment (no "html is required" reason), keep the field-by-field forwarding in `tools-mailbox-sender.adapter.ts` and `mailFields`; verify `tsc --noEmit` passes and `pnpm --filter aurora-back test src/@app/tools/mailbox/ src/@bridges/tools/mailbox/` is green
- [x] 1.3 Update the send-port section of `backend/.claude/skills/catalyst-tools/SKILL.md` (~line 597: signature line and the "`html` is required…" paragraph) to state html, text or both, and that a provider failure surfaces as a category even when the mailer wraps it; verify by re-reading the section against spec `tools-mailbox-catalog`

## 2. Tools sender: `send()` and the typed-error mapping

- [x] 2.1 RED: in `tools-mailbox-sender.service.spec.ts`, replace the mock-based error-mapping cases (`send` and `sendUnsaved`) with cases through the REAL `MailerService` whose descriptor `createTransport` returns a `TestMailbox` armed with `failNext(…)`: nodemailer-shaped `EAUTH` (535, server reply containing `TOP-SECRET-PASSWORD`) → `INVALID_CREDENTIALS`; `MailboxReaderError(INVALID_CREDENTIALS)` raised by the transport → the same code passes through; `ECONNECTION` → `PROVIDER_UNAVAILABLE`; each asserts no secret in the message and `cause` undefined. Switch the mock from `sendMail` to `send`. Verify the wrapped-`MailboxReaderError` case fails against today's code
- [x] 2.2 GREEN: in `tools-mailbox-sender.service.ts` call `mailerService.send({...})` in `send` and `sendUnsaved`, and implement `toSenderError` per design D5 (pass-through, unwrap a `MailerError` whose `cause` is a `MailboxReaderError`, `MailerError` + `EAUTH` → `INVALID_CREDENTIALS`, else `PROVIDER_UNAVAILABLE`); keep the `@rule BR-TOOLS-MAILBOX-001` / `-004` / `-006` citations on the touched functions; verify `pnpm --filter aurora-back test src/@app/tools/mailbox/` is green
- [x] 2.3 Rename the `sendMail` mock to `send` in `backend/test/acceptance/tools/mailbox-unsaved-connection-test.e2e-spec.ts`; verify `pnpm --filter aurora-back test:e2e test/acceptance/tools/mailbox-unsaved-connection-test.e2e-spec.ts` is green

## 3. Mail-class convention in the project-structure skill

- [x] 3.1 Add a "Mail classes — shape and placement" section to `backend/.claude/skills/catalyst-project-structure/SKILL.md` (shape: `@Injectable()`, `implements Mailable<TData>`, `render` returns `{ subject, template, context }` with the subject translated inside; registered as a provider of the BC composition root; sent by class with `mailerService.send(Cls, { to, data })`; the three placement tiers and the `@bridges` port rule; no `<module>/shared/mails/`; naming `<bc>-<name>.mail.ts`), plus a branch in "I need a new file. Where does it go?" pointing to it; verify the tree routes a mail to the section and the section matches spec `backend-mail-classes`
- [x] 3.2 Run the `catalyst-update-skill-registry` skill (`.claude/skills/catalyst-update-skill-registry/SKILL.md`) for the two edited skills (this one and `catalyst-tools`); verify `.claude/skills/REGISTRY.md` is regenerated and `git diff` shows only the expected entries

## 4. iam: password-reset mail class

- [x] 4.1 RED: write `backend/src/@app/iam/user/application/mails/iam-password-reset.mail.spec.ts` — with a stub `I18nService`, `render(data)` returns subject `t('iam.PasswordRecovery', { lang })`, template `forgot-password.mjml`, and context `{ lang, resetLink, username, email, validHours }`; verify it fails (class missing)
- [x] 4.2 GREEN: create `iam-password-reset.mail.ts` (`IamPasswordResetMail`, `IamPasswordResetMailData`) and register it in the customization region of `backend/src/@app/iam/user/index.ts` (import + `IamUserServices` array, design D2); verify the spec passes
- [x] 4.3 RED: update `iam-send-password-reset-email.service.spec.ts` so the mailer mock exposes only `send`, and assert `send(IamPasswordResetMail, { to: email, data: { lang, resetLink, username, email, validHours } })` with no `idempotencyKey`, plus the existing never-rejects and no-token-in-log cases; verify it fails against today's service
- [x] 4.4 GREEN: change `iam-send-password-reset-email.service.ts` to build the data and call `send(IamPasswordResetMail, …)`; drop its `I18nService` dependency; keep `@rule BR-IAM-USER-007` reasoning (fire-and-forget, never rejects) and add the citation in its JSDoc; verify `pnpm --filter aurora-back test src/@app/iam/user/` is green
- [x] 4.5 Rewrite the mail capture of `backend/test/acceptance/iam/password-reset.e2e-spec.ts` per design D8 (`new TestMailbox()` + `overrideProvider(MAILER_OPTIONS)`, link from `captured.context.resetLink`, assert `captured.mailable === IamPasswordResetMail`, keep the polling for the fire-and-forget mail, header states the `MAILER_ENABLED=true` precondition); verify `pnpm --filter aurora-back test:e2e test/acceptance/iam/password-reset.e2e-spec.ts` is green

## 5. business-partner-portal: notice mail class, idempotency key and PDF forward

- [x] 5.1 RED: write `backend/src/@app/business-partner-portal/shared/mails/business-partner-portal-notice.mail.spec.ts` — with an invoice: subject key `businessPartnerPortal.notice.subject.<type>` with `{ invoiceNumber }`, body key `...body.<type>`, template `business-partner-portal-notice.mjml`, context `{ lang, contactName, bodyKey, invoice }`; without an invoice: the `...WithoutInvoice` keys and `invoice: null`; verify it fails
- [x] 5.2 GREEN: create `business-partner-portal-notice.mail.ts` (`BusinessPartnerPortalNoticeMail` + data type), `shared/mails/index.ts`, re-export it from `@app/business-partner-portal/shared/index.ts`, and register the class in the customization region of `backend/src/@api/business-partner-portal/business-partner-portal.module.ts` next to the notice service; verify the spec passes and `tsc --noEmit` is green
- [x] 5.3 RED: update `business-partner-portal-notice-notification.service.spec.ts` (mock exposes only `send`): one `send(BusinessPartnerPortalNoticeMail, { to, data, idempotencyKey })` per subscribed contact; the key differs between two contacts of one call and between two calls for the same contact (per-call `occurrenceId`, design D7), and contains no e-mail address; a failure for one contact is logged and the next contact is still sent; verify it fails against today's service
- [x] 5.4 GREEN: add `id` to `BusinessPartnerPortalNoticeInvoice`, pass it from the four callers (`...state-entered.service.ts`, `...hold-releaser.service.ts`, `...archive.worker.ts`; the mailbox-ingestion caller sends no invoice), and change the notice service to `send(BusinessPartnerPortalNoticeMail, …)` with the key of design D7; drop its `I18nService` dependency; keep `@rule BR-BPP-LEGAL-ENTITY-004` where the ingestion caller cites it; verify `pnpm --filter aurora-back test src/@app/business-partner-portal/` is green (callers' specs updated for the new `id` field)
- [x] 5.5 RED → GREEN: in `business-partner-portal-purchase-invoice-header-pdf-forwarder.service.spec.ts` switch the mock to `send` and assert the same options (to, subject, text, attachment); then change the forwarder to `mailerService.send({...})`; verify the spec passes and the `PDF_FORWARD_FAILED` trace case still records the cause

## 6. Specs and scaffold mirrors

- [x] 6.1 Edit the Purpose paragraph of `openspec/specs/backend-mailer-templating/spec.md` to name the hand-written `MjmlHandlebarsAdapter` instead of NestJS's `MjmlAdapter` (a delta cannot carry a Purpose); verify `openspec validate backend-mailer-templating --type spec --strict` passes
- [x] 6.2 Verify no legacy send remains: `grep -rn "\.sendMail(" backend/src backend/test` returns only nodemailer transporter calls and the Graph `/sendMail` URL in `@aurora/modules/mailbox/` (none on `MailerService`)
- [x] 6.3 Regenerate the scaffold mirrors with `node scripts/packager/publish.mjs` and check the diff touches only `packages/cli/src/templates/backend/{application,packages/identity,packages/tools}/` files of this change (no BPP mirror exists); verify `pnpm test:packager` is green
- [x] 6.4 Run Prettier from inside `backend/` on every touched backend file (`pnpm exec prettier --write <files>`), then `pnpm hr:lint-barrels` and `pnpm --filter aurora-back exec tsc --noEmit -p tsconfig.json`; verify all three exit 0 and Prettier leaves no further diff
- [x] 6.5 Run the scoped suites `pnpm --filter aurora-back test src/@app/iam/user/ src/@app/business-partner-portal/ src/@app/tools/mailbox/ src/@aurora/modules/mailer/ src/@bridges/tools/mailbox/` and both e2e files; verify all green

## 7. Process and business-rule checks

- [x] 7.1 Run `/processes:check` and `/business-rules:check` on the working tree for `iam`; record "sin cambios" or the updated ids (T-505 AC #9) — result: sin cambios (processes and rules of iam)
- [x] 7.2 Run `/processes:check` and `/business-rules:check` on the working tree for `business-partner-portal`; record the result (T-505 AC #10) — result: sin cambios (processes and rules of business-partner-portal)
- [x] 7.3 Run `/processes:check` and `/business-rules:check` on the working tree for `tools`; record the result (T-505 AC #11) — result: sin cambios; optional upkeep only: stale `Implementa` line pointers in `blueprint/tools/business-rules/mailbox.md`

## 8. Verification gates

- [x] 8.1 SPEC CONFORMITY (fresh context, read-only verifier, not the implementer): walk every requirement and scenario of the delta specs `backend-mail-classes`, `backend-mailbox-sending`, `tools-mailbox-catalog` and `backend-mailer-templating`, classify each as implemented / partial / missing with file:line and covering test; send any partial or missing item back to its group before 8.2 — result: 4 partial items; 3 closed with tests in a66bfecd8; the type-level "no body" check is enforced by `tsc --noEmit -p tsconfig.json` locally but no CI step type-checks specs (recorded in T-505, no new CI step)
- [x] 8.2 SECURITY REVIEW (fresh context, not the implementer): `/security-review` over the change's diff — it touches the password-reset link mail (`iam`) and the classification of mailbox credential failures (`tools`); fix confirmed findings before 8.3 — result: no high-confidence vulnerabilities
- [ ] 8.3 FINAL VERIFICATION (fresh context, not the implementer): `judgment-day` with two blind judges → orchestrator verifies every severe finding → fix → one scoped re-judge, plus `/code-review high` because the diff touches `packages/`; the judges also check test quality ("would this test fail if the logic broke?")

## Workflow follow-up

- Archive with `/openspec-archive-change` after review; the proposal declares no rule change, so `/business-rules:promote` is expected to report "sin cambios" (record it in T-505).
- The change touches `.claude/` skills and the CLI scaffold: document it with `catalyst-docs-from-spec` in the docs project and record the docs PR number (or "sin cambios") in T-505.
