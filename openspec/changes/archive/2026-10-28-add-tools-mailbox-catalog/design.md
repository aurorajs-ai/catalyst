## Context

See proposal.md (Why). Current state the design builds on:

- `@aurora/modules/mailbox/` holds the abstract `MailboxReaderService` (DI token), `MailboxConnection`
  `{ address, provider, secret }`, `MAILBOX_PROVIDER` (`MICROSOFT_365 | IMAP`) and two adapter sub-barrels:
  `microsoft-365/` (secret parser `microsoft-365-connection.ts`, token cache, `microsoft-graph-request.ts` on plain
  `fetch` with host allow-list and method-aware retries — no Graph SDK) and `imap/` (`parseImapConnection` validates
  each field and throws `MailboxReaderError(INVALID_CREDENTIALS)` naming the field; `imapflow` with `logger: false`,
  `auth: { user, pass }`).
- `@config/mailbox/` binds the port to `MailboxReaderDispatcherService`, a total `Record<MailboxProvider, …>`.
- System mail: `MailerCLientModule` (`@aurora/modules/mailer`) registers `@nestjs-modules/mailer` 2.3.7 only when
  `MAILER_ENABLED === 'true'` (otherwise it is an empty module and no `MailerService` exists). The global transport
  comes from `@config/mailer` (`MailerSMTPTransportService`, env `MAILER_*`). `MailerService` (global when enabled)
  offers `addTransporter(name, TransportType)`, `removeTransporter(name)` and `sendMail({ transporterName })`.
- `nodemailer` 9.0.1 is in the lockfile only as the resolved peer of `@nestjs-modules/mailer`; it is not a direct backend
  dependency. No Google library exists in the monorepo.
- The legal entity carries the mailbox inline; T-151 built `businessPartnerPortalBuildLegalEntityMailboxConnection`
  (READY / INCOMPLETE / UNDECRYPTABLE), the scheduler filter on `isConfigurationComplete`, the ingestion guard and
  notice, and the legal entity's `test-mailbox-connection` API (folders `Inbox` + processed folder). Business rules
  BR-BPP-LEGAL-ENTITY-002 and -003 describe that behaviour. Measured: 0 legal entities have a mailbox anywhere.
- `tools` already publishes platform-capability ports under `@bridges/tools/key-value/` (zero-leak, registered in
  `bridges.module.ts`), and ships in the `tools` and `identity` packages; `wireToolsBackend` wires its tokens,
  bridges and aggregates into an installed application.

## Goals / Non-Goals

**Goals:**

- One catalog row per address, usable by any bounded context by id, with the secret held only by `tools` (outbound)
  or handed out only through the inbound port (inbound).
- A single source of truth for each provider's secret format: the adapter's parser, reused on save.
- Deterministic, testable status transitions per direction.

**Non-Goals:**

- A system-mail Graph wrapper in `@config/mailer` (documented only), Gmail API, Graph upload sessions for messages
  above Graph's request-size limit, locking a mailbox used by several consumers, a retries framework, data
  migration, templated (MJML) bodies on the outbound port.
- Changing the four operations of `MailboxReaderService`.

## Decisions

### D1 — Naming: `tools/mailbox`, distinct from the PRD's "Buzones/Códigos"

The aggregate is `ToolsMailbox` (`blueprint/tools/mailbox.aurora.yaml`, table `tools_mailbox`). The IAG7 PRD
(`.backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md:305-329`) uses "Buzones/Códigos" for DESTINATION addresses that
receive forwarded PDFs; that concept was modelled in the rules engine (`automation/rules-engine-mailbox`, derogated
with BR-AUTOMATION-RULES-ENGINE-010) and is now a typed action parameter. A `tools/mailbox` row is a mailbox the
platform logs into. The YAML description and the `catalyst-tools` skill state the distinction so nobody links the two.

### D2 — Schema of `tools/mailbox`

