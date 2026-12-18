# Design

## Context

See proposal.md (Why). The state that shapes the approach, measured in `backend/node_modules/@nestjs-modules/mailer`
4.0.0 (`dist/mailer.service.js` unless noted):

- `send(mail, options)` accepts a mail class, a mail-class instance, or plain options. For a class,
  `resolveMailable` first tries `moduleRef.get(cls, { strict: false })` (the whole application), and on failure
  `instantiateMailable` builds it by hand from its `design:paramtypes`, each resolved with the same
  `moduleRef.get(…, { strict: false })`; a missing dependency throws a `ReferenceError` at send time. The resolved
  instance is cached per class.
- `composeMailable` calls `render(data, { locale, to })` and merges the result with the delivery options
  (`to`, `idempotencyKey`, …); `Mailable<TData>.render` returns `MailableContent`
  (`subject | html | text | template | context | …`).
- Error wrapping: `sendNow` throws the raw error when `progress.attempt === 0` (failures in content preparation,
  message validation, transporter selection) and `toMailerError(error)` otherwise (any failure raised by the
  transport). `toMailerError` (`dist/errors/to-mailer-error.js`) keeps `code` on the SMTP, connection and generic
  branches, sets `code: 'ETIMEDOUT'` on the timeout branch, and always keeps the original as `cause`.
- `idempotencyKey` only derives `messageId = <sha256(key)[0:32]@<domain of from or defaults.from>>`
  (`dist/utils/recipients.js`). No store, no dedupe. With a `messageId`, `wouldDuplicate` stops refusing the retry
  of a failure that may have been delivered (timeout, dropped connection); the default policy is 3 attempts
  (`dist/utils/retry.js`).
- Text-only mail: the template compile step is skipped when `html` is set, or when there is no `template` and
  `text` is set; `textFromHtml` (default on) derives `text` from `html`.
- `MailerTestModule.register(options)` is a `@Global` dynamic module with its OWN `MailerService` whose transport
  is a fresh `TestMailbox`, `retry: false`. `TestMailbox` records each mail as a `CapturedMail` with `context`,
  `template`, `mailable`, `messageId`, and offers `failNext(error)`, `find`, `assertSent`, `clear`.
- `MailerCLientModule.forRootAsync()` returns a bare module unless `MAILER_ENABLED === 'true'`; when enabled it
  imports `I18nModule.forRoot` and `MailerModule.forRootAsync` (global `MailerCoreModule`, token `MAILER_OPTIONS`).
  `I18nService` therefore exists only with the mailer enabled — the same precondition `iam` and BPP already have
  (both inject `MailerService` without `@Optional`).
- Nest's `overrideModule` matches a module by identity (`node_modules/@nestjs/core/scanner.js`,
  `getOverrideModuleByModule`): a dynamic module returned by `forRootAsync()` is a new object on every call and
  cannot be targeted from a test.
- The Microsoft 365 outbound transport (`@aurora/modules/mailbox/outbound/microsoft-365/microsoft-365-transport.ts`)
  raises `MailboxReaderError(INVALID_CREDENTIALS)` from inside `send`, so mailer 4 wraps it (attempt ≥ 1) into a
  generic `MailerError` with `code: 'INVALID_CREDENTIALS'` and the original as `cause`. Today's `toSenderError`
  sees neither a `MailboxReaderError` nor `EAUTH` and answers `PROVIDER_UNAVAILABLE`: a latent regression since
  T-479, visible in the outbound test's `errorCode`.

## Goals / Non-Goals

**Goals:**

- One send entry point and one mail shape for template mails, aligned with the official `@nestjs/mail` model.
- A mail that cannot get its dependencies fails at boot.
- Error categories of the outbound port survive mailer 4 wrapping, tested through a real `MailerService`.

**Non-Goals:**

- No queue (`MailerQueueModule`), outbox, failover or retry-policy configuration change.
- No change to templates (`*.mjml`), i18n keys, recipients or who receives which notice.
- No change to `@aurorajs.dev/core-back` or to any `.eta` template.

## Decisions

### D1 — Template mails are mail classes sent by class

`IamPasswordResetMail implements Mailable<IamPasswordResetMailData>` and
`BusinessPartnerPortalNoticeMail implements Mailable<BusinessPartnerPortalNoticeMailData>`, both `@Injectable()`,
inject `I18nService`, and return `{ subject, template, context }`. The subject keys, template names (with the
explicit `.mjml` extension) and context shapes move unchanged from today's services. The senders call
`mailerService.send(IamPasswordResetMail, { to, data })`.

- Data carries the resolved `lang` (iso6392). The services keep resolving the language from `CoreGetLangsService`
  / `CoreGetFallbackLangService`, because the language is a fact of the recipient, not of the mail.
