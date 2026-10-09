## Context

See proposal.md for motivation and specs/backend-mailbox-reading/spec.md for the behaviour contract.

T-150 left this shape (archived change `2026-10-09-add-mailbox-reader-port`, decisions D1–D11 there):

- `@aurora/modules/mailbox/` holds the port: the abstract `MailboxReaderService` (port and DI token), the neutral
  types, `MAILBOX_READER_ERROR_CODE` + `MailboxReaderError`, and `mailbox-isolation.spec.ts`.
- `@aurora/modules/mailbox/microsoft-365/` is the only adapter, reachable through its own sub-barrel.
- `@config/mailbox/mailbox-reader.module.ts` binds the port to that adapter with a fixed `useClass`. No module
  imports `MailboxReaderModule` yet; T-151 will be the first.

Three facts of the existing code shape this design:

- The isolation guard rejects any port source matching `/microsoft|graph|odata/i` and expects exactly four barrel
  exports. Adding `MAILBOX_PROVIDER = { MICROSOFT_365, IMAP }` to the port breaks both checks by design.
- The Microsoft 365 adapter is constructed with no arguments (`new binding.useClass()` in the module spec). It
  validates the address with a private `ADDRESS_PATTERN` and maps a bad address to `MAILBOX_UNREACHABLE`.
- The packager copies `backend/**` into `packages/cli/src/templates/backend/application/` and derives the scaffold
  `package.json` from `backend/package.json`, so the new files and the new dependency reach the mirror with no
  packager edit (HR-ARTIFACTS-001).

`imapflow` facts this design relies on, read from the 2.2.11 package typings and sources:

- `doSTARTTLS: true` means the connection must upgrade to TLS and fails when STARTTLS is not offered.
- `logger: false` disables its internal pino logger.
- Fetching uses `BODY.PEEK`, so it never sets `\Seen`.
- `getMailboxLock(path, { readOnly: true })` opens the folder with EXAMINE.
- `MailboxObject.uidValidity` is a `bigint`.
- `messageMove` sends `MOVE` when the server advertises it. Otherwise it falls back to COPY, then `\Deleted`, then
  `UID EXPUNGE` (with UIDPLUS) or plain `EXPUNGE` (without it).
- `download(uid, part, { uid: true })` decodes base64 and quoted-printable. It converts the charset only for
  inline or undisposed `text/plain` and `text/html` parts.
- Socket, TLS and DNS errors pass through with Node's own code (`ECONNREFUSED`, `ENOTFOUND`, …).
  `AuthenticationFailure` marks a refused login.

## Goals / Non-Goals

**Goals:**

- An IMAP adapter that satisfies the same port contract as the Microsoft 365 one. It is unit-tested with
  `imapflow` mocked at the module boundary, so no test touches the network.
- A dispatcher that lets one deployment read both kinds of mailbox through one injected port, with the type checker
  catching a provider that has no adapter.

**Non-Goals:**

- Connection pooling, IDLE or push: one short-lived connection per call is enough for scheduled ingestion.
- OAuth2 / XOAUTH2 login over IMAP: the secret carries a username and password only.
- Creating folders: a missing folder is a configuration error that the connection test reports.
- Plaintext IMAP, or opting out of certificate verification.
- A guard against the plain-`EXPUNGE` side effect on servers without MOVE (see Risks).

## Decisions

### D1. File layout (HR-PORTS-001, HR-BARRELS-004)

```
backend/src/@aurora/modules/mailbox/
  index.ts                      unchanged lines; now also re-exports MAILBOX_PROVIDER through mailbox-reader.types.js
  mailbox-reader.types.ts       + MAILBOX_PROVIDER, MailboxProvider, MailboxConnection.provider
  mailbox-address.ts            (+ .spec.ts) isMailboxAddress(): the shared address shape (D9); NOT re-exported by index.ts
  mailbox-isolation.spec.ts     rewritten (D4)
  microsoft-365/                behaviour unchanged; imports isMailboxAddress instead of its private ADDRESS_PATTERN
  imap/
    index.ts                    exports ImapMailboxReaderService only
    imap-connection.ts          (+ .spec.ts) parseImapConnection(): address + secret parsing and validation
    imap-message-ref.ts         (+ .spec.ts) encode/decode of the opaque messageRef (D6)
    imap-folder-path.ts         (+ .spec.ts) display path → server path over a LIST result (D7)
    imap-error.ts               (+ .spec.ts) toMailboxReaderError(): imapflow/Node failure → port error (D10)
    imap-mailbox-reader.service.ts (+ .spec.ts) the adapter: connection lifecycle and the four port methods
backend/src/@config/mailbox/
  mailbox-reader.module.ts      bindings: both adapters + the dispatcher (D3)
  mailbox-reader-dispatcher.service.ts (+ .spec.ts) MailboxReaderDispatcherService (D3)
  mailbox-reader.module.spec.ts updated (D3)
```