Fields per the binding list, plus: `address` `varchar(128)` with `index: unique` (one row = one address; a duplicate
would split a mailbox's status in two); both secrets `encrypted` with `maxLength: 4096` (the length applies to the
plaintext; a Google service-account JSON with its PEM key is ~2 KB; the column is `text` regardless); statuses and
providers `enum` (varchar + application validation, project convention — no pgEnum, no CHECK), `readOnly: true` on
both statuses; `hasTenant: false` like key-value (platform configuration); `front.displayField: '{name} - {address}'`.
Three `additionalApis`: `tools/mailbox/test-inbound-connection` (mutation, `{ id }`),
`tools/mailbox/test-outbound-connection` (mutation, `{ id, recipient }`) and `tools/mailbox/get-secret-template`
(query, `{ direction, provider }`). Index-name lengths are checked (all under 63).

### D3 — Descriptors next to each parser; one record per direction in `@config/mailbox`

Each adapter sub-barrel exports a descriptor beside its adapter:

```ts
// @aurora/modules/mailbox (port barrel) — types only, no library
interface MailboxInboundSecretDescriptor { parse(secret: string): void; template: string }
interface MailboxOutboundDescriptor {
  parse(secret: string): void;            // the same function createTransport calls first
  template: string;
  createTransport(connection: MailboxOutboundConnection): TransportType; // @nestjs-modules/mailer type
}
```

`parse` throws the existing `MailboxReaderError(INVALID_CREDENTIALS)` naming the field. `@config/mailbox` gathers
`Record<MailboxProvider, MailboxInboundSecretDescriptor>` and `Record<MailboxOutboundProvider,
MailboxOutboundDescriptor>` and exposes them through ONE injectable `MailboxCatalogProviders` service declared as an
abstract class in the port folder (DI token, like `MailboxReaderService`) and bound in `@config/mailbox` with a fixed
`useClass`. `tools` injects that abstract class, so `@app/tools` never imports an adapter and never imports
`@config` (HR-PORTS-001; same idiom as the reader dispatcher). Alternative rejected: a separate JSON Schema per
provider — two validators drift; the owner chose the adapter's own parser.

The outbound descriptor names `TransportType` from `@nestjs-modules/mailer` on the port surface. That is the
platform mailer's own contract, not a mail-library type; nodemailer and Graph types stay inside the adapter
sub-barrels, and the isolation guard is extended to check it.

### D4 — Outbound adapters (new artifact `@aurora/modules/mailbox/outbound/`)

Sub-barrels `outbound/smtp/`, `outbound/microsoft-365/`, `outbound/google/`, each exporting only its descriptor.

- **SMTP**: parser reuses the IMAP field validators (host, port, secure, username, password — extracted to a shared,
  non-exported helper in the mailbox folder, behaviour unchanged); transport = plain nodemailer SMTP options with
  `secure`, `requireTLS: !secure`, `tls.rejectUnauthorized: true`, `logger: false`, `debug: false`.
- **MICROSOFT_365**: a custom nodemailer `Transport` object (`name`, `version`, `send(mail, cb)`), ported from the
  legacy `aurora/backend/src/@app/ms-email/microsoft-graph.transport.ts` but NOT its dependencies: it reuses the
  inbound Microsoft 365 parser, token cache and `microsoft-graph-request.ts` (host allow-list, timeout, POST retried
  only on 429) instead of `@microsoft/microsoft-graph-client` + `HttpService`. `send` builds the raw MIME with
  `mail.message.build()` and posts it base64-encoded (`Content-Type: text/plain`) to
  `POST /v1.0/users/{address}/sendMail` — one code path for bodies and attachments, no JSON re-mapping. Review notes
  on the legacy class: it mapped attachments by hand, logged the request on failure and retried every error; none of
  that is ported. The Graph app needs the `Mail.Send` application permission (documented in the skill).
- **GOOGLE**: nodemailer SMTP to `smtp.gmail.com:465`, `secure: true`, `auth: { type: 'OAuth2', user: address,
  serviceClient: clientEmail, privateKey }` — nodemailer mints and refreshes the service-account token itself.

