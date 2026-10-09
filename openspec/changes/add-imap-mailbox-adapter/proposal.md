## Why

The IAG7 supplier portal (PRD F1) connects each legal entity's mailbox "through Microsoft 365 (Graph API) or
IMAP". T-150 delivered the mailbox reading port with a Microsoft 365 adapter only, bound as the single
implementation of the project, so a mailbox that offers only IMAP cannot be read at all, and a deployment cannot
read a Microsoft 365 mailbox and an IMAP mailbox side by side. Backlog task **T-253**; T-151 (scheduled
ingestion) is the consumer of both.

## What Changes

- The port declares the mail providers it can be routed to: a const map
  `MAILBOX_PROVIDER = { MICROSOFT_365, IMAP } as const` and its `MailboxProvider` type, the same const-map shape
  as `MAILBOX_READER_ERROR_CODE`. The port knows provider NAMES only, never a library or protocol type.
- `MailboxConnection` gains a required `provider: MailboxProvider`. The four method signatures of
  `MailboxReaderService` do not change. **BREAKING** at type level for any caller building a connection; there is
  no caller yet (T-151 is the first one).
- Adapter selection becomes per mailbox. A dispatcher implementation of `MailboxReaderService` lives in the
  composition point `backend/src/@config/mailbox/` and forwards each call to the adapter that
  `connection.provider` names. It holds a `Record<MailboxProvider, MailboxReaderService>`, so the type checker
  fails when a declared provider has no adapter. `MailboxReaderModule` binds the port to the dispatcher with a
  fixed `useClass`; the choice stays a code decision (no environment variable, no runtime switch other than the
  provider each connection declares). The consumer still injects only the port; `@config/mailbox` remains the
  only place that knows the adapters.
- New adapter submodule `backend/src/@aurora/modules/mailbox/imap/`, with its own sub-barrel that the port barrel
  never re-exports. It implements the full port over IMAP: list the messages of a folder with attachment
  metadata, fetch one attachment's content, move a message, test the connection. Credentials arrive per call
  inside the existing opaque `secret`, as JSON with `host`, `port`, `secure`, `username` and `password`; the
  adapter parses and validates its own format, as the Microsoft 365 adapter does with its own. The adapter does
  not know what a legal entity is.
- Library: `imapflow` (MIT, ships its own types, actively maintained; `imap` and `imap-simple` are abandoned since
  2022), configured with `logger: false` so nothing about the connection reaches the logs. New dependency in
  `backend/package.json`, at a version that satisfies pnpm's minimum release age at install time.
- Transport security is mandatory: `secure: true` uses implicit TLS; `secure: false` requires STARTTLS and fails
  when the server does not offer it. The server certificate is always verified. Plaintext IMAP is not supported.
- Adapter-internal points that `design.md` details: `messageRef` encodes folder, UIDVALIDITY and UID, because
  `getAttachmentContent` and `moveMessage` receive no folder; `/`-separated folder paths (first segment `Inbox` =
  the IMAP `INBOX`) are mapped to the server's hierarchy delimiter; IMAP failures map to the existing
  `MailboxReaderError` codes, with no new code.
- The isolation guard (`mailbox-isolation.spec.ts`) is extended: no `imapflow` type leaves the IMAP submodule,
  and the port's public surface gains exactly `MAILBOX_PROVIDER`. Its provider-name check is narrowed from "no
  provider name in the port sources" to "no adapter import and no library or protocol type in the port
  sources", because the port now names its providers by design.
- The Microsoft 365 adapter's behaviour does not change; it ignores `provider`.
- The CLI scaffold mirror (`packages/cli/src/templates/backend/application/`) is regenerated, so new projects
  ship the IMAP adapter, the dispatcher and the new dependency.
