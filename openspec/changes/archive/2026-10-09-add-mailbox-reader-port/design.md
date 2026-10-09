## Context

See proposal.md for motivation and specs/backend-mailbox-reading/spec.md for the behaviour contract.

The design mirrors one precedent end to end: `@aurora/modules/pdf`. There, an abstract class
(`PdfRendererService`) is port and DI token, neutral types live beside it, the adapter sits in a submodule with
its own sub-barrel (`pdf/pdfmake/`) that the port barrel never re-exports, `@config/pdf` binds the port with a
fixed `useClass`, and `pdf-isolation.spec.ts` guards the barrel. `@aurora/modules/index.ts` and
`@config/index.ts` re-export the port barrel and the config barrel. No module imports `PdfRendererModule` until
a consumer needs it; the same holds here until T-151.

The difference that shapes the isolation guard: the PDF adapter carries a third-party library, so its guard
mocks the library to throw. The mailbox adapter carries no library — the provider surface is HTTP shapes and
Graph type names — so the guard proves isolation over exports and source text instead.

The CLI packager copies `backend/**` with `src/@aurora/**` and `src/@config/**` included by its `**/*` glob
(`scripts/packager/backend/application.mjs`), so the new folders reach the scaffold mirror with no packager edit.

## Goals / Non-Goals

**Goals:**

- A port T-151 can consume and T-253 can implement over IMAP without changing a signature.
- A Microsoft 365 adapter with no new dependency, deterministic under unit test (stubbed `fetch`, fake timers).

**Non-Goals:**

- Per-mailbox adapter selection (T-253 decides it).
- Marking messages read, deleting messages, sending mail, delta queries or push notifications.
- Folder creation: a missing folder is a configuration error the connection test reports.
- A general HTTP client in `@aurora`: the fetch wrapper is private to the adapter submodule.

## Decisions

### D1. File layout (HR-PORTS-001, HR-BARRELS-004)

```
backend/src/@aurora/modules/mailbox/
  index.ts                         exports types, errors, port — never ./microsoft-365
  mailbox-reader.service.ts        abstract class MailboxReaderService (port + DI token)
  mailbox-reader.types.ts          MailboxConnection, MailboxMessage, MailboxAttachment, MAILBOX_INBOX_FOLDER
  mailbox-reader.error.ts          MAILBOX_READER_ERROR_CODE const map + MailboxReaderError
  mailbox-isolation.spec.ts        isolation guard (D9)
  microsoft-365/
    index.ts                       exports Microsoft365MailboxReaderService only
    microsoft-365-mailbox-reader.service.ts   (+ .spec.ts) the adapter
    microsoft-365-connection.ts    (+ .spec.ts) secret parsing and input validation
    microsoft-365-token-cache.ts   (+ .spec.ts) client-credentials token + cache
    microsoft-graph-request.ts     (+ .spec.ts) fetch wrapper: hosts, timeout, retry, error mapping
    microsoft-graph.types.ts       Graph response shapes — never exported by the sub-barrel
backend/src/@config/mailbox/
  index.ts
  mailbox-reader.module.ts         mailboxReaderProviderBindings + MailboxReaderModule
  mailbox-reader.module.spec.ts
```

`@aurora/modules/index.ts` gains `export * from './mailbox/index.js';` and `@config/index.ts` gains
`export * from './mailbox/index.js';`. The port lives in `@aurora`, not in `packages/core-back`, so no
core-back release is needed; the mailer is not reorganized.

### D2. Port surface

```ts
export abstract class MailboxReaderService {
  abstract listMessages(connection: MailboxConnection, folder: string): Promise<MailboxMessage[]>;
  abstract getAttachmentContent(
    connection: MailboxConnection,
    messageRef: string,
    attachmentRef: string,
  ): Promise<Buffer>;
  abstract moveMessage(
    connection: MailboxConnection,
    messageRef: string,
    destinationFolder: string,
  ): Promise<void>;
  abstract testConnection(connection: MailboxConnection, folders: string[]): Promise<void>;
}

export interface MailboxConnection { address: string; secret: string }
export interface MailboxAttachment {
  attachmentRef: string; name: string; contentType: string; size: number; isInline: boolean;
}
export interface MailboxMessage {
  messageRef: string; internetMessageId: string; subject: string;
  from: string | null; receivedAt: Date; attachments: MailboxAttachment[];
}
export const MAILBOX_INBOX_FOLDER = 'Inbox';
```