`nodemailer` 9.0.1 (the version the mailer already resolves, so system mail keeps its version) and `@types/nodemailer` become direct backend dependencies, because
the transports import it (pnpm strict resolution). The packager carries them into the scaffold `package.json`.

### D5 — Inbound GOOGLE = the IMAP adapter with XOAUTH2

`MAILBOX_PROVIDER` gains `GOOGLE`. A new sub-barrel `@aurora/modules/mailbox/google/` exports the Google reader
adapter and descriptor. The adapter reuses the IMAP adapter's logic (listing, parts, message refs, folder paths,
error mapping) by composition: the IMAP service is refactored so its client construction takes resolved connection
options (`host`, `port`, `secure`, `auth`), and Google supplies `imap.gmail.com:993`, `secure: true`,
`auth: { user: address, accessToken }`. Gmail labels behave as IMAP folders, so `Inbox` and the processed folder map
as today.

Token minting — a small signed-JWT exchange with `node:crypto` (`createSign('RSA-SHA256')`), posted to
`https://oauth2.googleapis.com/token` (`grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer`, scope
`https://mail.google.com/`, `sub` = mailbox address), with a host allow-list, a timeout, and a cache keyed by
(client e-mail, SHA-256 of the key, address) until 60 s before expiry — the same shape as the Microsoft 365 token
cache. Alternatives rejected: `google-auth-library` (heavy SDK, YAGNI); nodemailer's internal `lib/xoauth2`
(undocumented internal path, couples the reader to the mailer library). The outbound Google transport keeps
nodemailer's built-in service-account flow (D4) because that is its public API.

### D6 — Status transitions live in the `tools/mailbox` handlers

- Create / update-by-id (hand-written logic inside the generated handlers, HR-MODULES-001): build the resulting
  record (persisted ⊕ payload) per direction; reject a secret without provider, a changed provider without a new
  secret, a changed address on a `GOOGLE` / `MICROSOFT_365` direction without a new secret (their secret is a
  tenant-wide credential and the address only selects the mailbox it acts on; an `IMAP` / `SMTP` secret carries its
  own user, so it is kept and the status goes back to `CONFIGURED`), a provider outside its direction set; a null provider clears secret and status. For each direction with a
  non-empty secret in the payload, run the descriptor's `parse` BEFORE `@ApplySchema` encryption reaches the service
  — i.e. the handler validates the raw secret and only then lets the `encrypted` type handler encrypt it — and set
  that status to `CONFIGURED`. The delta is computed with `Obj.diffAtomic` (HR-PERSISTENCE-001). Error responses use
  `tools.error.mailbox*` i18n keys and carry the parser's field-naming message only.
- Where the parse runs: `@ApplySchema` already encrypts the secret before `main()` (as BR-BPP-LEGAL-ENTITY-002 case 1
  documents for the legal entity), so the handler decrypts the just-encrypted value with
  `Crypt.decryptWithAuroraPrivateKey` and parses the plaintext — one place, inside the handler, with no second
  decorator or pipe. The cost is one RSA decrypt per save that carries a secret. Alternative rejected: validating in
  the resolver and the controller (two call sites to keep in sync).
- Tests write `VERIFIED` / `CONNECTION_ERROR` through the generated update service (readOnly guards only client
  payloads, as with `isConfigurationComplete` before).
- The inbound port's `reportCredentialsRejected(mailboxId)` runs ONE conditional update
  (`… SET inbound_status = 'CONNECTION_ERROR' WHERE id = $1 AND inbound_status IS DISTINCT FROM 'CONNECTION_ERROR'`)
  through the mailbox repository and returns `affectedRows === 1`. That is what makes the notice exactly-once across
  concurrent jobs and processes without any lock.

### D7 — Bridge `@bridges/tools/mailbox/` (new artifact, platform-capability variant)

