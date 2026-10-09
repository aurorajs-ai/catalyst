TDD is active for every task that writes hand-written code: write the failing test first, see it fail, then
implement. Runner: `pnpm --filter aurora-back test src/@aurora/modules/mailbox/` and
`pnpm --filter aurora-back test src/@config/mailbox/` — never put `--` before the path. Work in the worktree on branch
`task/T-253`.

## 1. Dependency (D12)

- [x] 1.1 Re-check `npm view imapflow time` and choose the newest 2.x version older than 24 hours (pnpm 12 default `minimumReleaseAge`, non-strict; `pnpm-workspace.yaml` sets only the exclude list). Add `"imapflow": "^<that version>"` to `backend/package.json` `dependencies` and run `pnpm install`. Verify the install exits 0, `pnpm-lock.yaml` resolves `imapflow` to a version that is at least 24 hours old, and the resolved version is recorded in T-253's notes.

## 2. Port surface (D2, D9)

- [x] 2.1 Extend `mailbox-isolation.spec.ts` only where task 2.2 needs it: the barrel exports exactly five symbols, including `MAILBOX_PROVIDER`, and the `microsoft` token is dropped from the provider-name check. Write `mailbox-address.spec.ts` covering `isMailboxAddress`: a single address passes; `o'neill@x.com` and `a&b@x.com` pass; `/ ? # % \`, whitespace, a line break, two `@` or no `@` fail. See both fail.
- [x] 2.2 Add `MAILBOX_PROVIDER` + `MailboxProvider` (const-map pattern) and the required `MailboxConnection.provider` to `mailbox-reader.types.ts`. Create `mailbox-address.ts` (`isMailboxAddress`, not re-exported by `index.ts`). Switch `microsoft-365-connection.ts` to it and remove its private `ADDRESS_PATTERN`. Add `provider: MAILBOX_PROVIDER.MICROSOFT_365` to the Microsoft 365 spec fixtures. Verify 2.1 passes and every existing Microsoft 365 spec stays green, with no assertion changed except the fixtures.

## 3. IMAP adapter: pure helpers (D6, D7, D10, D11)

- [x] 3.1 Write `imap/imap-connection.spec.ts`:
  - non-JSON secret, non-object, and each missing field among `host`, `port`, `secure`, `username` and `password` → `INVALID_CREDENTIALS`;
  - each invalid value (`port: 0`, `port: 70000`, `port: 1.5`, `secure: "yes"`, a host with a space, an empty username or password) → `INVALID_CREDENTIALS`, with a message that names the field and contains neither the bad value nor any other secret value;
  - a malformed address → `MAILBOX_UNREACHABLE`;
  - a valid host name and a valid IP literal are accepted;
  - extra keys are ignored and absent from the result.

  See it fail.
- [x] 3.2 Implement `imap/imap-connection.ts` (`parseImapConnection`); verify 3.1 passes.
- [x] 3.3 Write `imap/imap-message-ref.spec.ts`:
  - encode → decode round trip, including a folder path with `:` and non-ASCII characters and a UIDVALIDITY above 2^53;
  - each of these decodes to `MESSAGE_NOT_FOUND`: a missing `imap1.` prefix, bad base64url, non-JSON, an empty `p`, a non-decimal `v`, a `u` that is zero, negative or fractional;
  - `attachmentRef` validation: `2` and `1.2` accepted; `1.`, `a` and an empty string → `MESSAGE_NOT_FOUND`.

  See it fail.
- [x] 3.4 Implement `imap/imap-message-ref.ts`; verify 3.3 passes.
- [x] 3.5 Write `imap/imap-folder-path.spec.ts` over plain `{ path, delimiter }` lists:
  - `Inbox`, `inbox` and `INBOX` → `INBOX`;
  - `Inbox/Processed` with `.` → `INBOX.Processed`, and with `/` → `INBOX/Processed`;
  - a top-level `Archive` resolves only when it is listed as `Archive` (no namespace prefix is tried);
  - a missing folder → `null`;
  - a segment containing the server delimiter → `null`;
  - a flat namespace (`null` delimiter) resolves only a single segment.

  See it fail.
- [x] 3.6 Implement `imap/imap-folder-path.ts`; verify 3.5 passes.
- [x] 3.7 Write `imap/imap-error.spec.ts` covering every row of the D10 table. Assert:
  - an existing `MailboxReaderError` passes through unchanged;
  - the result has no `cause`;
  - for an input error whose message embeds a username and the server text, the output `message` and `JSON.stringify` of the output contain neither.

  See it fail.
- [x] 3.8 Implement `imap/imap-error.ts` (`toMailboxReaderError(unknown)`, narrowing by type guards, no casts); verify 3.7 passes.

## 4. IMAP adapter: service and sub-barrel (D5, D8)

- [x] 4.1 Write `imap/imap-mailbox-reader.service.spec.ts` with `vi.mock('imapflow', …)`: a fake `ImapFlow` that records its constructor options and scripts `connect`, `list`, `getMailboxLock`, `fetch`, `download`, `messageMove`, `logout` and `close`. Assert:
  - **Constructor options:** `logger: false`, `doSTARTTLS: true` when `secure: false`, `tls.rejectUnauthorized === true`, and `auth.user` equal to `username`, never the address.
  - **`listMessages`:**
    - opens the folder with `{ readOnly: true }`;
    - returns `[]` on an empty folder;
    - maps `envelope.messageId`, `from` and `internalDate`;
    - skips `message/rfc822` parts and marks inline file parts;
    - orders by internal date, then UID;
    - a message without Message-ID → `UNEXPECTED_RESPONSE`.
  - **`getAttachmentContent`:**
    - returns the exact bytes of one part, opened `readOnly`;
    - a UIDVALIDITY mismatch → `MESSAGE_NOT_FOUND`;
    - `DownloadNotFound` → `MESSAGE_NOT_FOUND`;
    - an inline `text/plain` part with a filename documents the current charset conversion.
  - **`moveMessage`:**
    - calls `messageMove(uid, resolvedPath, { uid: true })`;
    - a missing destination → `FOLDER_NOT_FOUND`, and `messageMove` is never called;
    - a `false` result → `UNEXPECTED_RESPONSE`.
  - **`testConnection`:**
    - resolves when every folder is listed;
    - one missing folder → `FOLDER_NOT_FOUND`;
    - never calls `getMailboxLock` or `fetch`.
  - **Connection lifecycle:**
    - `logout` (or `close` when logout throws) is called on success and on every failure path;
    - an `AuthenticationFailure` → `INVALID_CREDENTIALS`;
    - `ECONNREFUSED` → `PROVIDER_UNAVAILABLE`;
    - a certificate error → `MAILBOX_UNREACHABLE`.
  - **Secret hygiene:** on every failure path the error contains neither the password nor the username.

  See it fail.
- [x] 4.2 Implement `imap/imap-mailbox-reader.service.ts` (`ImapMailboxReaderService extends MailboxReaderService`, `@Injectable()`, no constructor arguments) and `imap/index.ts` exporting only the service; verify 4.1 passes.

## 5. Dispatcher and composition point (D3)

- [x] 5.1 Write `backend/src/@config/mailbox/mailbox-reader-dispatcher.service.spec.ts` with two fake adapters extending `MailboxReaderService`. Assert:
  - each of the four methods routes `MICROSOFT_365` and `IMAP` to the matching fake, with the arguments unchanged and the other fake not called;
  - a rejected `MailboxReaderError` reaches the caller as the same instance;
  - a `// @ts-expect-error` on a `Record<MailboxProvider, MailboxReaderService>` literal missing `IMAP` proves the completeness check.

  Update `mailbox-reader.module.spec.ts` to expect `useClass: MailboxReaderDispatcherService`, keep the `instanceof` and "no `process.env`, no ternary" checks, and assert both adapter classes are in the bindings. See both fail.
