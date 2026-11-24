## Why

Today a mailbox lives inside the legal entity that reads it (`mailboxProvider`, `mailboxAddress`,
`mailboxCredentials`, `isConfigurationComplete`), so every legal entity stores its own connection data and credentials, nothing else in the platform can reuse a mailbox, and there is no way to SEND from a configured
mailbox at all. Backlog task **T-254** (milestone m-27) centralizes mailboxes in an N:1 catalog in the `tools`
bounded context, with inbound and outbound directions, encrypted credentials and a connectivity test per
direction, so any bounded context references a mailbox by id and stores no connection. Measured: 0 legal entities
hold a mailbox in any environment, so the move needs no data migration.

## What Changes

- **New module `tools/mailbox`** (`blueprint/tools/mailbox.aurora.yaml`, generated with `catalyst generate`). One
  row = one address. Fields: `name`, `address` (unique), `inboundProvider` (`MICROSOFT_365 | IMAP | GOOGLE`,
  nullable), `inboundSecret` (`encrypted`, nullable), `inboundStatus` (`CONFIGURED | VERIFIED | CONNECTION_ERROR`,
  nullable, readOnly), `outboundProvider` (`SMTP | MICROSOFT_365 | GOOGLE`, nullable), `outboundSecret`
  (`encrypted`, nullable), `outboundStatus` (same set, nullable, readOnly). A direction is configured when its
  provider and secret are both present; capability (inbound, outbound or both) is derived, never flagged. Enums
  are varchar validated in the application.
- **Per-direction status**: saving a new secret → `CONFIGURED`; a successful test → `VERIFIED`; a failed test, or
  the ingestion job receiving invalid credentials → `CONNECTION_ERROR`; `null` while the direction is not
  configured. The list shows the worse of the two directions; the edit screen shows each one.
- **Secret UX**: one JSON secret per direction. Choosing a provider fills the field with that provider's
  template; on edit the field starts empty (write-only) with a "reload template" action. On save an empty secret
  is ignored (existing `encrypted` behaviour); a non-empty one is validated by the adapter's OWN parser — the same
  one used at connect time — and rejected naming the offending field, or encrypted.
- **Templates and parsers belong to the adapters**: each inbound and outbound adapter exports a descriptor
  (`parse`, `template`; outbound also `createTransport`) next to its parser. `@config/mailbox` gathers them in total
  `Record`s keyed by provider, like the reader dispatcher. The abstract `MailboxReaderService` does not change.
  `tools` exposes the template through an API by provider and direction.
- **Connectivity tests from the catalog screen**, one per direction: inbound tests the connection resolving
  `Inbox` only; outbound sends a real test e-mail to an address the user types, for every provider, so `VERIFIED`
  means "really sends". Outbound requires `MAILER_ENABLED=true` and fails visibly — never silently — when the
  mailer is disabled.
- **New Google provider**: inbound `GOOGLE` = IMAP over `imap.gmail.com` authenticated with XOAUTH2, reusing the
  IMAP adapter; outbound `GOOGLE` = Gmail SMTP authenticated with an OAuth2 service account. The secret is a
  service account (client e-mail + private key) with domain-wide delegation.
- **New outbound side in `@aurora/modules/mailbox/`**: transports for `SMTP` (plain nodemailer options),
  `MICROSOFT_365` (Graph `sendMail`, ported and reviewed from the legacy Aurora transport, reusing the existing
  Graph request and token cache) and `GOOGLE`.
- **New bridge `@bridges/tools/mailbox/`** (platform-capability variant, like key-value): an inbound port that
  resolves a mailbox's `MailboxConnection` and inbound status by id and reports rejected credentials; an outbound
  port `send(mailboxId, mail)` that keeps the secret inside `tools` — `tools` builds the transport and registers it
  with `MailerService.addTransporter` under a name derived from the mailbox id.
- **System mail stays as is**: password reset and the other system e-mails keep the global
  `MailerTransportService` composition in `@config/mailer`. A Graph-only company swaps `useClass` there; that system
  Graph wrapper is NOT built here (no consumer) and is documented in the provider-composition skill only.