```
@bridges/tools/mailbox/
├── ports/tools-mailbox-inbound.port.ts   IToolsMailboxInbound { resolveConnection(id); reportCredentialsRejected(id) }
├── ports/tools-mailbox-inbound.token.ts  TOOLS_MAILBOX_INBOUND
├── ports/tools-mailbox-sender.port.ts    IToolsMailboxSender { send(id, mail: ToolsMailboxOutgoingMail) }
├── ports/tools-mailbox-sender.token.ts   TOOLS_MAILBOX_SENDER
├── adapters/tools-mailbox-inbound.adapter.ts, tools-mailbox-sender.adapter.ts
└── index.ts (ports only) + adapters/index.ts (HR-BARRELS-002)
@bridges/providers/tools-mailbox-inbound.bridge.ts, tools-mailbox-sender.bridge.ts (useExisting)
```

`resolveConnection` returns a discriminated union `{ status: 'READY', connection: MailboxConnection, inboundStatus }
| { status: 'NOT_CONFIGURED' | 'CONNECTION_ERROR' | 'UNDECRYPTABLE' }` — `MailboxConnection` is the
framework type, so no DTO is re-declared. There is no `NOT_FOUND` result: the only consumer reaches the port with a
`mailboxId` guarded by a real foreign key (D9), so a missing row has no legitimate path. An unknown id is a caller bug
and `resolveConnection` / `reportCredentialsRejected` / `send` throw `tools.error.mailboxNotFound` (404) — a visible
failure, not a result a consumer would branch on and skip. `ToolsMailboxOutgoingMail` = `{ to, cc?, bcc?, replyTo?, subject, text?,
html, attachments?: { filename, content: Buffer, contentType? }[] }` — no `from` (always the mailbox address); `html` is required because the platform mailer installs its template compile plugin on every transporter, and that plugin compiles a template for any mail without `html`. Zero-leak
registration: the adapters are provided and exported by `ToolsModule`, `BridgesModule` holds only the bridge entries
and exports the two tokens. Mixed design per the binding decision: inbound hands out the connection (the consumer
needs the four reader operations); outbound is fully wrapped (the secret never leaves `tools`).

### D8 — Outbound sending inside `tools`: transporter registry per process

`ToolsMailboxSenderService` (`@app/tools/mailbox/shared/services/`) is the single sender used by the outbound test
handler and the sender adapter. Per send it: loads the mailbox (repository, no `@Format`), rejects a missing
mailbox or outbound direction, decrypts the secret, computes a fingerprint (SHA-256 of provider + address + ciphertext), and
keeps an in-memory `Map<mailboxId, fingerprint>`. Transporter name: `tools-mailbox-<id>`. If the name is absent or
the fingerprint changed, it calls `removeTransporter` (when present) and `addTransporter(name,
descriptor.createTransport(connection))`. Then `sendMail({ transporterName, from: address, … })`. Because the row
is read on every send, a credential change made in another process is picked up on the next send in every process —
no cross-process invalidation is needed. `MailerService` is injected `@Optional()`: when `MAILER_ENABLED` is not
`true` it is absent, and the sender throws `tools.error.mailboxMailerDisabled` (a visible failure, golden rule 2;
the platform still boots). The outbound test maps that error to its response without touching the status.

### D9 — Legal entity on top of the catalog