- Out of scope: the legal entity's `mailboxProvider` field, passing it in the connection and its
  `isConfigurationComplete` rule belong to T-151 (the consumer); a centralized N:1 mailbox catalog (inbound plus
  SMTP outbound, connectivity test screen) is deferred to T-254 (milestone m-27). Neither changes the port or the
  adapters delivered here.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `backend-mailbox-reading`: the connection carries the provider it must be read with; "exactly one adapter is
  bound per project" becomes "the port is bound to a dispatcher that routes each call to the adapter of the
  connection's provider, with every declared provider covered by an adapter"; the isolation requirement allows
  the port to name providers while still forbidding adapter and library types on its surface; and new
  requirements describe the IMAP adapter (secret format and validation, mandatory TLS with a verified
  certificate, folder and message addressing, error mapping, secret hygiene in logs and errors).

## Business rules affected

- `BR-BPP-LEGAL-ENTITY-002` — mantiene: the IMAP password travels inside `mailboxCredentials`, which the consumer
  decrypts and hands to the port as the opaque per-call `secret`; the adapter never persists, returns, logs
  (`logger: false`) or embeds it in an error, so the rule's "no read returns it" guarantee holds unchanged.
- `BR-BPP-LEGAL-ENTITY-001` — mantiene: untouched here. Adding the mailbox provider to the completeness verdict is
  T-151's decision, not this change's.

## Harness rules applicable

- `HR-PORTS-001` — COMPLY: the port and the IMAP adapter live in `@aurora/modules/mailbox` and import nothing
  from `@app`; the provider names in `MAILBOX_PROVIDER` are mailbox concepts, and the consumer hands the port its
  connection instead of the port reading a legal entity.
- `HR-BARRELS-004` — COMPLY: consumers import the port through `@aurora/modules/mailbox/index.js`; the IMAP
  adapter is reachable only through its sub-barrel `@aurora/modules/mailbox/imap/index.js`, imported solely by
  `@config/mailbox` and the adapter's own specs.
- `HR-BARRELS-002` — COMPLY: governs `@bridges` module barrels; nothing is added under `@bridges`, and the same
  contract-vs-wiring split holds for the `@aurora` barrels (the port barrel never re-exports an adapter).
- `HR-ARTIFACTS-001` — COMPLY: the CLI scaffold mirror is a tracked artifact with a drift gate; it is regenerated
  with `node scripts/packager/publish.mjs` and committed, and `scripts/packager/**` itself is not edited.

## Impact

- **New code**: `backend/src/@aurora/modules/mailbox/imap/**` (adapter submodule, the artifact the task allows)
  and the dispatcher in `backend/src/@config/mailbox/` (approved by the owner).
- **Edited code**: `backend/src/@aurora/modules/mailbox/mailbox-reader.types.ts` (`MAILBOX_PROVIDER`,
  `MailboxProvider`, `MailboxConnection.provider`), `mailbox-isolation.spec.ts`,
  `backend/src/@config/mailbox/mailbox-reader.module.ts` and its spec. The Microsoft 365 adapter's specs only
  gain the new field in their connection fixtures, and its address check moves to a shared, non-exported
  `mailbox-address.ts` in the port folder, with identical behaviour (design D9).
- **Dependencies**: `imapflow` added to `backend/package.json` and `pnpm-lock.yaml`; the packager carries it into
  the scaffold's `package.json`. This is why T-253 runs supervised.
- **Boot graph**: importing `MailboxReaderModule` now loads both adapters and `imapflow`; no module imports it
  until T-151.
- **Mirror**: `packages/cli/src/templates/backend/application/` regenerated (`src/@aurora/modules/mailbox/**`,
  `src/@config/mailbox/**`, `package.json`).
- **Skills**: `backend/.claude/skills/catalyst-provider-composition/SKILL.md` gains the per-mailbox dispatcher
  case beside the one-adapter-per-project binding, and `.claude/skills/REGISTRY.md` is regenerated.
- **External systems**: any IMAP server reachable over implicit TLS or STARTTLS with a certificate trusted by the
  Node runtime.
- **Security surface**: credential parsing and TLS handling; `/security-review` in fresh context runs before the
  verification gate (task AC #4).
- **Consumers**: none in this change; T-151 builds connections with `provider` from the legal entity.