- **Legal entity — BREAKING** (schema and API): `mailboxProvider`, `mailboxAddress`, `mailboxCredentials` and
  `isConfigurationComplete` are removed; `mailboxId` (N:1 to the catalog, nullable, real foreign key `ON DELETE RESTRICT`) is added; deleting a mailbox
  still in use is rejected with `tools.error.mailboxInUse`. The scheduler
  enqueues active legal entities with an `externalId` and a `mailboxId`; ingestion checks the mailbox's inbound
  status through the bridge; invalid credentials mark the MAILBOX, not the legal entity; the
  incomplete-configuration notice, the list column and the detail banner derive from the linked mailbox. The
  legal entity's own connection test keeps only its consumer-specific folder check. Schema migration drops the
  columns; no data migration.
- **Packager**: the new tokens, bridges and aggregate are wired in `wireToolsBackend`, and the CLI scaffold mirror
  is regenerated; `nodemailer` becomes a direct backend dependency.
- **Docs for future AI**: a "mailbox" section in `backend/.claude/skills/catalyst-tools/SKILL.md`, the mailbox
  section of `backend/.claude/skills/catalyst-provider-composition/SKILL.md` updated, the skill registry
  regenerated.
- Out of scope (YAGNI): Gmail API, shared-mailbox locking, a retries framework, Graph upload sessions for large
  attachments, the system-mail Graph wrapper, any data migration.

## Capabilities

### New Capabilities

- `tools-mailbox-catalog`: the `tools/mailbox` aggregate — directions, providers, encrypted secrets validated by
  the adapter's parser, per-direction status and its transitions, secret templates API, inbound and outbound
  connectivity tests, and the `@bridges/tools/mailbox` inbound and outbound ports.
- `backend-mailbox-sending`: the provider-neutral outbound side in `@aurora/modules/mailbox` — the outbound
  descriptor per provider (`parse`, `template`, `createTransport`), the SMTP, Microsoft 365 Graph and Google
  transports, their composition in `@config/mailbox`, and secret hygiene.
- `business-partner-portal-mailbox-ingestion`: how a legal entity references a catalog mailbox and how the
  scheduler, the ingestion job, the incomplete-configuration notice, the legal entity's connection test and the
  admin screens behave on top of it. (No spec owned this behaviour before; it was delivered by T-151 on the
  direct path.)

### Modified Capabilities

- `backend-mailbox-reading`: the provider set gains `GOOGLE` (IMAP + XOAUTH2 with a service-account token); every
  inbound adapter exports a descriptor with its secret parser and template, gathered by `@config/mailbox` in a total
  `Record`; the secret-hygiene requirements cite the new catalog rule instead of BR-BPP-LEGAL-ENTITY-002.
- `data-i18n-table-codegen`: two scenarios used the legal entity's `mailboxCredentials` as the masked host field;
  the legal entity no longer has a masked field, so the cross-BC scenario drops the masking clause and the
  host-masking requirement no longer cites BR-BPP-LEGAL-ENTITY-002.

## Business rules affected

- `BR-BPP-LEGAL-ENTITY-002` — deroga: `mailboxCredentials` no longer exists; the encrypted-secret guarantee moves to
  the catalog's `inboundSecret`/`outboundSecret` (new rule in `tools/mailbox`).
- `BR-BPP-LEGAL-ENTITY-003` — deroga: `isConfigurationComplete` no longer exists; completeness and the
  rejected-credentials transition move to the mailbox's inbound status (new rules in `tools/mailbox` and
  `business-partner-portal/legal-entity`).
- `BR-BPP-LEGAL-ENTITY-001` — mantiene: already derogated by -003; referenced only for history.
- `BR-BPP-SUPPLIER-DOCUMENT-009` — mantiene: mail ingestion still creates documents through the single reception
  service; only how the mailbox connection is obtained changes.
- `BR-TOOLS-CUSTOM-FIELD-*` — mantiene: untouched, same bounded context.

### Nuevas

- BR-TOOLS-MAILBOX en `tools/mailbox` — Los secretos de cada dirección se validan con el parser del adaptador, se
  guardan cifrados y ninguna lectura los devuelve
- en `tools/mailbox` — Estado por dirección: guardar un secreto nuevo lo deja en CONFIGURED, una prueba correcta en
  VERIFIED, una prueba fallida o credenciales rechazadas por la ingesta en CONNECTION_ERROR
- en `tools/mailbox` — El envío saliente usa siempre la dirección del buzón como remitente y falla de forma visible
  si el mailer está deshabilitado
- en `business-partner-portal/legal-entity` — La sociedad es elegible para la ingesta si está activa, tiene
  externalId y buzón vinculado con entrada configurada; el aviso de configuración incompleta salta en la transición
  del buzón a CONNECTION_ERROR

## Harness rules applicable

