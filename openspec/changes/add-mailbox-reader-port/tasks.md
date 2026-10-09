TDD is active for every task that writes hand-written code: write the failing test, see it fail, then implement.
Runner: `pnpm --filter aurora-back test src/@aurora/modules/mailbox/` (or `src/@config/mailbox/`) — never put
`--` before the path. Work in the worktree on branch `task/T-150`.

## 1. Port surface (D1, D2, D8)

- [x] 1.1 Write `mailbox-reader.error.spec.ts` asserting `MailboxReaderError` is an `Error`, carries the given `code` from `MAILBOX_READER_ERROR_CODE` and the given message; see it fail.
- [x] 1.2 Create `mailbox-reader.types.ts` (`MailboxConnection`, `MailboxMessage`, `MailboxAttachment`, `MAILBOX_INBOX_FOLDER`), `mailbox-reader.error.ts`, `mailbox-reader.service.ts` (abstract `MailboxReaderService` with `listMessages`, `getAttachmentContent`, `moveMessage`, `testConnection`) and `index.ts`; verify 1.1 passes.

## 2. Microsoft 365 connection validation (D6)

- [x] 2.1 Write `microsoft-365/microsoft-365-connection.spec.ts`: non-JSON secret, missing field, tenant neither GUID nor domain, non-GUID client id → `INVALID_CREDENTIALS`; address with `/ ? # % \`, whitespace or not a single e-mail → `MAILBOX_UNREACHABLE`; valid GUID and domain tenants accepted; see it fail.
- [x] 2.2 Implement `microsoft-365-connection.ts`; verify 2.1 passes.

## 3. HTTP wrapper: hosts, timeout, retry, error mapping (D7)

- [x] 3.1 Write `microsoft-365/microsoft-graph-request.spec.ts` with `vi.stubGlobal('fetch', …)` and fake timers: `Retry-After: 2` waits 2 s then succeeds; HTTP-date `Retry-After` honoured and capped at 60 s; backoff without header; four 503s → `PROVIDER_UNAVAILABLE` after exactly 4 calls; a network error is retried; a non-allowed host or non-HTTPS URL is refused with zero `fetch` calls; final status → code table of D7; each attempt carries an abort signal; see it fail.
- [x] 3.2 Implement `microsoft-graph-request.ts` and the internal `microsoft-graph.types.ts`; verify 3.1 passes.

## 4. Token acquisition and cache (D6)

- [x] 4.1 Write `microsoft-365/microsoft-365-token-cache.spec.ts`: token request goes to `https://login.microsoftonline.com/{tenantId}/oauth2/v2.0/token` with the client-credentials form body and `.default` scope; two calls → one request; same tenant+client with a different secret → a second request; entry refreshed 60 s before `expires_in`; a rejected client → `INVALID_CREDENTIALS` and nothing cached; eviction on demand; see it fail.
- [x] 4.2 Implement `microsoft-365-token-cache.ts` (key = tenant, client, SHA-256 of the secret); verify 4.1 passes.

## 5. Microsoft 365 adapter (D3, D4, D5, D8)

- [x] 5.1 Write `microsoft-365/microsoft-365-mailbox-reader.service.spec.ts` (stubbed `fetch`): listing follows `@odata.nextLink` across two pages oldest first, maps `internetMessageId`, subject, sender, received instant; attachments listed for every message (inline ones included) with `$select` and no `contentBytes`; `fileAttachment` mapped with `isInline`, `itemAttachment`/`referenceAttachment` skipped while the message is kept; the read flag is never selected or patched; `getAttachmentContent` hits `/$value` and returns the exact bytes; `moveMessage` posts the resolved `destinationId`; `Inbox/Processed` resolves via well-known `inbox`; a missing segment → `FOLDER_NOT_FOUND`; a name with `'` is doubled and URL-encoded in `$filter`; 404 on message → `MESSAGE_NOT_FOUND`; 403 → `MAILBOX_UNREACHABLE`; a 401 triggers one token refresh before `INVALID_CREDENTIALS`; `testConnection` resolves every named folder and lists no message; the service is `instanceof MailboxReaderService`; see it fail.
- [x] 5.2 Write the secret-hygiene cases in the same spec: for every failure path, the error `message` and `JSON.stringify` of its own properties contain neither the client secret nor the token, and no `cause` holds a `Response`; see them fail where applicable.
- [x] 5.3 Implement `microsoft-365-mailbox-reader.service.ts` and `microsoft-365/index.ts` (exports the service only); verify 5.1 and 5.2 pass.

