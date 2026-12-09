## 1. Setup

- [x] 1.1 Add `nodemailer` (9.0.1, the version the mailer already resolves) and `@types/nodemailer` as direct backend dependencies (design D4); verify `pnpm install --frozen-lockfile` passes after updating the lockfile and `pnpm --filter aurora-back exec tsc --noEmit` still compiles
- [x] 1.2 Read `backend/CLAUDE.md`, `frontend/CLAUDE.md`, `blueprint/tools/CONTEXT.md` and the skills `backend/.claude/skills/catalyst-tools/SKILL.md`, `backend/.claude/skills/catalyst-provider-composition/SKILL.md`, `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` before any code; verify by reporting `skill_resolution: paths-injected` in the implementer's report

## 2. Inbound descriptors and the GOOGLE provider (`@aurora/modules/mailbox`)

- [x] 2.1 RED: specs for the inbound descriptor contract — IMAP and Microsoft 365 descriptors expose `parse` (same field-naming `INVALID_CREDENTIALS` error as connect time) and a `template` whose unedited content fails `parse`; run `pnpm --filter aurora-back test src/@aurora/modules/mailbox/` and see them fail
- [x] 2.2 GREEN: add `MailboxInboundSecretDescriptor` to the port types, export a descriptor from `imap/` and `microsoft-365/` beside each parser; verify 2.1 passes
- [x] 2.3 RED: specs for the Google token minting (signed assertion with `sub` = address and the Gmail scope, HTTPS to `oauth2.googleapis.com` only, cache reuse until 60 s before expiry, refused assertion → `INVALID_CREDENTIALS`, 5xx/network → `PROVIDER_UNAVAILABLE`, no key or token in any error) and the Google secret parser (`clientEmail`, PEM `privateKey`, field named, value never echoed); run the scoped test and see them fail
- [x] 2.4 GREEN: implement `google/` (parser, token client with `node:crypto`, token cache) per design D5; verify 2.3 passes
- [x] 2.5 RED: specs for the Google reader adapter — `imap.gmail.com:993`, implicit TLS, `auth: { user: address, accessToken }`, same list/fetch/move/test behaviour as IMAP, refused token → no IMAP connection opened; see them fail
- [x] 2.6 GREEN: refactor the IMAP service so client creation takes resolved connection options (existing IMAP specs stay green unchanged), add `GOOGLE` to `MAILBOX_PROVIDER`, implement the Google adapter and descriptor; verify `pnpm --filter aurora-back test src/@aurora/modules/mailbox/` passes
- [x] 2.7 Extend `mailbox-isolation.spec.ts` for the new surface (exact port-barrel exports per the modified spec, no `nodemailer`/`imapflow`/Graph type in port sources, sub-barrels export only adapter + descriptor); temporarily re-export an adapter from the port barrel, observe the guard fail, revert; verify the scoped suite is green

## 3. Outbound side (`@aurora/modules/mailbox/outbound/`)

- [x] 3.1 RED: SMTP descriptor specs — parser shares the IMAP field validators (field named, value not echoed), `createTransport` yields `secure`, `requireTLS: !secure`, `tls.rejectUnauthorized: true`, logging off; see them fail
- [x] 3.2 GREEN: extract the shared host/port/secure/credential validators to a non-exported helper (IMAP specs unchanged and green) and implement `outbound/smtp/`; verify 3.1 passes
- [x] 3.3 RED: Microsoft 365 outbound transport specs with a fake `fetch` — one `POST /v1.0/users/{address}/sendMail` carrying the base64 MIME of a message with text, HTML and a PDF; 503 is sent once and fails as `PROVIDER_UNAVAILABLE`; 429 retried; refused token → `INVALID_CREDENTIALS` with no secret/token in the error; see them fail
- [x] 3.4 GREEN: implement `outbound/microsoft-365/` reusing the inbound parser, token cache and `microsoft-graph-request.ts` (review the legacy `aurora/backend/src/@app/ms-email/microsoft-graph.transport.ts`; port no hand-mapped attachments, no request logging, no blanket retries); verify 3.3 passes
- [x] 3.5 RED: Google outbound descriptor specs — `smtp.gmail.com:465`, `secure: true`, OAuth2 `serviceClient` + `privateKey` + `user: address`, no password field accepted; see them fail
- [x] 3.6 GREEN: implement `outbound/google/`; verify `pnpm --filter aurora-back test src/@aurora/modules/mailbox/` passes