- Alternative rejected: keep `sendMail` with options. It leaves subject, template and context spread over each
  caller and diverges from the mailer 4 / `@nestjs/mail` model the owner chose to adopt.

### D2 — Mail classes are registered as providers of their BC composition root

Mailer 4 does not require registration (Context). The design registers each mail class anyway:
`IamPasswordResetMail` in the `IamUserServices` array of `@app/iam/user/index.ts` (customization region, spread
into `@api/iam/iam.module.ts`), `BusinessPartnerPortalNoticeMail` in the customization region of
`@api/business-partner-portal/business-partner-portal.module.ts`, next to the notice service.

- Why: `moduleRef.get(cls, { strict: false })` then finds the singleton Nest already built, so a missing
  dependency fails the boot (golden rule 2: the problem surfaces where it is born) instead of the first send, which
  for the notice runs inside a worker that swallows mail errors.
- The send still passes the CLASS, the official form; the registration only changes where the instance comes from.
- Alternative rejected: rely on `instantiateMailable`. It works, but a wrong dependency becomes a logged
  `ReferenceError` on the first mail, possibly in production.

### D3 — Placement convention

As stated in spec `backend-mail-classes` ("A mail class lives where its senders live"). Files:
`@app/iam/user/application/mails/iam-password-reset.mail.ts` (one module sends it) and
`@app/business-partner-portal/shared/mails/business-partner-portal-notice.mail.ts` (archive worker, mailbox
ingestion and purchase-invoice-header flows send it). Naming: `<bc>-<name>.mail.ts`, class `<Bc><Name>Mail`.

- `application/mails/` is a folder because `application/` holds intention folders (`create/`, `forgot-password/`,
  …); a loose file would break that reading.
- No `<module>/shared/mails/`: a module-level `shared/` contradicts "used by one module".
- Barrels: `shared/mails/index.ts` re-exported by `@app/business-partner-portal/shared/index.ts` (the two-barrel
  rule of `shared/`); `application/mails/` is imported by the module barrel like the other `application/` files.
  The notice service keeps the deep-import style its header comment justifies (barrel cycle at boot).
- Cross-BC: the mail stays with its content owner; another BC asks through a `@bridges` port (HR-BRIDGES-004).
- Documented in `backend/.claude/skills/catalyst-project-structure/SKILL.md` as a new section plus a branch in the
  "I need a new file. Where does it go?" tree, then `catalyst-update-skill-registry`. The scaffold copy of that skill
  (`packages/cli/src/templates/backend/application/.claude/skills/…`) is refreshed by the packager.

### D4 — Every send through `send()`

The PDF forwarder and the two `ToolsMailboxSenderService` paths (`send`, `sendUnsaved`) call
`mailerService.send({ … })` with the same options they pass today. Behaviour is identical (`send` with options
delegates to `sendMail`); the point is one entry point to search, mock and review.

### D5 — `toSenderError` maps typed errors and unwraps a wrapped port error

```
MailboxReaderError                                   → pass through
MailerError whose cause is a MailboxReaderError      → pass the cause through
MailerError with code === 'EAUTH'                    → INVALID_CREDENTIALS
anything else                                        → PROVIDER_UNAVAILABLE
```

The new messages stay the two fixed strings of today and the error carries no `cause` (BR-TOOLS-MAILBOX-001).

- The second branch fixes a regression on main since T-479 (Context: the Microsoft 365 refusal is wrapped by
  mailer 4 into a `MailerError` with `code: 'INVALID_CREDENTIALS'` and the `MailboxReaderError` as `cause`), and
  keeps the existing scenario "The identity provider rejects the client secret" of `backend-mailbox-sending` true.
- A raw error with `code: 'EAUTH'` (attempt 0) cannot happen — authentication runs inside the transport — so the
  `instanceof MailerError` guard drops no real case.