## 6. Isolation guard (D9)

- [x] 6.1 Write `mailbox-isolation.spec.ts`: the port barrel exports exactly the four public symbols; no non-spec port file outside `microsoft-365/` imports `./microsoft-365` or mentions `microsoft`, `graph` or `odata`; the adapter sub-barrel exports only `Microsoft365MailboxReaderService`. Verify it passes, then temporarily add `export * from './microsoft-365/index.js'` to the port barrel, observe it fail, and revert.

## 7. Composition point and barrels (D10)

- [x] 7.1 Write `backend/src/@config/mailbox/mailbox-reader.module.spec.ts` (copy of the pdf spec shape): binding by `useClass` to `Microsoft365MailboxReaderService`, bound instance `instanceof MailboxReaderService`, no `process.env` and no ternary in the file; see it fail with `pnpm --filter aurora-back test src/@config/mailbox/`.
- [x] 7.2 Implement `@config/mailbox/mailbox-reader.module.ts` and `index.ts`; add `export * from './mailbox/index.js';` to `backend/src/@aurora/modules/index.ts` and `backend/src/@config/index.ts`; verify 7.1 passes and `pnpm --filter aurora-back build` exits 0.
- [x] 7.3 Run the full mailbox scope plus Prettier and the barrels lint on the diff; verify `pnpm --filter aurora-back test src/@aurora/modules/mailbox/`, `pnpm --filter aurora-back test src/@config/mailbox/` and `pnpm back:lint` exit 0 and `git diff --stat` shows no change under `backend/package.json` or `pnpm-lock.yaml`.

## 8. CLI scaffold mirror

- [x] 8.1 Regenerate the mirror with `node scripts/packager/publish.mjs`; verify `git status` shows only the new `mailbox` folders under `packages/cli/src/templates/backend/application/src/@aurora/modules/` and `.../src/@config/` plus the two barrel lines, and no `package.json` change.
- [x] 8.2 Run `pnpm test:packager` and `pnpm cli:test` (after `pnpm --dir packages/cli install` in the worktree); verify both exit 0.

## 9. Backlog housekeeping

- [x] 9.1 Edit T-150's description to drop "añade una dependencia a backend/package.json" (no dependency is added: plain `fetch`, design D7) and state the decided location `@aurora/modules/mailbox`; verify with `backlog task view T-150`.

## 10. Verification gates (fresh context, not the implementer)

- [x] 10.1 SPEC CONFORMITY: a read-only verifier walks every requirement and scenario of `specs/backend-mailbox-reading/spec.md` and classifies each as implemented, partial or missing, citing file:line and the covering test; checked boxes here do not count as evidence. Any partial or missing item returns to implementation before 10.2.
- [x] 10.2 `/security-review` over the diff (secret parsing, token handling and cache, URL building from address/tenant/folder, host allow-list, error messages) — T-150 AC #4; fix every confirmed finding and re-run the scoped tests.
- [x] 10.3 `judgment-day` with two blind judges plus `/code-review high` (the diff touches `packages/` through the regenerated mirror, which the project rule covers literally even though it is a byte copy of the reviewed `backend/` sources); verify every severe finding against the code, fix, run one scoped re-judge.

## 11. Close

- [x] 11.1 Tick T-150's acceptance criteria with evidence: #1 port methods + adapter spec cases (5.1), #2 `MailboxConnection` per call and no `@app` import (`mailbox-reader.service.ts`, 6.1), #3 isolation guard (6.1) and its observed failure, #4 security review result (10.2); tick the Definition of Done items (scoped tests, Prettier and barrels lint, AC evidence, PR).
- [x] 11.2 Commit with conventional commits on `task/T-150` and open the PR to `main` (Spanish title and body, per project convention); verify the CLI template drift check and backend tests are green on the PR.