## 4. Composition point (`@config/mailbox`)

- [x] 4.1 RED: specs for `MailboxCatalogProviders` binding — total inbound record (`MICROSOFT_365`, `IMAP`, `GOOGLE`) and outbound record (`SMTP`, `MICROSOFT_365`, `GOOGLE`), lookup by provider only, no env read; dispatcher routes `GOOGLE` to the Google adapter; run `pnpm --filter aurora-back test src/@config/mailbox/` and see them fail
- [x] 4.2 GREEN: declare the abstract `MailboxCatalogProviders` in the port folder, implement and bind it in `@config/mailbox` with a fixed `useClass`, register the Google reader in the dispatcher record and module; verify 4.1 passes and `tsc --noEmit` is clean

## 5. Catalog module `tools/mailbox` — schema and generation

- [x] 5.1 Write `blueprint/tools/mailbox.aurora.yaml` per design D2 following `.claude/skills/catalyst-schema/SKILL.md` (module description with the D1 naming distinction, mandatory fields, every field described, enums, `encrypted` secrets `maxLength: 4096`, readOnly statuses, unique `address`, the three `additionalApis`); verify index names ≤ 63 chars
- [x] 5.2 `pnpm cli:build`, then `catalyst generate back module --name=tools/mailbox` and `catalyst generate front module --name=tools/mailbox` per `.claude/skills/catalyst-cli/SKILL.md`; revert unrelated BC-scope rewrites of `tools.seed.ts` / navigation / icons unless they belong to the new module; reconcile any `.origin` file by file; verify `catalyst origin list` is empty and the backend compiles
- [x] 5.3 Generate the Drizzle migration per `backend/.claude/skills/catalyst-schema-migrations/SKILL.md` for the new `tools_mailbox` table (legal-entity columns come in 9.2); verify the migration applies on the dev database copy

## 6. Catalog module — hand-written behaviour (`@app/tools/mailbox`)

- [x] 6.1 RED: create/update handler specs — provider outside its direction set rejected; secret without provider rejected; changed provider without new secret rejected and nothing written; null provider clears secret and status; a non-empty secret is decrypted and parsed with the descriptor (field-named 400 under `tools.error.mailbox*`, no value echoed) and sets `CONFIGURED`; an empty secret leaves secret and status untouched; payload with a status rejected by the readOnly guard; delta via `Obj.diffAtomic`; run `pnpm --filter aurora-back test src/@app/tools/` and see them fail
- [x] 6.2 GREEN: implement the rules inside the generated create and update-by-id handlers (design D6); verify 6.1 passes
- [x] 6.3 RED: `get-secret-template` handler specs — returns the descriptor template for (direction, provider); a provider outside the direction is rejected; see them fail
- [x] 6.4 GREEN: implement the handler; verify 6.3 passes
- [x] 6.5 RED: `test-inbound-connection` handler specs — `testConnection(conn, ['Inbox'])` only; success → `VERIFIED`; any port error → `CONNECTION_ERROR` with the category in the response; undecryptable → invalid credentials without calling the port; no inbound direction → rejected without connecting; the response and logs never contain the secret; see them fail
- [x] 6.6 GREEN: implement the handler (injects `MailboxReaderService`; `ToolsModule` imports `MailboxReaderModule` and the catalog-providers module); verify 6.5 passes
- [x] 6.7 RED: `ToolsMailboxSenderService` specs — from is always the mailbox address; transporter `tools-mailbox-<id>` added once and reused; a changed ciphertext or provider removes and re-adds it; unknown id → `tools.error.mailboxNotFound` and no outbound direction → rejected, both without sending; `MailerService` absent → `tools.error.mailboxMailerDisabled`; see them fail
- [x] 6.8 GREEN: implement the sender service (design D8, `@Optional()` `MailerService`); verify 6.7 passes
- [x] 6.9 RED: `test-outbound-connection` handler specs — recipient must be one valid address (else rejected, nothing sent, status unchanged); success → `VERIFIED`; provider failure → `CONNECTION_ERROR`; mailer disabled → response says so and status unchanged; see them fail
- [x] 6.10 GREEN: implement the handler on top of the sender service; verify `pnpm --filter aurora-back test src/@app/tools/` passes
- [x] 6.11 RED: delete handler specs (delete-by-id, and the bulk delete if the module generates it) — a repository rejection carrying SQLSTATE `23503` becomes `ConflictException` with `translation: 'tools.error.mailboxInUse'` and no consumer named; any other error propagates unchanged; an unreferenced mailbox is deleted; run `pnpm --filter aurora-back test src/@app/tools/` and see them fail
- [x] 6.12 GREEN: implement the `23503` translation inside the generated `tools/mailbox` delete handlers (local to `tools`, core-back untouched, design D9); verify 6.11 passes
- [x] 6.13 Add the `tools.error.mailbox*` keys (including `mailboxInUse` and `mailboxNotFound`) to `backend/src/i18n/{en,es}/tools.json`; verify every key used in 6.x exists in both files