- `messageRef` is valid only while the message stays in its folder (a Graph `id` changes on move);
  `internetMessageId` is the identity a consumer stores. `moveMessage` therefore returns nothing: the consumer
  never needs the post-move reference.
- `listMessages` returns the whole folder (metadata only) rather than an async iterator: the consumer processes
  a bounded backlog per run, and an array keeps the port trivial for the IMAP adapter. Alternative rejected:
  a page/cursor parameter — it leaks the provider's paging model into the port.
- `isInline` is exposed rather than filtering inline images in the adapter: a signature logo and an invoice
  scan are both PNGs, and deciding which to ingest is the consumer's call, not the framework's.
- `testConnection(connection, folders)`: an empty array proves credentials and mailbox access; T-151 passes its
  source and processed folders so a missing processed folder is caught before any attachment is saved.

### D3. Folder addressing

A folder is a `/`-separated path of display names. The first segment `Inbox` (case-insensitive) maps to Graph's
well-known `inbox`, because the inbox's display name is localized (`Bandeja de entrada`); every other first
segment is looked up among the children of `msgfolderroot`, and each following segment among the children of
the previous folder, by `displayName` equality. The adapter resolves the path per call (no folder cache: two or
three small requests per run, and a cache would hide a renamed folder). A segment with no match →
`FOLDER_NOT_FOUND`. In the OData `$filter` literal, single quotes are doubled and the whole query value is
`encodeURIComponent`-ed; resolved folder ids are also URL-encoded when placed in a path. The same path
convention maps one-to-one onto an IMAP hierarchy for T-253.

### D4. "Pending" and listing

`GET /users/{address}/mailFolders/{folderId}/messages?$select=id,internetMessageId,subject,from,receivedDateTime&$orderby=receivedDateTime asc&$top=50`,
then follow `@odata.nextLink` until absent. A `nextLink` is followed only if it is HTTPS on
`graph.microsoft.com` (D7). The read flag is never selected nor patched. For every message (Graph's
`hasAttachments` leaves inline attachments out, so it is never used), the adapter lists `GET .../messages/{id}/attachments?$select=id,name,contentType,size,isInline`
(paged the same way); a 404 on that listing means a person moved the message after the page was read, so
the message is skipped and the others are still listed; `$select` keeps `contentBytes` out of the listing. Each entry's `@odata.type` decides:
`#microsoft.graph.fileAttachment` is mapped; `itemAttachment` and `referenceAttachment` are skipped, because
neither is a file the consumer could store (an attached mail item would need recursive parsing; a reference is
a link to OneDrive/SharePoint the app has no permission to read).

### D5. Attachment content and move

- Content: `GET /users/{address}/messages/{messageRef}/attachments/{attachmentRef}/$value` →
  `Buffer.from(await response.arrayBuffer())`. One attachment per call, so a heavy message never sits whole in
  memory.
- Move: `POST /users/{address}/messages/{messageRef}/move` with body `{ "destinationId": <resolved folder id> }`.

### D6. Authentication and token cache

- Secret format (Microsoft 365): JSON `{ "tenantId", "clientId", "clientSecret" }`, all non-empty strings.
  Validation before any request: `tenantId` is a GUID or a domain name (`^[a-z0-9-]+(\.[a-z0-9-]+)+$`,
  case-insensitive); `clientId` is a GUID; failure → `INVALID_CREDENTIALS`. The address must match a single
  e-mail shape with no `/ ? # % \` or whitespace; failure → `MAILBOX_UNREACHABLE`. Both are still
  `encodeURIComponent`-ed when interpolated.
- Token: `POST https://login.microsoftonline.com/{tenantId}/oauth2/v2.0/token`, form body
  `grant_type=client_credentials`, `client_id`, `client_secret`, `scope=https://graph.microsoft.com/.default`.
  A 400/401 with `invalid_client`, `unauthorized_client` or `invalid_tenant`-class errors → `INVALID_CREDENTIALS`.