- [x] 5.2 Implement `@config/mailbox/mailbox-reader-dispatcher.service.ts` and update `mailbox-reader.module.ts` (both adapter classes plus the dispatcher binding; `exports: [MailboxReaderService]` unchanged). Verify:
  - 5.1 passes;
  - `pnpm --filter aurora-back build` exits 0;
  - the `@ts-expect-error` line is not reported as unused by `tsc`.

## 6. Isolation guard (D4)

- [x] 6.1 Rewrite `mailbox-isolation.spec.ts` per D4:
  - five barrel exports;
  - no port source imports `./microsoft-365`, `./imap` or `imapflow`, or mentions `graph` or `odata`;
  - each sub-barrel exports only its adapter;
  - with `vi.mock('imapflow')` throwing, importing the port barrel resolves.

  Verify it passes. Then temporarily add `export * from './imap/index.js'` to the port barrel, observe it fail (record the failing assertions in T-253's notes), and revert.

## 7. Scoped verification

- [x] 7.1 Run `pnpm --filter aurora-back test src/@aurora/modules/mailbox/`, `pnpm --filter aurora-back test src/@config/mailbox/`, `pnpm --filter aurora-back build`, `pnpm back:lint`, Prettier on the changed files and `pnpm hr:lint-barrels`; verify all exit 0.
  Result: scoped tests (383 + 17), build, Prettier and type-aware oxlint on both folders exit 0. The repo-wide `pnpm back:lint` (partner-address `no-unused-vars`) and `pnpm hr:lint-barrels` (HR-BARRELS-004 outside mailbox) fail only on files this change does not touch.

## 8. Skill and registry (D14)

- [x] 8.1 Update `backend/.claude/skills/catalyst-provider-composition/SKILL.md` with the per-mailbox dispatcher case:
  - a dispatcher bound in `@config/<bc>`, keyed by a port-declared const map;
  - a `Record<…>` as the compile-time completeness check;
  - selection by caller-declared data, never by an environment variable;
  - barrel-isolation guidance for a composition point that imports every adapter.

  Verify the skill cites `@config/mailbox` as its example and contradicts nothing else in it.
- [x] 8.2 Regenerate `.claude/skills/REGISTRY.md` with the `catalyst-update-skill-registry` skill; verify the diff only reflects the edited skill.

## 9. CLI scaffold mirror (D14, HR-ARTIFACTS-001)

- [x] 9.1 Regenerate the mirror with `node scripts/packager/publish.mjs`. Verify `git status` under `packages/cli/src/templates/backend/application/` shows only these changes: `src/@aurora/modules/mailbox/**` (the `imap/` folder, `mailbox-address.ts` and the edited port and Microsoft 365 files), `src/@config/mailbox/**`, and the `imapflow` line in `package.json`.
- [x] 9.2 Run `pnpm test:packager` and `pnpm cli:test` (after `pnpm --dir packages/cli install` in the worktree); verify both exit 0.

## 10. Verification gates (fresh context, not the implementer)

- [ ] 10.1 SPEC CONFORMITY: a read-only verifier walks every requirement and scenario of `specs/backend-mailbox-reading/spec.md` (ADDED and REMOVED) and classifies each as implemented, partial or missing. It cites file:line and the covering test; checked boxes here do not count as evidence. Any partial or missing item returns to implementation before 10.2.
- [ ] 10.2 `/security-review` over the diff (T-253 AC #4). Scope:
  - secret parsing and its error messages;
  - TLS options (`doSTARTTLS`, `rejectUnauthorized`, `servername`) and that nothing in the secret can override them;
  - `logger: false`;
  - the error mapping not leaking server text or the username;
  - `messageRef` decoding of untrusted input;
  - the dispatcher's routing.

  Fix every confirmed finding and re-run the scoped tests.
- [ ] 10.3 `judgment-day` with two blind judges, plus `/code-review high`, because the diff touches `packages/` through the regenerated mirror (the same reading T-150 applied). Verify every severe finding against the code, fix it, and run one scoped re-judge.

## 11. Close

- [ ] 11.1 Tick T-253's acceptance criteria with evidence:
  - #1: the four port methods with their spec cases (4.1);
  - #2: credentials only through `MailboxConnection`, and no `@app` import in `imap/` (6.1, `imap-connection.ts`);
  - #3: the isolation guard and its observed failure (6.1);
  - #4: the security review result (10.2).

  Tick the Definition of Done items (scoped tests, Prettier and barrels lint, AC evidence, PR).
- [ ] 11.2 Commit with conventional commits on `task/T-253` and open the PR to `main` with a Spanish title and body. Verify the CLI template drift check and the backend tests are green on the PR.