## 7. Bridge `@bridges/tools/mailbox`

- [x] 7.1 RED: inbound adapter specs — `resolveConnection` returns `READY` with the decrypted secret and status, or `NOT_CONFIGURED` / `CONNECTION_ERROR` / `UNDECRYPTABLE` with no secret; an unknown id rejects with `tools.error.mailboxNotFound` (no `NOT_FOUND` result exists); `reportCredentialsRejected` returns `true` only for the call that changed the status (conditional update, design D6); run `pnpm --filter aurora-back test src/@bridges/tools/mailbox/` and see them fail
- [x] 7.2 GREEN: implement ports, tokens (`TOOLS_MAILBOX_INBOUND`, `TOOLS_MAILBOX_SENDER`), the inbound adapter and the conditional-update repository method; verify 7.1 passes
- [x] 7.3 RED: sender adapter specs — delegates to `ToolsMailboxSenderService` with no `from` accepted from the caller; see them fail
- [x] 7.4 GREEN: implement the sender adapter, the two bridge entries in `@bridges/providers/`, zero-leak registration (adapters provided/exported by `ToolsModule`, tokens exported by `BridgesModule`), barrels per HR-BARRELS-002; verify the scoped tests pass and the backend boots (`pnpm --filter aurora-back test src/@config/` module-graph probes stay green)

## 8. Catalog frontend (`frontend/src/app/domains/admin/apps/tools/mailbox/`)

- [x] 8.1 Read `frontend/.claude/skills/catalyst-form-composer-auditor/SKILL.md` and `frontend/.claude/skills/catalyst-data-layer/SKILL.md`; RED: component specs for the form — selecting a provider fills the direction's secret with the template from `get-secret-template`; on edit the secret starts empty and "reload template" refills it; status fields are read-only; run `ng test --include` on the touched files and see them fail
- [x] 8.2 GREEN: implement the form behaviour (Spartan primitives only) and the per-direction status display; verify 8.1 passes
- [x] 8.3 RED: specs for the list's worse-of-both status column and the two test actions (inbound test; outbound test asking for a recipient) refreshing the row; see them fail
- [x] 8.4 GREEN: implement list column and test actions; verify 8.3 passes
- [x] 8.5 Add the frontend i18n keys (tools scope, en + es) for fields, statuses, actions and errors; verify no missing-key warning when opening list and form in the running app

## 9. Legal entity on top of the catalog (business-partner-portal)

> Owner decision: `mailboxId` carries a UNIQUE index (`index: unique`, `bpp_legal_entity_mailbox_id`) because one mailbox cannot serve two legal entities; the migration `20261027154013_legal-entity-references-tools-mailbox` creates it as `CREATE UNIQUE INDEX`. See design D9. Tasks 9.1, 9.2 and 9.5 read "index" / "every active legal entity" with that in mind.