- **Test strategy:** the mapping is exercised through a REAL `MailerService` (the existing "with the real platform
  mailer" block of `tools-mailbox-sender.service.spec.ts`), with the descriptor's `createTransport` returning a
  `TestMailbox` armed with `failNext(…)`: a nodemailer-shaped `{ code: 'EAUTH', responseCode: 535, response: '…secret…' }`,
  a `MailboxReaderError(INVALID_CREDENTIALS)`, and an `ECONNECTION` error. A mock that rejects `send` with a raw
  error would test a shape mailer 4 never produces at attempt ≥ 1, so the mock-based mapping tests are replaced,
  not kept.

### D6 — The port takes html, text or both

```ts
type ToolsMailboxOutgoingBody =
  | { html: string; text?: string }
  | { text: string; html?: string };
export type ToolsMailboxOutgoingMail = ToolsMailboxOutgoingEnvelope & ToolsMailboxOutgoingBody;
```

`ToolsMailboxOutgoingEnvelope` holds `to`, `cc`, `bcc`, `replyTo`, `subject`, `attachments`. The adapter and
`mailFields` keep forwarding field by field (BR-TOOLS-MAILBOX-004). A compile-time test (`// @ts-expect-error` on a
mail with neither body) proves the union. The comment on the port and `catalyst-tools` SKILL.md (send-port section)
lose the "html is required" explanation, which mailer 4 made false (Context, text-only).

### D7 — `idempotencyKey` is not used

No send passes an `idempotencyKey`. A key only derives a `Message-ID`, but that changes the retry decision: mailer 4's
`wouldDuplicate` (`mailer.service.js`) refuses to retry a failure that may have been delivered (`ETIMEDOUT`,
`ECONNRESET` after the data) only while the mail has no `messageId`. With a key the mailer retries up to three times,
and the BPP notice is awaited inline by the hold releaser and the state-entered service, so one contact could block an
invoice transition for several socket timeouts and still receive a second copy. Without a key nodemailer mints a random
128-bit `Message-ID` per mail and the mailer retries only failures that were not delivered. The delta requirement states
the resulting behaviour (ambiguous failure: not retried, logged, next contact still sent).

- Alternative rejected: a per-occurrence key (`invoiceId:contactId:type:uuid`). It protects only the mailer's own
  retries and gives the receiver nothing to dedupe against, while still enabling the blocking retries above.
- Consequence: `BusinessPartnerPortalNoticeInvoice` gets no `id` and the callers add nothing.

### D8 — The password-reset e2e captures mail with `TestMailbox`

`MailerTestModule` cannot be mounted INTO the `AppModule` graph as a replacement (Context: `overrideModule` cannot
target the `forRootAsync()` object, and a second global `MailerService` makes resolution order-dependent), and a
`MailerService` taken from a separate `MailerTestModule` container cannot resolve `IamPasswordResetMail`'s
`I18nService`. The e2e therefore keeps the real mailer of the app and replaces only its options, with
`TestMailbox` as the transport:

```ts
const testMailbox = new TestMailbox();
Test.createTestingModule({ imports: [AppModule] })
  .overrideProvider(MAILER_OPTIONS)
  .useValue({ transport: testMailbox, retry: false, defaults: { from: 'no-reply@e2e-password-reset.test' } })
```

The link is read from `captured.context.resetLink`, and the suite asserts `captured.mailable === IamPasswordResetMail`.
The poll for the fire-and-forget mail stays (`testMailbox.filter({ to })` instead of the hand `Map`). The suite
keeps its existing precondition `MAILER_ENABLED=true` and says so in its header. The unsaved-connection e2e of
`tools` only renames its mock method from `sendMail` to `send`; it never builds a real mailer.

### D9 — Specs, skill and mirrors

- `backend-mailer-templating`: requirements re-worded to the hand-written adapter (delta); its Purpose paragraph
  (still naming NestJS's `MjmlAdapter`) is edited in `openspec/specs/backend-mailer-templating/spec.md` at apply time,
  since a delta cannot carry a Purpose.
- Mirrors: `node scripts/packager/publish.mjs` refreshes `packages/cli/src/templates/backend/{application,packages/identity,packages/tools}/`
  (iam user barrel and mail, iam e2e, tools sender service/port/adapter and its specs, unsaved e2e, the two skills).
  BPP has no mirror. CI `cli-template-drift-check` and `pnpm test:packager` must pass.

### Test strategy and runner

Runner: `pnpm --filter aurora-back test <path>` (Vitest), e2e `pnpm --filter aurora-back test:e2e <file>`.
Test-first per unit:

- Mail classes: unit specs with a stub `I18nService` asserting subject key + args, template and context
  (would fail if a key, the template name or a context field changed).
- Sending services: assert `send` is called with the class, `to` and `data`, and no `idempotencyKey`; `sendMail` is
  absent from the mock so a stray call throws. For the notice, a real-mailer test proves that a timed-out send is
  not retried (D7).
- `toSenderError`: D5 test strategy.
- Port union: type-level test.
- E2E: D8.

## Risks / Trade-offs

- [The mail class needs `I18nService`, present only with the mailer enabled] → No new precondition: `iam` and BPP
  already fail to boot without `MailerService`. Registration (D2) makes the failure explicit at boot.
- [Changing the error mapping changes what the outbound test reports for Microsoft 365] → It returns to the
  pre-T-479 answer (`INVALID_CREDENTIALS`), which the spec already states.
- [Default mailer retries (3) now apply to every send] → Already true since T-479; this change adds no retry. No send
  passes a key, so a send that may have been delivered is never retried (D7).
- [Mirror drift] → packager run plus `pnpm test:packager` are explicit tasks.

## Migration Plan

Code-only change, no data or configuration migration. Rollback is a revert of the PR.
