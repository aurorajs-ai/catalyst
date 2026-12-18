# Proposal

Backlog task: **T-505**. Follow-up of T-479 (PR #876, upgrade to `@nestjs-modules/mailer` 4.0.0).

## Why

The backend runs on mailer 4 but still uses it with the v2 shape: five `MailerService.sendMail()` calls with
inline options, an error mapping that reads only `error.code` of a raw nodemailer error, an e2e that replaces
`MailerService` with a hand-written `sendMail` mock, and an outbound mailbox port that requires `html` for a reason
mailer 4 no longer has. Mailer 4 wraps transport failures in typed `MailerError`s, which already degrades one case
silently: a Microsoft 365 mailbox whose client secret is refused now reports `PROVIDER_UNAVAILABLE` instead of
`INVALID_CREDENTIALS`. The specs also describe the built-in `MjmlAdapter`, which T-479 replaced with a hand-written
adapter. Adopting the mailer 4 model now — mail classes compatible with the official `@nestjs/mail` package — sets
the convention before more mails are written in the old shape.

## What Changes

- Every backend send goes through `MailerService.send()`; no `MailerService.sendMail()` call remains in backend
  source or tests.
- The two template mails become mail classes (`Mailable<TData>`, `@Injectable()`, `render(data)` returning
  `{ subject, template, context }` with the subject translated inside): `IamPasswordResetMail` in
  `@app/iam/user/application/mails/` and `BusinessPartnerPortalNoticeMail` in
  `@app/business-partner-portal/shared/mails/`.
- A placement convention for mail classes is documented in the `catalyst-project-structure` backend skill and
  routed from its "I need a new file. Where does it go?" decision tree.
- The BPP notice is sent without an `idempotencyKey` (design D7): a key would make the mailer retry sends that may
  have been delivered.
- `toSenderError` in `tools` maps mailer 4 typed errors, including a port error the mailer wrapped.
- **BREAKING (type only)**: `ToolsMailboxOutgoingMail` requires `html` OR `text` (at least one) instead of a
  required `html`. Every current consumer sends `html`, so none breaks; a consumer may now send text-only mail.
- The password-reset e2e captures mail with the library's `TestMailbox` instead of a hand mock of `sendMail`.
- Specs `backend-mailbox-sending`, `tools-mailbox-catalog` and `backend-mailer-templating`, and the `catalyst-tools`
  skill, describe the mailer 4 behaviour.
- The scaffold mirrors under `packages/cli/src/templates/backend/` are regenerated with the packager.

## Capabilities

### New Capabilities

- `backend-mail-classes`: how the backend composes and sends a mail through the platform mailer — mail classes for
  template mails, the single `send()` entry point, where a mail class lives, and the behaviour of a notice
  whose delivery fails in an ambiguous way (not retried).

### Modified Capabilities

- `backend-mailbox-sending`: the outbound port accepts a mail with an HTML body, a text body or both, instead of
  requiring HTML.
- `tools-mailbox-catalog`: the outbound port requirement drops the required HTML body; a refused credential keeps
  its category when the platform mailer wraps the transport error.
- `backend-mailer-templating`: the template adapter is the hand-written `MjmlHandlebarsAdapter`, not the built-in
  `MjmlAdapter`.

## Processes affected

None. No process of `iam`, `business-partner-portal` or `tools` (`blueprint/<bc>/processes.yaml`) names the
password-reset mail, the notice mail or the outbound mailbox send; the observable flow of each is unchanged.

## Business rules affected

- `BR-IAM-USER-007` — mantiene: the reset request still answers without waiting for the mail; the send stays
  fire-and-forget.
- `BR-TOOLS-MAILBOX-001` — mantiene: secrets still never reach an error; the new mapping keeps only a category.
- `BR-TOOLS-MAILBOX-004` — mantiene: the mailbox address stays the only sender; the port still forwards fields one
  by one.
- `BR-TOOLS-MAILBOX-006` — mantiene: the unsaved outbound test still writes nothing and quotes no secret.
- `BR-BPP-LEGAL-ENTITY-004` — mantiene: the incomplete-configuration notice still fires on the mailbox transition;
  only its composition changes.

No new rules.

## Harness rules applicable

- `HR-BARRELS-002` — COMPLY: the `@bridges/tools/mailbox` barrel keeps exposing only contracts; the port type changes
  in place.
- `HR-BARRELS-005` (informational) — COMPLY: each new `mails/` folder gets an `index.ts` barrel, re-exported from the
  module or `shared` barrel; deep imports kept only where an existing cycle comment already justifies them.
- `HR-CODEGEN-001` — COMPLY: `@api/iam/iam.module.ts` and `@api/business-partner-portal/business-partner-portal.module.ts`
  are generated and edited in place inside their customization regions.
- `HR-FLOWS-001` — COMPLY: no new flow or composite handler; mail classes are providers of the existing BC modules.
- `HR-MODULES-001` — COMPLY: no new module; mail classes register in each BC's single composition root.
- `HR-ACL-001` — COMPLY: no `as unknown as` cast; the html-or-text union is a real type.
- `HR-BRIDGES-004` — COMPLY: the notice mail stays in `business-partner-portal`; no `@app` imports another BC's `@app`.
- `HR-PERSISTENCE-001` — COMPLY: no persistence delta is computed.

## Impact

- Code: `backend/src/@app/iam/user/application/` (forgot-password service + new `mails/`),
  `backend/src/@app/business-partner-portal/shared/` (notice service + new `mails/`),
  `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/` (PDF forwarder),
  `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.ts`,
  `backend/src/@bridges/tools/mailbox/` (port type, adapter), the two BC composition roots, their specs, and the
  e2e suites `test/acceptance/iam/password-reset.e2e-spec.ts` and
  `test/acceptance/tools/mailbox-unsaved-connection-test.e2e-spec.ts`.
- Docs: `backend/.claude/skills/catalyst-project-structure/SKILL.md`, `backend/.claude/skills/catalyst-tools/SKILL.md`,
  `.claude/skills/REGISTRY.md` (regenerated).
- Scaffold: mirrors under `packages/cli/src/templates/backend/{application,packages/identity,packages/tools}/`,
  regenerated by `node scripts/packager/publish.mjs`. No `.eta` template generates mailer code; BPP has no mirror.
- Dependencies: none added or removed. `@aurorajs.dev/core-back` is not touched.
- Out of scope: dev-dependency audit alerts (T-504); the `MailerCLientModule` class-name typo.