- [x] 9.1 Edit `blueprint/business-partner-portal/legal-entity.aurora.yaml`: remove `mailboxProvider`, `mailboxAddress`, `mailboxCredentials`, `isConfigurationComplete`; add `mailboxId` (many-to-one → `tools/mailbox`, `avoidConstraint: false`, `onDelete: restrict`, no `onUpdate`, index, async search-select widget) and update the module description; regenerate back and front with `--force`, reconcile `.origin` hunk by hunk keeping existing customizations; verify `catalyst origin list` is empty and no generated file still names a removed field
- [x] 9.2 Generate the Drizzle migration dropping the four columns and adding `mailbox_id` + index + foreign key to `tools_mailbox(id)` `ON DELETE RESTRICT` (no data step); verify it applies, that deleting a referenced mailbox in SQL fails with `23503`, and that `crossBcRelations` in `aurora-drizzle-schema.ts` holds the `mailbox` relation (HR-BRIDGES-003 E2); add exception E4 to HR-BRIDGES-003 (`blueprint/harness-rules/bridges.md`) and its narrow lint policy in `backend/.oxlintrc.json` so the generated Drizzle schema may import `toolsMailboxTable`
- [x] 9.3 RED: scheduler spec — enqueues only `isActive`, `externalId` not null, `mailboxId` not null; run `pnpm --filter aurora-back test src/@app/business-partner-portal/shared/mailbox-ingestion/` and see it fail
- [x] 9.4 GREEN: update the scheduler filter; verify 9.3 passes
- [x] 9.5 RED: ingestion service specs with a fake `TOOLS_MAILBOX_INBOUND` — `READY` reads; `NOT_CONFIGURED`/`CONNECTION_ERROR` skip silently; `UNDECRYPTABLE` and `INVALID_CREDENTIALS` (list or attachment) call `reportCredentialsRejected`; only a `true` answer sends `INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` to the contacts of every active legal entity with that `mailboxId`; transient errors write nothing and fail the job; see them fail
- [x] 9.6 GREEN: rewrite the ingestion service on the inbound port; delete the connection-builder and configuration-complete functions with their specs; keep the `@rule BR-BPP-SUPPLIER-DOCUMENT-009` citation and drop the `-002`/`-003` citations; verify 9.5 passes
- [x] 9.7 RED: legal-entity `test-mailbox-connection` handler specs — resolves via the inbound port, tests `['Inbox', PROCESSED_FOLDER]`, writes nothing, reports not-linked / not-configured / connection-error without connecting, never returns the secret; create/update handler specs no longer compute any mailbox flag; run `pnpm --filter aurora-back test src/@app/business-partner-portal/legal-entity/` and see them fail
- [x] 9.8 GREEN: implement; verify 9.7 passes and the whole `src/@app/business-partner-portal/` scoped suite is green
- [x] 9.9 Update `backend/src/@config/drizzle/aurora-field-schemas.spec.ts` (masked fields now on `ToolsMailbox`), and the e2e `legal-entity-country-relation` / `legal-entity-country-search-sort` specs: drop the `mailboxCredentials` assertions; re-point the "host masking still applies" assertion to a host with a masked field and a relation into a `table`-i18n target if one exists, otherwise record the coverage gap in this task's evidence for the owner; verify the unit suite is green
- [x] 9.10 RED: frontend specs — mailbox selector offers only inbound-capable mailboxes (Query DSL null check, never `ne: null`); list column and detail banner derive completeness from `externalId` + `mailbox.inboundStatus ∈ {CONFIGURED, VERIFIED}` and name the failing piece; the form no longer has mailbox fields; run `ng test --include` on the touched files and see them fail
- [x] 9.11 GREEN: implement the selector, column, banner and form cleanup; add i18n for the relation column (en + es); verify 9.10 passes

## 10. Packager and scaffold