The IMAP folder mirrors `microsoft-365/`: a connection parser, small pure helpers each with their own spec, one
service, and a sub-barrel that exports only the service. Only files under `imap/` import `imapflow`. Pure helpers
take plain values (strings, a `{ path, delimiter }[]` LIST projection), never an `imapflow` type. That keeps them
testable without the mock and keeps library types inside the service file.

### D2. The provider set in the port

`mailbox-reader.types.ts` gains:

```ts
export const MAILBOX_PROVIDER = { MICROSOFT_365: 'MICROSOFT_365', IMAP: 'IMAP' } as const;
export type MailboxProvider = (typeof MAILBOX_PROVIDER)[keyof typeof MAILBOX_PROVIDER];
```

`MailboxConnection` gains `provider: MailboxProvider`. This uses the same const-map pattern as
`MAILBOX_READER_ERROR_CODE` (skill `typescript`). The values are upper-case names, not library identifiers.

*Alternative rejected:* a separate `provider` argument on every method. It changes four signatures instead of one
type, and the connection is already the per-mailbox bundle.

### D3. Dispatcher in the composition point

`MailboxReaderDispatcherService extends MailboxReaderService` lives in `@config/mailbox/`. It is the only class
besides the module that names the adapters. Its constructor receives both adapters by class injection:

```ts
@Injectable()
export class MailboxReaderDispatcherService extends MailboxReaderService {
  private readonly adapters: Record<MailboxProvider, MailboxReaderService>;

  constructor(microsoft365: Microsoft365MailboxReaderService, imap: ImapMailboxReaderService) {
    super();
    this.adapters = { [MAILBOX_PROVIDER.MICROSOFT_365]: microsoft365, [MAILBOX_PROVIDER.IMAP]: imap };
  }
  // each method: return this.adapters[connection.provider].<method>(connection, ...rest);
}
```

- The `Record<MailboxProvider, …>` literal is the compile-time completeness check. Adding a value to
  `MAILBOX_PROVIDER` without an entry fails `tsc` in this file.
- The methods forward unchanged. There is no try/catch and no wrapping: an adapter's `MailboxReaderError` reaches
  the consumer as it was thrown.
- There is no runtime guard for an unknown provider. `MailboxProvider` is a closed type, and T-151 owns validating
  what it reads from its table. A guard here would hide a visible type error behind a silent fallback (golden
  rule 2).

The bindings become:

```ts
export const mailboxReaderProviderBindings: Provider[] = [
  Microsoft365MailboxReaderService,
  ImapMailboxReaderService,
  { provide: MailboxReaderService, useClass: MailboxReaderDispatcherService },
];
```

`MailboxReaderModule` still exports only `MailboxReaderService`, so consumers never see an adapter. The module
spec keeps three properties and swaps the expected class:

1. The port binds by `useClass` to `MailboxReaderDispatcherService`.
2. The bound instance is `instanceof MailboxReaderService` with the four methods.
3. The file text contains no `process.env` and no ternary.

The dispatcher spec builds the dispatcher with two hand-made fakes extending `MailboxReaderService`. It asserts:

- routing per provider for each of the four methods, with the other adapter's spy not called;
- the same error instance is rethrown;
- no completeness test: the build type-checks the dispatcher's own `Record<MailboxProvider, MailboxReaderService>`, so a provider without an adapter fails `tsc` there.

*Alternatives rejected:*

- **Keep one binding per project.** The legal entities of one deployment mix both providers (PRD F1).
- **A factory provider (`useFactory`) that switches on the provider.** It is equivalent but less readable, and the
  module spec's "no ternary" check would need to change.
- **A dispatcher inside `@aurora/modules/mailbox`.** The port would then import its adapters, which is exactly what
  HR-BARRELS-004 and the isolation guard forbid.

### D4. Isolation guard rewrite

`mailbox-isolation.spec.ts` asserts:

