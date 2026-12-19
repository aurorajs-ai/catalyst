# Tasks

Backlog task: T-460. Acceptance criteria (AC) of T-460 are cited as `[AC#n]`. Tier Complex.

TDD is active for every hand-written task: write the failing test first, see it fail, then
implement. Files carrying `@aurora-catalyst-generated` are not TDD'd; if their logic belongs to the
generator, test the `.eta` template instead.

Runners:
- `pnpm --filter aurora-back test src/@app/auditing/` (task command);
- `pnpm --filter aurora-back test <folder>` for `src/@bridges/auditing/`, `src/@config/mailbox/`,
  `src/@aurora/modules/mailbox/` and each consumer folder;
- the backend e2e config with `--maxWorkers=4` for `test/acceptance/auditing/`.

## 1. Scaffold contract `AUDITING_HTTP_MONITOR` (design D1, D2)

- [x] 1.1 Write the failing unit test of `assertHttpMonitorDeclaration`. It accepts a kebab-case system of at most 63 characters, level `METADATA`/`PAYLOAD` and optional string `maskedBodyFields`. It rejects an empty or non-kebab system, an unknown level and non-string fields, with a message naming the system. Verify it fails [AC#2]
- [x] 1.2 Create `backend/src/@aurora/modules/http-monitor/`:
  - `http-monitor.port.ts`: `HttpMonitor` with `createHttpService`, `createFetch`, `withBusinessKey`, plus `HttpMonitorDeclaration`;
  - `http-monitor.token.ts`: `AUDITING_HTTP_MONITOR`;
  - the declaration validator;
  - the barrel, exported from `@aurora/modules/index.js`.

  Verify 1.1 passes and `pnpm --filter aurora-back exec tsc --noEmit` is clean (HR-PORTS-001)
- [x] 1.3 Create `backend/src/@bridges/auditing/http-communication/ports/index.ts` and the module barrel, re-exporting the token and types from `@aurora/modules` (the file-storage re-export pattern). Verify the barrel lint passes (HR-BARRELS-002)

## 2. Body and header capture functions (design D5)

- [x] 2.1 Write failing table-driven tests in `@app/auditing/http-communication/shared/functions/`:
  - content-type classification: JSON, `+json`, form, text, xml, event-stream, binary, and an absent type with a JSON body;
  - recursive JSON key masking: nested objects and arrays, exact case-sensitive match;
  - form masking (`[masked]` form-encoded);
  - text and XML stored as received when no declared name appears;
  - unparseable JSON kept as is when no declared name appears;
  - the 8 MiB ceiling: body null, truncated true;
  - truncation to 65,536 bytes on a UTF-8 boundary with multi-byte characters at the cut;
  - size taken before masking;
  - header normalization and the fixed masked list in any case;
  - URL cut to 2046.

  Verify they fail [AC#3]
- [x] 2.2 Implement the functions, and verify 2.1 passes with `pnpm --filter aurora-back test src/@app/auditing/` [AC#3]

## 3. Blueprint and generated module `auditing/http-communication` (design D9, D13)

- [x] 3.1 Rewrite `blueprint/auditing/http-communication.module.yaml` per design D9, following `.claude/skills/catalyst-schema/SKILL.md`:
  - exactly the columns of D9, each with a WHY description;
  - no `updatedAt` or `deletedAt`, explained in the module description;
  - `tenantIds` NOT NULL, default `[]`;
  - `businessKey` index;
  - composite index `(system, startedAt)` through `indexFields` with an explicit `indexName` of at most 63 characters;
  - `startedAt` index and `createdAt` index (the purge);
  - headers and bodies list-hidden;
  - no `readOnly` and no `auditing` block;
  - `hasTenant: false`;
  - every write operation in `excludedOperations` (mirror `data-change.module.yaml`).

  Verify the YAML loads with `catalyst generate` [AC#1, AC#8]
- [x] 3.2 `pnpm cli:build`, then:
  - `catalyst generate back module --name=auditing/http-communication --tests`;
  - reconcile every `.origin` one file at a time per `.claude/skills/catalyst-cli/SKILL.md`;
  - keep in `auditing.seed.ts`, `auditing.navigation.ts` and `auditing-icons.providers.ts` only the entries of this module;
  - run `pnpm db:generate --name add-auditing-http-communication` and check that `migration.sql` holds both indexes.

  Verify `pnpm db:check` passes and `catalyst origin list` is empty [AC#1, AC#4]
- [x] 3.3 Write failing e2e tests under `backend/test/acceptance/auditing/`:
  - no create, insert, update, upsert or delete mutation or REST route exists for http-communication;
  - reads without `auditing.httpCommunication.get` get 403;
  - a reader with the permission sees a system record (no tenant);
  - the table has no `is_reprocessing`, `original_communication_id`, `tags`, `event`, `updated_at` or `deleted_at` column.

  Verify they pass against the generated module [AC#7, AC#8]
- [x] 3.4 Owner decision: add `startedAt` (dateTime, NOT NULL, indexed) as the call start. `createdAt` stays the repository write time and keeps its index for the purge. The composite index is `(system, startedAt)`. Regenerated the module (one `.origin` on `@app/auditing/http-communication/index.ts` rejected: its only hunk dropped the hand-written `#region AI customizations`), and replaced the unpushed migration `20261218084225_add-auditing-http-communication` with `20261218120910_add-auditing-http-communication` (local table and journal row reset first). `pnpm db:check` shows no drift.
- [x] 3.5 Owner decision: re-add `rowId` exactly as `data-change` declares it (bigint, autoincrement, unique index). The front-end framework orders every list by `rowId` desc, and the list of a module without it failed with "unknown column" in the browser. Regenerated the back module (one `.origin` on `@app/auditing/http-communication/index.ts` rejected: its only hunk dropped the hand-written `#region AI customizations`), replaced the unpushed migration with `20261218130545_add-auditing-http-communication` after dropping the local table and its journal row, `pnpm db:check` shows no drift. The generated `project.composition.ts` patch (field-schema entry already served by `aurora-field-schemas.ts`) was reverted as codegen noise.

## 4. Recorder, monitor adapter, business key, switch and binding (design D3, D4, D6, D7, D8, D10)

- [x] 4.1 Write failing unit tests of `AuditingHttpCommunicationRecorder` with a fake repository and fake timers:
  - `record` is synchronous and never throws;
  - flush every 2000 ms, or at 100 records;
  - chunks of 100 rows, one statement each;
  - a single in-flight flush;
  - drop at 5000 records or 32 MiB, with one warn per interval reporting the count;
  - a failed insert is logged and not thrown;
  - `beforeApplicationShutdown` flushes what is pending.

  Verify they fail [AC#5]
- [x] 4.2 Implement the recorder in `@app/auditing/http-communication/shared/services/` with named constants, and verify 4.1 passes [AC#5]
- [x] 4.3 Write failing unit tests of the axios capture, using a real `axios.create()` with a fake `adapter`:
  - the caller receives the same response, or the same `AxiosError`, as without monitoring;
  - the serialized request body and the response are captured per level;
  - `METADATA` stores no headers or bodies;
  - an `auth` credential never appears;
  - a per-request `httpsAgent` is honoured;
  - a status-less failure records status null and the error;
  - identity comes from an open `RequestContext`;
  - with no context the call succeeds, nothing is recorded and one warn names the system;
  - a throw inside capture is logged and never reaches the caller.

  Verify they fail [AC#1, AC#2, AC#3, AC#5]
- [x] 4.4 Write failing unit tests of the fetch capture with a fake `globalThis.fetch`:
  - the original `Response` is returned before the clone is read;
  - a rejection is re-thrown unchanged and recorded with status null;
  - string, `URLSearchParams` and byte request bodies are captured, `FormData` and streams are not;
  - a binary response stores only its size;
  - an event-stream response is captured until it ends, and the duration covers it;
  - at `METADATA` level no clone is made.

  Verify they fail [AC#1, AC#3, AC#5]
- [x] 4.5 Write failing unit tests of `withBusinessKey`:
  - the key reaches every monitored call inside the scope, including through an awaited chain;
  - a nested scope wins;
  - a call outside any scope gets null;
  - an empty key, or one over 255 characters, throws at the call site.

  Verify they fail [AC#4]
- [x] 4.6 Implement `AuditingHttpMonitorAdapter` in `@bridges/auditing/http-communication/adapters/`: interceptors, fetch wrapper, identity snapshot catching only `RequestContextNotOpenError`, `AsyncLocalStorage` business key, records handed to the recorder. Verify 4.3–4.5 pass with `pnpm --filter aurora-back test src/@bridges/auditing/` (HR-BRIDGES-004, HR-ACL-001) [AC#1–#5]
- [x] 4.7 Write failing unit tests:
  - `parseHttpMonitoringEnabled`: absent and `'true'` → enabled, `'false'` → disabled, `'yes'`, `''` and `'TRUE'` throw naming `HTTP_MONITORING_ENABLED` and the value;
  - the provider factory: enabled binds the adapter; disabled binds `AuditingHttpMonitorDisabledAdapter` (plain clients, `withBusinessKey` runs `fn`, declarations still validated, nothing recorded) and logs exactly one warn.

  Verify they fail (design D10)
- [x] 4.8 Implement the parser, the disabled adapter and `@bridges/providers/auditing-http-monitor.bridge.ts` (`provide: AUDITING_HTTP_MONITOR`), and register it in the providers barrel. Add to `blueprint/packages/tools.yaml`:
  - aggregate `auditing/http-communication`;
  - bridges provider `auditing-http-monitor` with token `{ name: AUDITING_HTTP_MONITOR, from: '@aurora/modules/index.js' }`;
  - path `src/@bridges/providers/auditing-http-monitor.bridge.ts`;
  - `env: HTTP_MONITORING_ENABLED: 'true'`.

  Then regenerate the composition files through the packager or render, never by hand. Verify 4.7 passes, `package-manifest-catalog.test.ts` passes, and the app boots with the variable absent, `true` and `false` [AC#5]
- [x] 4.9 Write an e2e test: a monitored `HttpService` and a monitored `fetch`, both of system `fixture`, call a local `node:http` server inside a business-key scope under an authenticated context. After a flush, each call has one record with level, identity, business key, masked `authorization`, masked declared body field, sizes and flags. A second app booted with `HTTP_MONITORING_ENABLED=false` makes the same calls and writes nothing. Verify it passes [AC#1–#5]
- [x] 4.10 Owner decision, fail-closed masking: when `maskedBodyFields` is non-empty and a body cannot be masked by key (text that is not JSON or form, or JSON that does not parse) and names a declared field, store a null body with the original size and the truncated flag true. A leading U+FEFF is stripped before `JSON.parse`; an already-parsed object body is classified as JSON whatever the header. Red then green in `http-communication-body.function.spec.ts` and the axios spec; the specs asserting the raw body is kept now assert it only when no declared name appears.
- [x] 4.11 Owner decision, fetch ceiling: the capture branch of `response.clone()` cancels its reader once it passes 8 MiB and records `Content-Length` when announced, else the bytes read. Tested with a 20 MiB stream the caller reads in full, and with an announced length. The recorder and adapter now pass `startedAt` and no longer pass `createdAt`; an e2e assertion checks `startedAt` is the call start and that order inside one flush is kept.
- [x] 4.12 Security-review fixes. `maskFormBody` returns null for a text that is not a well-formed form (starts with `{`, `[` or `<`) and for a form with an unmasked key or value naming a declared field, so the fail-closed rule applies; tests in the body spec and through axios (JSON and XML strings without Content-Type). The fetch capture no longer awaits `reader.cancel()` (a tee branch only settles when the other branch is also read or cancelled): `void reader.cancel().catch(...)`, tested with a caller that never reads the body. The aggregate count pin in `aurora-field-schemas.spec.ts` is 112.
- [x] 4.13 Security-review fixes, masking rules now frozen. `maskFormBody` returns `masked`, `omit` or `not-form`, and `omit` is final (percent-encoded names such as `access%5Ftoken` are no longer re-checked against the raw text). A JSON or XML head labelled as a form tries the JSON path first. Text that cannot be percent-decoded, and JSON too deeply nested to walk, are omitted. `maskJsonBody` returns `masked`, `omit` or `unparseable`: an unmasked string value naming a declared field omits the body. Red then green in the body spec (new cases failed against the previous implementation) and in the axios spec. The residual risk (obfuscated names, names in other keys or encoded string values) is documented in design D5.
- [x] 4.14 Robustness fixes. Every stored string of a record has U+0000 replaced by U+FFFD at build time (`replaceNul`; Postgres `text` and `jsonb` reject it and one record would fail its 100-row chunk; no row-by-row retry). The recorder logs only the chunk size and the driver's `code`, `constraint`, `column` and `table`, never the Drizzle message that embeds the statement and its parameters. Red then green in the text, axios and recorder specs. Axios itself strips control characters from header values, so the header case is covered by the `normalizeHeaders` unit test.

## 5. Retention (design D11)

- [x] 5.1 Write the failing test that the seeder creates `auditing.httpCommunication.retentionDays` (`NUMBER`, `30`) and that a reboot keeps an operator value. Declare the key with a fixed UUIDv5 in `@app/auditing/auditing.seed.ts` and seed it from `@api/auditing/auditing.seeder.ts` through `TOOLS_KEY_VALUE_SEEDER`, with `conflictUpdateFields` omitting `value`. Verify it passes [AC#6]
- [x] 5.2 Extract the batched purge loop of `auditing-data-change-retention.service.ts` into `@app/auditing/shared/functions/auditing-purge-expired.function.ts` (table and lock id as parameters). Verify the existing data-change retention specs pass unchanged
- [x] 5.3 Write failing unit tests of `auditing-http-communication-retention.service.ts`:
  - a missing, inactive, non-numeric, non-integer or `< 1` value deletes nothing and logs a warning naming the key;
  - if the lock is not acquired, the purge stops;
  - repeated batches run until a batch is short;
  - its own lock id is used, distinct from data-change.

  Verify they fail [AC#6]
- [x] 5.4 Implement the service: `@Cron('30 4 * * *', UTC)`, `@WithSystemContext('auditing.http-communication-retention')`, key read through `TOOLS_KEY_VALUE_CONFIG` before any transaction, the shared loop. Comment that it mirrors `BR-TOOLS-ASSISTANT-CONVERSATION-001` semantics until the new rule is promoted. Verify 5.3 passes [AC#6]
- [x] 5.5 Write an e2e test that seeds records older and newer than the retention, runs the purge (also with `HTTP_MONITORING_ENABLED=false`) and checks that only the old records are gone. Verify it passes [AC#6]

## 6. Consumers: SAP, northwind and AI providers (design D12)

- [x] 6.1 SAP:
  - failing spec per consumer (`SapClient`, `SapPublicCloudAdapter`, `SapEventMeshConsumer`), asserting it creates its client with `{ system: 'sap', level: 'PAYLOAD', maskedBodyFields: ['access_token'] }` through the injected monitor;
  - then replace the injected `HttpService` with `monitor.createHttpService(SAP_HTTP_MONITOR_DECLARATION)`;
  - keep the per-request insecure-TLS `httpsAgent`;
  - drop the `HttpModule` import of `@api/sap-integration/sap-integration.module.ts` if nothing else needs it.

  Verify `pnpm --filter aurora-back test src/@app/sap-integration/` passes, including the existing insecure-TLS spec [AC#1, AC#2]
- [x] 6.2 northwind: the same for `NorthwindPushService`, `NorthwindSapAuthService` and `NorthwindDatasphereService` with `{ system: 'northwind', level: 'PAYLOAD', maskedBodyFields: ['access_token'] }`. Wrap each shipment push in `withBusinessKey(<shipment key>)` so its calls are searchable. Verify `pnpm --filter aurora-back test src/@app/northwind/` passes, with `BR-NORTHWIND-SHIPMENT-003` retry behavior unchanged [AC#1, AC#2, AC#4]
- [x] 6.3 AI:
  - failing spec per service asserting `fetch: monitor.createFetch({ system: 'anthropic' | 'openai-compatible', level: 'METADATA' })` is passed to the SDK constructor;
  - then wire `ToolsAnthropicAssistantModelService`, `ToolsOpenaiCompatibleAssistantModelService` and the two `BusinessPartnerPortalAnthropic*` services. The `BR-BPP-SUPPLIER-DOCUMENT-*` behavior is unchanged.

  Verify `pnpm --filter aurora-back test src/@app/tools/anthropic/ src/@app/tools/openai-compatible/ src/@app/business-partner-portal/anthropic/` passes and `BR-TOOLS-ASSISTANT-USAGE-001` token recording specs stay green [AC#1, AC#2]
- [x] 6.4 Measure that each consumer's call paths run inside a request context. Start the worktree app (`pnpm dev`) and trigger a SAP pull, a northwind sync, a mailbox ingestion and an assistant question. Any `not recorded: no request context open` warning is fixed at its caller (`@WithSystemContext` or `RequestContext.runFromJob`), with a failing test first. Verify no such warning remains and a record exists per system [AC#1]

## 7. Mail consumers in the scaffold (design D2, D12)

  - Evidence (2026-12-18, worktree app with real credentials): records with no `no request context open` warning for sap (16, actor SYSTEM, `authorization` masked, body cut at 64 KiB), northwind (Datasphere token with `access_token` masked, Datasphere GET 200, push POST with `ECONNREFUSED` recorded because `NORTHWIND_API_URL` points to localhost:3001; one business key per attempt), microsoft-graph (token POST + Graph GETs) and anthropic (METADATA, actor ACCOUNT).
- [x] 7.1 Write failing specs:
  - `sendMicrosoftRequest` uses the `fetch` it receives and never the global one;
  - `GoogleTokenCache` and `Microsoft365TokenCache` use the injected `fetch`;
  - `Microsoft365GraphTransport` and `createMicrosoft365OutboundDescriptor(fetch)` use it too, with no module-level cache.

  Verify they fail [AC#1]
- [x] 7.2 Implement in `backend/src/@aurora/modules/mailbox/**`: constructor arguments for the readers and caches, the descriptor factory replacing the singleton, the explicit `fetch` argument. Keep the existing behavior specs green. Add `@rule BR-TOOLS-MAILBOX-001` to the JSDoc of the Microsoft declaration in 7.4. Verify `pnpm --filter aurora-back test src/@aurora/modules/mailbox/` passes
- [x] 7.3 Write failing specs in `@config/mailbox`:
  - the Google and Microsoft reader providers are factories injecting `AUDITING_HTTP_MONITOR`;
  - `MailboxCatalogProvidersService` builds the Microsoft outbound descriptor from the monitor;
  - Google is declared `{ system: 'google', level: 'METADATA' }` and Microsoft `{ system: 'microsoft-graph', level: 'PAYLOAD', maskedBodyFields: ['client_secret', 'access_token', 'refresh_token'] }`.

  Update the existing descriptor-identity specs. Verify they fail [AC#1, AC#2, AC#3]
- [x] 7.4 Implement the `@config/mailbox` wiring (declarations live there). Verify:
  - `pnpm --filter aurora-back test src/@config/mailbox/` passes;
  - the tools mailbox `test-unsaved-*` specs still pass (`BR-TOOLS-MAILBOX-006`);
  - a Microsoft token request recorded in the worktree app shows `client_secret` and `access_token` as `[masked]` [AC#3]

## 8. Frontend read-only screens (design D13)

  - Evidence (2026-12-18): a Microsoft 365 mailbox created in the worktree app; the token POST stores `client_secret` and `access_token` as `[masked]`, the Graph GETs store `authorization` as `[masked]`; a scan of every microsoft-graph row finds 0 unmasked secrets.
- [x] 8.1 Run `catalyst generate front module --name=auditing/http-communication` and reconcile `.origin` one file at a time. Verify:
  - the list and detail render with no new, edit or delete action;
  - `blueprint/auditing/actions.yaml` gained only open actions;
  - the business-key search and the system filter work [AC#7]
- [x] 8.2 Add the i18n keys (es, en), the navigation entry and the icon. In the worktree app (`pnpm dev`), open a `PAYLOAD` SAP record and a `METADATA` Google record. Verify that headers, masked values, bodies, sizes and flags are readable in the generated detail. If they are not, record the measured gap in T-460 before building any component [AC#7]

  Measured (Chrome, worktree app, temporary fixtures removed afterwards): the list loads ordered by `rowId` desc; searching `2026/000123` lists one record; the system filter was checked through the same `where` the screen builds, not through the filter drawer. The generated detail showed headers and masked values readably, but an omitted body rendered empty like a METADATA record. Gap closed with the `http-communication-body` component (spec first) and `widget.isDetailHidden` on both bodies. `blueprint/auditing/actions.yaml` does not exist, so the generator added no action entry.

## 9. Packaging and scaffold mirror (design D2, D9)

- [x] 9.1 Regenerate the packager mirror (`node scripts/packager/publish.mjs`):
  - the scaffold copy of `@aurora/modules/http-monitor/`, `@aurora/modules/mailbox/**` and `@config/mailbox/**` under `packages/cli/src/templates/backend/application/src/`;
  - the `module-definitions/auditing/http-communication.module.yaml` sidecar.

  Verify `pnpm test:packager` passes and the template drift check is clean (HR-ARTIFACTS-001)
- [x] 9.2 Run the scaffold build check locally per `.github/workflows/scaffold-build-check.yml`. Verify:
  - the `catalyst new` backend (no package) builds and loads its module graph with the scaffold contract and mail code;
  - after the step that installs `tools` (`catalyst add identity` requires it) the backend builds, loads the module graph with `AUDITING_HTTP_MONITOR` bound, and `HTTP_MONITORING_ENABLED` is written to `backend/.env`.

  Done: `node scripts/packager/publish.mjs` and `pnpm test:packager` (615 tests pass); a second `publish.mjs` run after the commit leaves `git status --porcelain -- packages/cli/src/templates/{backend,frontend,mobile,monorepo}` empty. Scaffold check run locally with the CLI packed by `npm pack` and installed like the workflow does: `catalyst new` builds (`pnpm --filter aurora-back build`) and loads `dist/src/app.module.js`; after `catalyst add identity` (which installs `tools`) the backend builds, the module graph loads, `AUDITING_HTTP_MONITOR` is exported and `backend/.env` holds `HTTP_MONITORING_ENABLED=true`.

## 10. Documentation for future AI executions (design D14)

- [x] 10.1 Rewrite `blueprint/auditing/CONTEXT.md` to the present state:
  - immutability through `excludedOperations`, correcting the "read-only properties" sentence;
  - the http-communication module and how to monitor a new integration;
  - levels, masking limits, the 8 MiB and binary rules;
  - the business-key scope and its implicit-context cost;
  - the no-context warning, the buffer and its loss on SIGTERM;
  - `HTTP_MONITORING_ENABLED` and the retention key.

  Verify it names no reprocessing or retry behavior
- [x] 10.2 Add the "http-monitor" section to `backend/.claude/skills/catalyst-tools/SKILL.md`:
  - when to use it, and what does not belong;
  - contract in the scaffold, implementation in auditing / `tools`;
  - declarations, levels, masking, business key, switch and gotchas;
  - trigger tokens in the description.

  Add the one-line scaffold-token pattern to `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`. Regenerate their packager mirrors and invoke `.claude/skills/catalyst-update-skill-registry/SKILL.md`. Verify `.claude/skills/REGISTRY.md` reflects both skills
- [x] 10.3 Write the `http-communication` chapter of the `auditing` manual (es, en) with `.claude/skills/catalyst-user-manual/SKILL.md` and its guided-tour file if the chapter template requires one. Verify `pnpm manual:compile` passes [AC#11]

## 11. Closing reviews

- [x] 11.1 SPEC CONFORMITY. In FRESH context, a read-only verifier (not the implementer) walks every requirement and scenario of `specs/auditing-http-communication/spec.md` and classifies each one as implemented, partial or missing, with evidence (file:line and the covering test). Checked boxes are not evidence. Any partial or missing item returns to implementation before 11.2
  - Evidence: spec conformity verified in fresh context; findings fixed: xml classification (anchored to `application/xml`, `text/xml`, `+xml`), duration and shutdown spec wording, data-change independence test; screens verified manually in Chrome per 8.2.
- [x] 11.2 SECURITY REVIEW. Run `/security-review` over the change's diff in FRESH context (not the implementer). It covers:
  - Evidence: /security-review in fresh context: no confirmed findings.
  - secrets at rest: header masking, body masking before truncation, the 8 MiB rule, URL query strings;
  - the new read endpoint and its permission;
  - the server-only switch;
  - the raw batched `DELETE`.

  Fix confirmed findings before 11.3
- [x] 11.3 FINAL VERIFICATION. Run `judgment-day` with two blind judges in FRESH context. The orchestrator verifies every severe finding, the findings are fixed, then one scoped re-judge runs. Add `/code-review high`, because the diff touches `packages/`. Run the full backend unit suite and the e2e config (`--maxWorkers=4`), comparing failures against `origin/main`. Verify there is no open severe finding [AC#1–#8]
  - Evidence: judgment-day APPROVED (round 1 fixes re-judged, all 4 ledger items resolved); `/code-review high`: one finding (axios capture reads `response.data` after the caller), measured no declared consumer mutates it, documented in D3 and `catalyst-tools`. Full backend unit suite 729 files / 9419 tests pass; full e2e: the 14 failures in 4 files fail identically on `origin/main`.
- [x] 11.3.1 Judgment-day round-1 fixes: the axios capture runs in `setImmediate` with the end time taken synchronously, an already-parsed body announced above the ceiling is not serialized, `processBody` shares one `maskByKind`, and the list search covers only the business key
- [x] 11.4 Run `/processes:check` and `/business-rules:check` on the branch to review the processes and business rules of `auditing`. Record `sin cambios | actualizados <ids>` in T-460 [AC#9]
- [x] 11.5 Review the technical documentation with `catalyst-docs-from-spec` (task and diff). List the stale docs pages (scaffold modules, auditing BC, package manifest env). Record `pendiente tras archivo` with that list in T-460 [AC#10]
- [x] 11.6 Record the manual outcome of 10.3 in T-460 (`actualizado <capítulos>`) [AC#11]. Tick every acceptance criterion of T-460 with its evidence, then open the pull request to `main`

## Workflow follow-up

- After `/openspec-archive-change`, run `/business-rules:promote` for the rules declared under `Nuevas` in the proposal. Record the promoted ids (or `sin cambios`) in T-460, and then replace the temporary `BR-TOOLS-ASSISTANT-CONVERSATION-001` comment of 5.4 with the promoted `@rule` citation.
- After archive, document the change with the `catalyst-docs-from-spec` skill of the docs project, and record the docs PR number (or `sin cambios`) in T-460 [AC#10].