- [x] 10.1 RED: extend the `wireToolsBackend` spec — imports/exports `TOOLS_MAILBOX_INBOUND` and `TOOLS_MAILBOX_SENDER`, registers both bridges, lists them in `TOOLS_BRIDGE_FILES`, adds `ToolsMailbox` to `TOOLS_AGGREGATES`, idempotent on a second run; run `pnpm --dir packages/cli install` once, then `pnpm cli:test` and see it fail
- [x] 10.2 GREEN: implement in `packages/cli/src/generator/packages/package-helpers.ts`; verify `pnpm cli:test` passes
- [x] 10.3 Regenerate the scaffold mirror with `node scripts/packager/publish.mjs`; verify the mirror contains `@app/tools/mailbox`, `@bridges/tools/mailbox`, `@aurora/modules/mailbox/{google,outbound}` and the new `package.json` dependencies, and that the mirror drift gate is clean

## 11. Documentation and skills

- [x] 11.1 Add a "mailbox" section to `backend/.claude/skills/catalyst-tools/SKILL.md` (what a catalog row is, directions and statuses, secret formats and templates, the two ports and when to use each, `MAILER_ENABLED` requirement, Microsoft `Mail.Send` and Google domain-wide delegation prerequisites, the D1 naming distinction, what does NOT belong) and update its trigger description; update `blueprint/tools/CONTEXT.md`; verify the section names every token and endpoint introduced
- [x] 11.2 Update the mailbox section of `backend/.claude/skills/catalyst-provider-composition/SKILL.md`: the descriptor records, the `GOOGLE` provider, the outbound side, and the system-mail swap recipe (a Graph-only company replaces `useClass` in `@config/mailer` with a Graph transport service built on the shared Graph transport — not built in this change); verify it contains no claim about code that does not exist
- [x] 11.3 Invoke `catalyst-update-skill-registry` to regenerate `.claude/skills/REGISTRY.md`; verify the registry diff lists only the two edited skills

## 12. Verification

- [x] 12.1 Run every scoped suite (`src/@aurora/modules/mailbox/`, `src/@config/mailbox/`, `src/@app/tools/`, `src/@bridges/tools/mailbox/`, `src/@app/business-partner-portal/`), `pnpm cli:test`, the frontend scoped specs, `pnpm --filter aurora-back exec tsc --noEmit`, the lint, `pnpm br:validate` and `pnpm hr:validate`; verify all green
- [x] 12.2 SPEC CONFORMITY — in FRESH context, not by the implementer, with a READ-ONLY verifier (Read/Grep/Glob + Bash for scoped tests only): walk every requirement and scenario of the five delta specs in this change and classify each as implemented / partial / missing with evidence (file:line and the covering test); checked boxes here are not evidence; any partial or missing item returns to implementation before 12.3
- [x] 12.3 SECURITY REVIEW — `/security-review` over the change's diff in FRESH context, not by the implementer (credential storage and decryption, secret parsing, OAuth2 token minting, Graph/Gmail host allow-lists, TLS settings, new send-mail endpoints and their permissions, secret leakage in logs/errors/responses, the inbound port handing a decrypted secret across BCs); fix every confirmed finding and record each with its evidence (AC #4)
- [x] 12.4 FINAL VERIFICATION — `judgment-day` in FRESH context (two blind judges → orchestrator verifies every severe finding → fix → one scoped re-judge), plus `/code-review high` because the diff touches `packages/`; the judges assess test quality (would each new test fail if the logic broke?); verify the re-judge returns no open severe finding
- [x] 12.5 Tick T-254's acceptance criteria with evidence (#1 catalog stores inbound and outbound with encrypted credentials; #2 the catalog screen tests connectivity; #3 a BC references a mailbox by id and stores no connection; #4 security review with confirmed findings fixed) before opening the PR

## 13. After archive

- [x] 13.1 After `/opsx:archive`, run `/business-rules:promote` to derogate BR-BPP-LEGAL-ENTITY-002 and -003 and scaffold the new `tools/mailbox` rules (`blueprint/tools/business-rules/mailbox.md`, prefix `BR-TOOLS-MAILBOX`) and the new legal-entity rule; fill their bodies, then add the `@rule` citations to the handlers, sender, bridge adapters and ingestion service written in this change; verify `pnpm br:generate && pnpm br:validate` exits 0