1. The port barrel exports exactly `MAILBOX_INBOX_FOLDER`, `MAILBOX_PROVIDER`, `MAILBOX_READER_ERROR_CODE`,
   `MailboxReaderError` and `MailboxReaderService`.
2. No non-spec port source file (the folder's own `.ts` files, not subfolders):
   - imports `./microsoft-365` or `./imap`;
   - imports `imapflow`;
   - contains the Graph type markers `graph` or `odata` (case-insensitive).

   The old `microsoft` token is dropped from this check, because `MICROSOFT_365` is now a legitimate provider name.
3. `@aurora/modules/mailbox/microsoft-365/index.js` exports only `Microsoft365MailboxReaderService`.
4. `@aurora/modules/mailbox/imap/index.js` exports only `ImapMailboxReaderService`.
5. With `vi.mock('imapflow', () => { throw … })`, importing the port barrel resolves. This proves the library is
   unreachable through the port surface, the same technique as the PDF guard.

How the guard is shown to fail: add `export * from './imap/index.js';` to the port barrel temporarily and run the
spec. Checks 1 and 5 must fail. Then revert. The task records the observed failure as evidence.

`@config/mailbox` stays excluded from the guard: it is the composition seam that names the adapters.

### D5. Connection lifecycle and TLS

Every port call opens one `ImapFlow` client, does its work, and closes it in `finally`: `logout()`, falling back
to `close()` if logout throws. No client is cached between calls. This rules out cross-mailbox state by
construction (spec scenario "Two mailboxes are read through the same port instance"), and the call volume is a
scheduled sweep per legal entity.

Client options:

```ts
{ host, port, secure, auth: { user: username, pass: password },
  doSTARTTLS: secure ? undefined : true,          // STARTTLS mandatory when not implicit TLS
  tls: { rejectUnauthorized: true },               // explicit; never overridable from the secret
  logger: false,                                  // no command, response or credential reaches a log
  disableAutoIdle: true,
  connectionTimeout, greetingTimeout, socketTimeout } // fixed adapter constants, not read from the secret
```

- `rejectUnauthorized: true` is written out even though it is Node's default. The spec makes it a contract, and a
  reviewer should see it in the diff.
- `servername` is not set: imapflow derives it from `host` and leaves it out for an IP literal, which Node's SNI
  rejects. Certificate validation still checks the IP against the certificate.
- The secret cannot change any TLS option: the parser builds the options and never spreads the parsed JSON.

### D6. `messageRef` encoding

`messageRef = "imap1." + base64url(JSON.stringify({ p: <server folder path>, v: <UIDVALIDITY as decimal string>, u: <UID> }))`.

- It carries the resolved server path (D7), so fetch and move need no new LIST round trip.
- UIDVALIDITY is written as a decimal string because it is a `bigint` and JSON has no `bigint`.
- The value is opaque: consumers store `internetMessageId`, never `messageRef` (T-150 D2).

Decoding validates every part:

- the `imap1.` prefix and valid base64url;
- a JSON object;
- `p` a non-empty string;
- `v` matching `^[0-9]+$`;
- `u` a safe positive integer.

Any failure is `MESSAGE_NOT_FOUND` ("not a reference this adapter produced"). After decoding, the adapter opens `p`.
It rejects with `MESSAGE_NOT_FOUND` when the folder no longer exists, when `mailbox.uidValidity !== BigInt(v)`, or
when the UID is absent.

`attachmentRef` is the MIME part number from `bodyStructure` (for example `2` or `1.2`), validated against
`^[0-9]+(\.[0-9]+)*$`. A malformed value, or a `DownloadNotFound` from `download`, is `MESSAGE_NOT_FOUND`.

*Alternative rejected:* a plain `folder:uidvalidity:uid` string. A folder name may contain `:`, and quoting rules
would be ad hoc. The `imap1` version tag leaves room to change the format without misreading old references.

### D7. Folder path mapping

A port path is `/`-separated display names (T-150 D3). To resolve it:

1. Run `client.list()` once per call. It yields every folder's server `path` and its `delimiter`.
2. Split the port path on `/`. If the first segment equals `Inbox` case-insensitively, replace it with `INBOX`.
3. Join the segments with the delimiter that LIST reported for `INBOX`. If the server reports a flat namespace
   (`null` delimiter), only a single-segment path can resolve.
4. Look for that single candidate among the listed paths. Nothing else is tried: no namespace prefix and no
   case folding beyond the first `Inbox` segment.
5. If the candidate is not listed, reject with `FOLDER_NOT_FOUND`. A segment that itself contains the server
   delimiter cannot be addressed and also ends in `FOLDER_NOT_FOUND`.

`imap-folder-path.ts` is pure: it takes `(portPath, listEntries)` and returns the server path or `null`. Every
mapping case is unit-tested without the mock.

*Alternative rejected:* also trying the path under the personal namespace prefix (Courier roots every folder under
`INBOX.`). No incident asks for it (YAGNI); see Risks.

### D8. The four port methods

- **`listMessages`**
  1. Open the folder with `getMailboxLock(path, { readOnly: true })` (EXAMINE), so no flag can change.
  2. If `exists === 0`, return `[]`.
  3. Otherwise run `fetch('1:*', { uid, envelope, bodyStructure, internalDate })`.
  4. Map each message:
     - `internetMessageId` comes from `envelope.messageId`;
     - `from` is the first sender's address or `null`;
     - `receivedAt` is `internalDate`.
  5. A message without `Message-ID` or without an internal date is `UNEXPECTED_RESPONSE`, the same rule as the
     Microsoft 365 adapter.
  6. Attachments come from a walk of `bodyStructure`:
     - a leaf part with a `filename` (from disposition or type parameters) is a file attachment;
     - `isInline` is `disposition === 'inline'`;
     - `size` is the part's reported size;
     - `message/rfc822` parts are skipped without descending into them.
  7. Sort by `internalDate` ascending, then UID ascending. No body content is fetched.
- **`getAttachmentContent`**
  1. Decode the ref and open the folder read-only.
  2. Check UIDVALIDITY.
  3. Call `download(uid, attachmentRef, { uid: true })` and collect the stream into a `Buffer`. Collect every
     chunk; do not pass `maxBytes`. The consumer refuses oversize attachments from the listed `size` before
     calling.
- **`moveMessage`**
  1. Decode the ref.
  2. Resolve the destination with D7, and reject with `FOLDER_NOT_FOUND` before touching anything.
  3. Open the source read-write and check UIDVALIDITY.
  4. Call `messageMove(String(uid), destinationPath, { uid: true })`, as provided by the library (MOVE, or the
     COPY + delete fallback).
  5. A `false` result is `UNEXPECTED_RESPONSE`.
- **`testConnection`**
  1. Connect, which covers TLS and login.
  2. Run `list()` once and resolve every named folder with D7.
  3. Never select a folder and never fetch.

All folder work runs under a mailbox lock that is released in `finally`, before the client is closed.

### D9. Role of `connection.address`

The address stays the mailbox's identity in the port, but IMAP never logs in with it. The login uses `username`
from the secret, and there is no fallback from `username` to the address: the JSON declares the login (golden
rule 1).

The address is validated before connecting with the same shape the Microsoft 365 adapter uses. A bad address is
`MAILBOX_UNREACHABLE`, which keeps both adapters' contracts symmetrical. The shape rejects whitespace and line
breaks, so the address is safe to quote in an error message.

Two adapters now need the shape, so the pattern moves from `microsoft-365-connection.ts` into
`mailbox-address.ts` in the port folder. That file exports `isMailboxAddress(address: string): boolean`, and the
port barrel does not re-export it; adapters import it relatively (`../mailbox-address.js`), as they already import
`../mailbox-reader.error.js`. The Microsoft 365 adapter's behaviour and specs stay identical. Only its import
changes.

*Alternative rejected:* a copy of the regex in `imap/`. Two copies drift apart.

### D10. Error mapping (`imap-error.ts`)

| Source of the failure                                                                 | Port category          |
| ------------------------------------------------------------------------------------- | ---------------------- |
| Address not a single e-mail address (D9)                                              | `MAILBOX_UNREACHABLE`  |
| Secret not JSON, missing field, invalid field (D11)                                   | `INVALID_CREDENTIALS`  |
| `AuthenticationFailure`, or response code `AUTHENTICATIONFAILED`                      | `INVALID_CREDENTIALS`  |
| STARTTLS not offered (`doSTARTTLS: true` refusal)                                     | `MAILBOX_UNREACHABLE`  |
| TLS handshake / certificate errors (`CERT_*`, `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, `DEPTH_ZERO_SELF_SIGNED_CERT`, `ERR_TLS_CERT_ALTNAME_INVALID`, `ERR_SSL_*`) | `MAILBOX_UNREACHABLE`  |
| Folder path not resolved (D7), or destination missing on move                         | `FOLDER_NOT_FOUND`     |
| Malformed or foreign `messageRef` or `attachmentRef`, UIDVALIDITY changed, UID absent, `DownloadNotFound`, source folder of a ref gone | `MESSAGE_NOT_FOUND`    |
| `ECONNREFUSED`, `ENOTFOUND`, `EAI_AGAIN`, `ETIMEDOUT`, `ECONNRESET`, `EPIPE`, imapflow connection/greeting/socket timeout or `NoConnection` | `PROVIDER_UNAVAILABLE` |
| Anything else (a `NO`/`BAD` the table does not name, `messageMove` returning `false`, a listed message without Message-ID or date) | `UNEXPECTED_RESPONSE`  |

- Errors are built fresh, with no `cause`: an imapflow error can carry the server's response text, and that text
  can echo the username.
- The message may name the category, the address and the folder path. It never names the host, the username, the
  password or server text.
- The function receives `unknown` and narrows it with type guards (skill `typescript`). It never casts, which keeps
  it compliant with HR-ACL-001 in spirit; that rule's globs do not reach `@aurora`.
- A `MailboxReaderError` thrown inside the adapter passes through unchanged.
- There are no retries. A transient failure surfaces as `PROVIDER_UNAVAILABLE`, and the consumer's next scheduled
  run is the retry. IMAP has no `Retry-After` equivalent to honour.

### D11. Secret parsing (`imap-connection.ts`)

`parseImapConnection(connection)` runs these steps in order:

1. Validate the address (D9).
2. `JSON.parse` the secret. On failure, report "not valid JSON" with no `cause`.
3. Require a JSON object.
4. Validate the fields:
   - `host` is a non-empty string, matched by a DNS name pattern or accepted by `net.isIP`;
   - `port` is `Number.isInteger` and in 1–65535;
   - `secure` is `typeof boolean`;
   - `username` and `password` are non-empty strings.

Each failure is `INVALID_CREDENTIALS` with a message that names the field only. The parser returns a typed
`ImapConnection` that never leaves `imap/`. Unknown extra keys are ignored and never forwarded to `imapflow`.

### D12. Dependency and version pin

The dependency is `"imapflow": "^2.2.11"` in `backend/package.json` `dependencies`. It ships its own types, so no
`@types` package is needed. It is an ESM package with an `import` export, which matches the backend's
`module: nodenext`.

Evidence for the release-age rule:

- `pnpm-workspace.yaml` sets only `minimumReleaseAgeExclude`, not `minimumReleaseAge`.
- `.npmrc` sets neither.
- No global pnpm `config.yaml` and no `PNPM_CONFIG_*` variable exists.
- The repo pins `packageManager: pnpm@12.5.1`. Its CHANGELOG states "The built-in 1440-minute default stays
  non-strict".

So the effective rule is 24 hours. On 2026-10-09 09:54 UTC, the newest mature version is **2.2.11** (published
2026-10-08 08:26 UTC); 2.3.0 (published 2026-10-08 14:12 UTC) is younger than 24 hours.

The caret matches the backend's convention (`"pdfmake": "^0.3.11"`). The lockfile records the version actually
resolved at install time. That may be 2.3.0 once it has aged past 24 hours, which the caret allows and pnpm's
default permits. Implementation re-checks with `npm view imapflow time` and records the resolved version in the
task.

### D13. Test strategy and runner

The work is test-first per file (`superpowers:test-driven-development`). The runner is
`pnpm --filter aurora-back test src/@aurora/modules/mailbox/` and `pnpm --filter aurora-back test src/@config/mailbox/`,
never with a `--` before the path.

- Pure helpers (`mailbox-address`, `imap-connection`, `imap-message-ref`, `imap-folder-path`, `imap-error`) are
  tested directly with plain values and no mock. Each case must fail if its branch is broken. For example: a
  `port: 70000` passes if the range check is removed, so the test must catch that; and an error message must never
  contain the bad value.
- The adapter service uses `vi.mock('imapflow', …)` at the module boundary. The fake `ImapFlow` class records its
  constructor options and scripts `connect`, `list`, `getMailboxLock`, `fetch` (async iterator), `download`
  (Readable), `messageMove`, `logout` and `close`. Assertions:
  - the constructor options: `logger: false`, `doSTARTTLS: true` when `secure: false`, `tls.rejectUnauthorized`
    true, and no secret key spread into the options;
  - `getMailboxLock(…, { readOnly: true })` for list and fetch;
  - `logout` is called on success and on every failure path;
  - the bodyStructure walk skips `message/rfc822` and marks inline parts;
  - the ordering;
  - UIDVALIDITY mismatch gives `MESSAGE_NOT_FOUND`;
  - a missing destination gives `FOLDER_NOT_FOUND`, and `messageMove` is never called;
  - `testConnection` never calls `getMailboxLock` or `fetch`;
  - for every failure path, the error's `message` and `JSON.stringify` of its own properties contain neither the
    password nor the username.
- The dispatcher and module specs are as in D3.
- The isolation guard is as in D4, observed to fail once.
- No integration test against a live IMAP server is added. A manual smoke test against a real mailbox (for example,
  a Dovecot container or the client's server) is optional and stays outside CI.

### D14. Skill update and scaffold mirror

- **Skill.** `backend/.claude/skills/catalyst-provider-composition/SKILL.md` gains a section on the per-mailbox
  dispatcher case:
  - when several adapters must coexist in one deployment, `@config/<bc>` binds the port to a dispatcher keyed by a
    port-declared const map;
  - the completeness check comes from a `Record<…>`;
  - the selection is data the caller declares, never an environment variable;
  - the barrel-isolation guidance is adjusted for a composition point that imports every adapter.

  The registry is then regenerated with the `catalyst-update-skill-registry` skill (`.claude/skills/REGISTRY.md`).
- **Mirror.** After the code is green, run `node scripts/packager/publish.mjs` and commit the regenerated
  `packages/cli/src/templates/backend/application/` (`src/@aurora/modules/mailbox/**`, `src/@config/mailbox/**`,
  `package.json`) (HR-ARTIFACTS-001). `scripts/packager/**` is not edited.

## Risks / Trade-offs

- **[Move fallback on a server without MOVE expunges every `\Deleted` message when the server also lacks UIDPLUS]**
  → Accepted, with no guard. A message already flagged `\Deleted` is asking for that expunge. Microsoft 365,
  Gmail and Dovecot advertise MOVE. No incident justifies a capability check or a refusal (YAGNI, golden rule 3).
  `messageMove` is used as the library ships it.
- **[Copy succeeded but the delete failed in the fallback, leaving the message in both folders]** → `messageMove`
  returns `false` and the adapter rejects with `UNEXPECTED_RESPONSE`. The consumer deduplicates by
  `internetMessageId` (T-151), so the next run does not ingest it twice.
- **[One connection per call costs a TLS handshake and a login for each message moved]** → This is bounded by the
  pending messages per sweep, and invoice mailboxes are low volume. Pooling would add per-mailbox state that the
  port contract avoids. Revisit only with a measured incident.
- **[UIDVALIDITY reset between listing and processing]** → References reject with `MESSAGE_NOT_FOUND`. The next
  listing produces fresh references. This is the behaviour the spec requires.
- **[Inline `text/plain` or `text/html` parts with a filename are charset-converted to UTF-8 by `download`]** →
  This affects only inline text parts. Invoices arrive as PDF or XML attachments with disposition `attachment`,
  which are returned byte for byte. The case gets a unit test stating the current behaviour, so a change is
  visible.
- **[Servers that root personal folders under a namespace prefix (for example Courier's `INBOX.`)]** → The
  configuration must write the full path (for example `Inbox/Processed` instead of `Processed`). `testConnection`
  reports a wrong path as `FOLDER_NOT_FOUND` before ingestion starts. Namespace-prefix support is added only with a
  real incident (YAGNI).
- **[Importing `MailboxReaderModule` loads `imapflow` and its dependencies (pino, mailsplit, iconv-lite)]** → No
  module imports it until T-151, and a deployment that reads mail needs it anyway.
- **[`imapflow` releases often (eight releases in two weeks)]** → The caret allows patch and minor updates within 2.x;
  the lockfile pins the resolved version, and pnpm's 24-hour age gate filters fresh releases.

## Migration Plan

The change is additive:

- There are no data changes and no consumer.
- `MailboxConnection.provider` is a new required field, and nothing builds a connection yet.
- The deploy is the normal build, with `pnpm install` picking up `imapflow`. Rollback is reverting the commit.

Per-client operational setup, outside the code: an IMAP account reachable over implicit TLS (usually port 993) or
STARTTLS (usually 143), with a certificate trusted by Node's CA store. Its credentials go into the legal entity's
`mailboxCredentials` as the JSON from D11 once T-151 exposes the provider.