- YAML: remove the four fields; add `mailboxId` (`type: id`, nullable, `index: unique`, `relationship: many-to-one`
  → `ToolsMailbox`, `modulePath: tools/mailbox`, `field: mailbox`, `avoidConstraint: false`, `onDelete: restrict`).
  A REAL foreign key, unlike the `avoidConstraint: true` used for `common/*`: a dangling id would make ingestion stop
  silently, far from the delete that caused it (golden rule 2). The direction bpp → tools is allowed — `tools` is
  always installed where bpp is — and the relation goes through E1/E2 of HR-BRIDGES-003. The generated Drizzle schema must import `toolsMailboxTable` to declare the foreign key, which no existing exception covered, so this change adds E4 to HR-BRIDGES-003 (a generated `infrastructure/drizzle/*.schema.ts` may import another BC's Drizzle schema file, only for a YAML-declared real FK and only when the supplier is always installed with the consumer), enforced by the `app-drizzle-schema` category and policy in `backend/.oxlintrc.json`. `onUpdate` is omitted
  (database default `NO ACTION`): ids are UUIDs that never change, so declaring an update action adds nothing.
- One mailbox, at most one legal entity (owner decision): the index on `mailboxId` is UNIQUE (`bpp_legal_entity_mailbox_id`). Each ingestion job reads the whole Inbox of its legal entity's mailbox, files every attachment under its own `legalEntityId` and moves the mail to the processed folder, so a shared mailbox would file the invoices of one legal entity under another, and nothing in extraction identifies the receiving legal entity, so routing is not an option. Enforced where it is born, in the YAML; a violation (Postgres `23505`) already reaches the client as the framework's 409 `Errors.UniqueConstraint`, whose `field` is the column `mailbox_id` parsed from the Postgres error detail (`DrizzleBaseRepository.mapUniqueConstraintError`). The catalog relation stays N:1 for other consumers (e.g. sending from one mailbox from several places); only this consumer restricts it.
- Deleting an in-use mailbox: no code in `backend/src` or `packages/core-back/src` translates a Postgres FK violation
  (SQLSTATE `23503`), so it would surface as a raw 500. The fix stays local to `tools` (core-back is supervised and
  out of scope): the generated `tools/mailbox` delete handlers (delete-by-id, and the bulk delete if generated) catch
  the `23503` violation and throw `ConflictException({ message, translation: 'tools.error.mailboxInUse' })` — the
  same `{ message, translation, placeholders }` shape the existing `tools.error.*` errors use, with the key added to
  `backend/src/i18n/{en,es}/tools.json`. `tools` still does not know its consumers: the message says the mailbox is
  in use, not by whom. The widget is the async search select with
  custom code restricting options to `inboundProvider` not null (Query DSL null check — never `ne: null`).
- Scheduler: filter `isActive = true`, `externalId IS NOT NULL`, `mailboxId IS NOT NULL`.
- Ingestion: replace the connection builder with `TOOLS_MAILBOX_INBOUND.resolveConnection`. `READY` → read;
  `NOT_CONFIGURED` / `CONNECTION_ERROR` → `SKIPPED`, silent; `UNDECRYPTABLE` and any
  `INVALID_CREDENTIALS` from the reader → `reportCredentialsRejected`; when it answers `true`, notify
  `INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` to the contacts of the active legal entity with that `mailboxId` (a
  same-BC query; the unique index makes it at most one).
- Legal-entity `test-mailbox-connection` survives, reduced: resolve via the inbound port, `testConnection(conn,
  ['Inbox', PROCESSED_FOLDER])`, write nothing. Rationale: the processed folder is a consumer-specific requirement
  the catalog does not know; status belongs to the mailbox (owner's direction), so this test does not write it.
- Frontend: list column and detail banner compute "configuration complete" from `externalId` and
  `mailbox.inboundStatus ∈ {CONFIGURED, VERIFIED}`; the read requests `relations: { mailbox: true }`.
- Removed: `business-partner-portal-legal-entity-mailbox-connection.function.ts`,
  `business-partner-portal-compute-legal-entity-configuration-complete.function.ts` and their specs; the
  create/update handlers no longer compute anything mailbox-related.

### D10 — Business rules

BR-BPP-LEGAL-ENTITY-002 and -003 are derogated (their subject fields disappear) rather than given exceptions: there
is nothing left for them to govern. Their guarantees move to new rules: the secret rule and the status rule on
`tools/mailbox` (new file `blueprint/tools/business-rules/mailbox.md`, prefix `BR-TOOLS-MAILBOX`), the outbound sender
rule on `tools/mailbox`, and a legal-entity eligibility/notice rule in `legal-entity.md`. They are crystallized by
`/business-rules:promote` after archive; code written in this change cites them with `@rule` once promoted IDs
exist (the promote task back-fills the citations in the files this change created).

### D11 — Harness rules honoured

HR-BRIDGES-003 (ports and adapters in `@bridges/tools/mailbox`, relation via E1/E2), HR-BARRELS-002 (ports barrel vs
adapters sub-barrel), HR-BARRELS-005 (barrel imports), HR-PORTS-001 (`@aurora` outbound side and the
`MailboxCatalogProviders` abstract class import nothing from a BC; `@config/mailbox` binds), HR-CODEGEN-001 and
HR-MODULES-001 (logic inside the generated modules, `.origin` reconciliation), HR-PERSISTENCE-001 (`Obj.diffAtomic`),
HR-ACL-001 (no double casts; secrets validated by parsers at runtime), HR-ARTIFACTS-001 (scaffold mirror regenerated
with the packager).

### D12 — Packager and scaffold

`wireToolsBackend` adds `TOOLS_MAILBOX_INBOUND` / `TOOLS_MAILBOX_SENDER` (imports from `@bridges/tools/mailbox/index.js`,
exports), the two bridges (providers + `TOOLS_BRIDGE_FILES`) and `{ ToolsMailbox, mailbox }` to `TOOLS_AGGREGATES`
(masked field-schema registry). `ToolsModule` imports `MailboxReaderModule` and the new `@config/mailbox` catalog
providers module; both already ship in the scaffold. The mirror is regenerated with `node scripts/packager/publish.mjs`.

### D13 — Test strategy

TDD, red → green per unit, Vitest. Runners scoped by path:
`pnpm --filter aurora-back test src/@app/tools/`, `… src/@aurora/modules/mailbox/`, `… src/@config/mailbox/`,
`… src/@bridges/tools/mailbox/`, `… src/@app/business-partner-portal/shared/mailbox-ingestion/`,
`… src/@app/business-partner-portal/legal-entity/`; packager: `pnpm cli:test`; frontend: `ng test --include` on the
touched files (scoped, never the whole suite). Network adapters are tested with fakes of `fetch` / nodemailer
transport / `imapflow` as the existing adapter specs do; the isolation guard is extended and observed to fail once.
Generated files are not TDD'd. The SQL of `reportCredentialsRejected` is covered by an e2e against the shared DB copy
when the orchestrator runs e2e (`test/acceptance/tools/`).

## Risks / Trade-offs

- [Graph send-mail request size: MIME above ~4 MB is refused] → the send fails visibly with the provider error; upload
  sessions are deferred until a consumer needs large attachments.
- [Google domain-wide delegation must be granted by a Workspace admin] → documented in the skill with the exact scope;
  a missing grant fails the catalog test as invalid credentials.
- [Inbound port hands a decrypted secret to another BC] → accepted by the owner (mixed design); the consumer only
  passes it to `MailboxReaderService` and the rule forbids logging/persisting it; security review checks it.
- [Rotating the platform RSA pair makes stored secrets unrecoverable] → existing limit of `encrypted`; an undecryptable
  secret surfaces as `CONNECTION_ERROR` + notice, and saving a new secret fixes it.
- [Deleting a mailbox a legal entity references] → the FK (`ON DELETE RESTRICT`) refuses it and the delete handler
  answers `tools.error.mailboxInUse` (409); the administrator unlinks the mailbox first. Only the delete handlers
  translate `23503`; a future consumer that adds its own FK gets the same answer for free.
- [`TransportType` on the port surface ties the outbound descriptor to `@nestjs-modules/mailer`] → it is already the
  platform mailer; swapping mailer libraries would touch this one type.

## Migration Plan

1. Drizzle migration (generated from the schema diff): create `tools_mailbox`; drop
   `mailbox_provider`, `mailbox_address`, `mailbox_credentials`, `is_configuration_complete` from
   `business_partner_portal_legal_entity`; add `mailbox_id uuid NULL` + index + foreign key to `tools_mailbox(id)`
   `ON DELETE RESTRICT` (created after `tools_mailbox`). No data migration (0 rows measured).
2. Deploy backend and frontend together (BREAKING legal-entity API).
3. Assign the new `tools.mailbox.*` permissions to roles by hand (seeds ship `roleIds: []`).
4. Rollback: revert the release and run the migration's down (columns come back empty; nothing to restore).