- `HR-BRIDGES-003` — COMPLY: the inbound and outbound mailbox ports live in `@bridges/tools/mailbox/ports/` with
  their adapters in `@bridges/tools/mailbox/adapters/` (supplier territory, platform-capability variant); the
  `mailboxId` relation is a declarative persistence relation (E1 field-schema, E2 `crossBcRelations`), with no
  cross-`@app` import outside E4. `tools` is always present where `business-partner-portal` is, so E3 does not apply.
  The real foreign key needs the generated legal-entity Drizzle schema to import `toolsMailboxTable`: this change adds
  the narrow exception E4 to HR-BRIDGES-003 (owner-approved, T-254) rather than violating the rule.
- `HR-BARRELS-002` — COMPLY: `@bridges/tools/mailbox/index.ts` exports only ports and tokens; adapters are reachable
  only through `adapters/index.ts`, imported by the composition roots.
- `HR-BARRELS-005` — COMPLY: every new asset is imported through its module barrel or public sub-barrel.
- `HR-PORTS-001` — COMPLY: the outbound side added to `@aurora/modules/mailbox` imports nothing from any bounded
  context; `tools` reaches descriptors and transports through `@config/mailbox`, never an adapter directly.
- `HR-CODEGEN-001` — COMPLY: generated `tools/mailbox` and `legal-entity` files are edited in place and reconciled
  through `.origin` after each regen.
- `HR-MODULES-001` — COMPLY: the mailbox behaviour is written inside the generated `tools/mailbox` module and the
  generated legal-entity module, with no parallel module.
- `HR-FLOWS-001` — COMPLY: the three `tools/mailbox` additional APIs are generated scaffolds whose logic lives in
  hand-written handlers of the same module; no hand-written flow is added.
- `HR-PERSISTENCE-001` — COMPLY: the mailbox update handler computes its delta with `Obj.diffAtomic`.
- `HR-ACL-001` — COMPLY: adapters use `@api/graphql` types directly; secrets are validated by the adapter parsers
  at runtime, never narrowed with `as unknown as`.
- `HR-ARTIFACTS-001` — COMPLY: the CLI scaffold mirror is regenerated with the packager and committed under its
  drift gate; `scripts/packager/**` logic is not edited.

## Impact

- **New code**: `backend/src/@app/tools/mailbox/**`, `backend/src/@api/tools/mailbox/**` (generated + hand-written
  handlers), `backend/src/@bridges/tools/mailbox/**`, `backend/src/@bridges/providers/tools-mailbox-*.bridge.ts`,
  `backend/src/@aurora/modules/mailbox/outbound/**`, `backend/src/@aurora/modules/mailbox/google/**`, frontend
  `frontend/src/app/domains/admin/apps/tools/mailbox/**`.
- **Edited code**: `backend/src/@aurora/modules/mailbox/{mailbox-reader.types.ts,imap/**,microsoft-365/**}`,
  `backend/src/@config/mailbox/**`, `backend/src/@bridges/bridges.module.ts`, `backend/src/@api/tools/tools.module.ts`,
  the legal-entity module (YAML, backend, frontend) and `shared/mailbox-ingestion/**` of business-partner-portal,
  i18n `backend/src/i18n/{en,es}/tools.json` and frontend tools/business-partner-portal i18n.
- **Removed code**: the legal entity's mailbox-connection builder, the configuration-complete function and every
  `isConfigurationComplete` usage.
- **Database**: new table `tools_mailbox`; `business_partner_portal_legal_entity` drops four columns and gains
  `mailbox_id`. Drizzle migration, no data migration.
- **API — BREAKING**: legal-entity GraphQL/REST inputs and outputs lose the four fields and gain `mailboxId` /
  `mailbox`; new `tools` mailbox CRUD plus `test-inbound-connection`, `test-outbound-connection` and
  `get-secret-template` endpoints.
- **Dependencies**: `nodemailer` (already installed transitively at 9.0.1) and `@types/nodemailer` become direct
  backend dependencies; no Google or Graph SDK is added.
- **Packager**: `packages/cli/src/generator/packages/package-helpers.ts` (`wireToolsBackend`, `TOOLS_BRIDGE_FILES`,
  `TOOLS_AGGREGATES`) and the regenerated scaffold mirror.
- **Security surface**: credential storage, parsing and decryption, OAuth2 token minting, new endpoints that send
  e-mail; `/security-review` in fresh context (AC #4).
- **Skills**: `catalyst-tools`, `catalyst-provider-composition`, `.claude/skills/REGISTRY.md`.