- Cache: an in-memory `Map` on the adapter instance (a singleton provider), keyed by `tenantId`, `clientId` and a
  SHA-256 digest of `clientSecret` (`node:crypto`). Including the digest refines "per tenant+client": without
  it, a mailbox configured with the right client but a wrong secret would ride on another mailbox's valid token
  and its connection test would pass. Entries expire 60 s before `expires_in`. Only successful tokens are
  cached. A 401 from Graph evicts the entry and retries once with a fresh token before mapping to
  `INVALID_CREDENTIALS`.
- The digest is the only form of the secret kept beyond the call; the token itself lives only in the map.

### D7. HTTP wrapper: hosts, timeout, retry, error mapping

- All requests go through one function that accepts only `https://login.microsoftonline.com/...` and
  `https://graph.microsoft.com/v1.0/...` URLs (checked on the parsed `URL`'s `protocol` and `host`); anything
  else is an `UNEXPECTED_RESPONSE` without sending. This also covers a tampered `@odata.nextLink`.
- Each attempt carries `AbortSignal.timeout(30_000)`.
- Retry on 429, 503, 504 and on network/timeout errors: at most 4 attempts in total. Retries are
  method-aware: a GET, or a request the caller declares `idempotent` (the token POST), uses the full policy;
  any other POST (the message move) is retried only on 429, because a request lost to a timeout, 503, 504 or
  network error may have run and its repeat would answer 404. Every response body not handed to the caller is
  cancelled, so its pooled connection is freed. Wait = `Retry-After`
  (delta-seconds or HTTP date) capped at 60 s; without it, 1 s, 2 s, 4 s. After the last attempt →
  `PROVIDER_UNAVAILABLE`. The wait uses `setTimeout`, so tests drive it with `vi.useFakeTimers()`.
- Mapping of final Graph answers: 401 → `INVALID_CREDENTIALS` (after the single refresh in D6); 403 →
  `MAILBOX_UNREACHABLE` (app not granted that mailbox by RBAC for Applications); 404 on `/users/{address}` or on
  folder resolution → `MAILBOX_UNREACHABLE` / `FOLDER_NOT_FOUND` by context; 404 on a message or attachment →
  `MESSAGE_NOT_FOUND`; other 5xx → `PROVIDER_UNAVAILABLE`; any other status or an unparseable body →
  `UNEXPECTED_RESPONSE`.

### D8. Neutral errors (const-map pattern)

```ts
export const MAILBOX_READER_ERROR_CODE = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  MAILBOX_UNREACHABLE: 'MAILBOX_UNREACHABLE',
  FOLDER_NOT_FOUND: 'FOLDER_NOT_FOUND',
  MESSAGE_NOT_FOUND: 'MESSAGE_NOT_FOUND',
  PROVIDER_UNAVAILABLE: 'PROVIDER_UNAVAILABLE',
  UNEXPECTED_RESPONSE: 'UNEXPECTED_RESPONSE',
} as const;
export type MailboxReaderErrorCode = (typeof MAILBOX_READER_ERROR_CODE)[keyof typeof MAILBOX_READER_ERROR_CODE];
export class MailboxReaderError extends Error { constructor(readonly code: MailboxReaderErrorCode, message: string) }
```

One class with a code instead of six subclasses: the consumer switches on `code`, and T-253 maps IMAP failures
onto the same map. T-151 treats `INVALID_CREDENTIALS`, `MAILBOX_UNREACHABLE` and `FOLDER_NOT_FOUND` as
"incomplete configuration" and `PROVIDER_UNAVAILABLE` as transient — that policy is T-151's, not the port's.

Secret hygiene: an error message may name the HTTP status, the provider's error code string, the mailbox
address and the folder path — never the secret, the token, a request header, or a response body. No `cause` is
attached that holds a `Response`, a `Request` or the token-request body. The adapter logs nothing; logging is
the consumer's decision.

### D9. Isolation guard

`mailbox-isolation.spec.ts` asserts, without mocks:

1. The dynamic import of `@aurora/modules/mailbox/index.js` exports exactly `MailboxReaderService`,
   `MailboxReaderError`, `MAILBOX_READER_ERROR_CODE`, `MAILBOX_INBOX_FOLDER` — no `Microsoft365*` symbol.
2. No non-spec source file of the port (the folder minus `microsoft-365/`) imports from `./microsoft-365` or
   mentions `microsoft`, `graph` or `odata` (case-insensitive), read with `node:fs`.
3. The dynamic import of `@aurora/modules/mailbox/microsoft-365/index.js` exports only
   `Microsoft365MailboxReaderService`.

The guard is observed to fail once by temporarily adding `export * from './microsoft-365/index.js'` to the port
barrel. `@config/mailbox` is deliberately excluded: it is the composition seam that names the adapter.

### D10. Composition point

`@config/mailbox/mailbox-reader.module.ts` exports
`mailboxReaderProviderBindings: Provider[] = [{ provide: MailboxReaderService, useClass: Microsoft365MailboxReaderService }]`
and `MailboxReaderModule` (`providers` spread, `exports: [MailboxReaderService]`). Its spec copies
`pdf-renderer.module.spec.ts`: binding by `useClass`, the bound instance is `instanceof MailboxReaderService`,
and the file text contains no `process.env` and no ternary.

### D11. Test strategy and runner

Test-first per file, runner `pnpm --filter aurora-back test src/@aurora/modules/mailbox/` (and
`src/@config/mailbox/` for D10) — never a `--` before the path. `fetch` is replaced with
`vi.stubGlobal('fetch', vi.fn())` answering scripted `Response` objects; `vi.unstubAllGlobals()` after each test.
No real network. Each case must fail if its logic breaks:

- connection: each malformed secret/address rejects with its code and `fetch` was never called.
- token cache: two calls → one token request; a different secret → a second request; expiry minus 60 s →
  refresh (fake timers / `Date.now` advanced); 401 from Graph → one refresh then `INVALID_CREDENTIALS`.
- request wrapper: `Retry-After: 2` waits 2 s (fake timers) then succeeds; four 503s → `PROVIDER_UNAVAILABLE`
  after exactly 4 calls; a non-allowed host is refused without a call; status → code table of D7.
- adapter: paging concatenates two pages in order; file attachments mapped, item/reference skipped; inline flag
  carried; content returns the exact bytes; move posts the resolved folder id; `Inbox/Processed` resolves through
  the well-known inbox; a missing segment → `FOLDER_NOT_FOUND`; a folder name with `'` is escaped in `$filter`.
- secret hygiene: for each failure path, the error's `message` and `JSON.stringify` of its own properties
  contain neither the client secret nor the token.

## Risks / Trade-offs

- [Graph `id` changes on move] → the port documents `messageRef` as folder-scoped and carries
  `internetMessageId` for identity; the consumer never stores `messageRef`.
- [Hand-written HTTP instead of the SDK misses a Graph behaviour] → scope is five endpoints; retry, paging and
  token handling are unit-tested; the SDK alternatives were measured stale or preview-only and heavy (proposal).
- [Per-message attachment listing is N+1] → bounded by the number of pending messages with attachments per run;
  acceptable for invoice mailboxes, and it keeps content out of the listing.
- [Folder resolution by display name is ambiguous if two sibling folders share a name] → Graph forbids sibling
  folders with the same display name, so the first match is the only match.
- [Duplicate processing if the move fails after attachments are saved] → the consumer deduplicates by
  `internetMessageId` / file hash (T-151); the port does not hide the failure.
- [In-memory token cache is per process] → a restart costs one token request per mailbox; no persistence needed.

## Migration Plan

Additive: no consumer, no data, no dependency. Deploy is the normal build. Rollback is reverting the commit.
Operational setup per client (outside the code): Entra app registration with application permission
`Mail.ReadWrite` and admin consent, then an Exchange RBAC for Applications assignment restricting the app to the
invoice mailboxes.
