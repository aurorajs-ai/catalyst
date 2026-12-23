# Tools

## Purpose

Cross-cutting platform capabilities offered to every other bounded context: database migrations, stored procedures, webhooks, application-wide key-value configuration, runtime-defined custom fields, a catalog of mailboxes the platform reads and sends from, a catalog of file storages the platform writes files to, server-side saved views of a list, and the manager of the AI agents that bounded contexts run. Central hub for cross-cutting technical concerns.

## Modules

| Module | Responsibility |
|--------|----------------|
| migration | Database schema migration management. Tracks migration scripts (up/down), versioning, execution status, and provides APIs for running migrations programmatically. |
| procedure | Database stored procedure, function, and trigger management. Tracks versioning, execution, and hash-based change detection for procedural database objects. |
| webhook | Outbound webhook configuration. Defines endpoints, events to trigger, HMAC secrets for signature verification, and service-specific metadata. |
| webhook-log | Append-only audit log for incoming webhook requests. Records URL, headers, and body of each webhook invocation for debugging and compliance. |
| key-value | Application-wide configuration store. Supports multiple data types (string, number, boolean, date, object, array, secret) with caching and activation control. |
| mailbox | Catalog of e-mail addresses the platform logs into: one row per address, usable by any bounded context by id. Each direction (inbound = read, outbound = send) has its own provider (inbound `GOOGLE`/`IMAP`/`MICROSOFT_365`, outbound `GOOGLE`/`MICROSOFT_365`/`SMTP`), JSON secret (BR-TOOLS-MAILBOX-001) and status (`CONFIGURED`/`VERIFIED`/`CONNECTION_ERROR`, BR-TOOLS-MAILBOX-002). Not the supplier-portal PRD's "Buzones/Códigos" (destination addresses). |
| file-storage | Catalog of external storages the platform writes files to (write-only), usable by any bounded context by id. One row per storage with a provider (`SFTP`), an encrypted JSON secret validated on save by the provider's own parser, and a server-maintained status (`CONFIGURED`/`VERIFIED`/`CONNECTION_ERROR`). Consumers write through the port `TOOLS_FILE_STORAGE_WRITER` (`write`, `testConnection`) and reference the row by a real foreign key; the secret never leaves `tools`. Reading or serving files is `storage-account`, not this module. |
| table-view | Saved views of a list, identified by its `tableId` (`<bc>.<module>.<variant>[.<dataKey>]`). A view stores a name, an owner, `isShared`, a `tenantId`, `isDefault` and a `state` holding only filter, sort and column layout. Written only through five owner operations (`get-visible`, `create-own`, `update-own`, `delete-own`, `set-active`); views have no administration screen and no generic read API, and the only permission of the module is `tools.tableView.share`. Migration `0006_delete_tools_table_view_crud_permissions` deletes the old `tools.tableView.access`, `get`, `create`, `update`, `upsert` and `delete` rows from existing databases. |
| custom-field-group | Visual section rendered on a consuming entity's form and reuse unit for its definitions. Associates to N entities via its own `entityTypes` array of aggregateName strings (BR-TOOLS-CUSTOM-FIELD-004). `sort` orders it among sibling groups (BR-TOOLS-CUSTOM-FIELD-009). `isTab` renders it as its own runtime tab (BR-TOOLS-CUSTOM-FIELD-010). `icon` is an image URL (not a Lucide name) rendered as an `<img>` beside the label/tab trigger. `headerClasses` merges Tailwind utility classes over the default section-header style. |
| custom-field-definition | Typed field definition (TEXT/NUMBER/DATE/BOOLEAN/SELECT/MULTISELECT/ENCRYPTED), belonging to one group (BR-TOOLS-CUSTOM-FIELD-001). Carries `required`, `searchable` and, for NUMBER, `scale`. `type` is `createOnly` (BR-TOOLS-CUSTOM-FIELD-008). An ENCRYPTED value lives in `value_encrypted` (BR-TOOLS-CUSTOM-FIELD-007). `sort` orders it among sibling definitions within its group (BR-TOOLS-CUSTOM-FIELD-009). `classes` merges Tailwind utility classes over the field's per-type default width. Consuming aggregates resolve it through `IToolsCustomFieldDefinitionReader`. |
| custom-field-option | Option catalog backing SELECT/MULTISELECT definitions. Each option belongs to exactly one definition and carries a machine `code` (BR-TOOLS-CUSTOM-FIELD-005) plus a translatable label. |
| custom-field-entity | Registry of aggregates enabled for custom-field association, self-registered at boot by each consuming BC through `IToolsCustomFieldEntityRegistrar`. Populates the `custom-field-group` form's `entityTypes` selector. |
| agent | One row per AI agent (`boundedContext` + `code`), with the two settings a person changes: the regression `threshold` and the `monthlyTokenLimit` (null = no limit). Only those two are writable through the API. |
| agent-major | One input and output shape of an agent: input definition, output JSON Schema (stored as text to keep key order), comparators, fields not stored and shape hash, plus the state (`READY`/`ERROR`) of its active version. |
| agent-version | The content that runs (provider, model, effort, maximum tokens, system prompt, message template, output descriptions) with its lifecycle `DRAFT`/`ACTIVE`/`RETIRED`. A partial unique index allows one `ACTIVE` version per major version. |
| agent-activation | Append-only record of each activation and rollback: version, previous version, account, battery and reason. |
| agent-run | One row per execution asked by a consumer: version, input, output, final values, tokens, duration and error. Holds customer data. |
| agent-correction | Differences between the answer of a run and the values a person accepted, waiting to be classified. Holds customer data. |
| agent-case | Test cases of a major version: fixed input or starting data, and expected values. Holds customer data. |
| agent-battery-run | One comparison of a candidate version with the active one over the test cases: repetitions, threshold, status and verdict. |
| agent-battery-result | Answer, hits and tokens of each version, case and repetition of a battery. Holds customer data. |

## Agent manager

To declare, connect or test an agent, read `.claude/skills/catalyst-agent/SKILL.md`.

- **Model.** An agent has major versions (one shape each) and minor versions (the content). Runs, the
  activation record, corrections, cases and batteries hang from a version, a major version or a run.
- **Writes.** No generic write operation is exposed, except `updateById` of `agent` and `deleteById`
  of `agent-case`. Every other change is an operation of its own.
- **Operations.** Version: `create-draft`, `update-draft`, `activate`, `delete-draft`, `export`,
  `import`. Also `check-state` (agent-major), `get-usage` (agent), `start` (agent-battery-run),
  `review` (agent-correction), `load` (agent-case) and `get-comparison` (agent-battery-result).
- **Declaration and boot.** A bounded context declares an agent through `TOOLS_AGENT_REGISTRAR` in
  `onModuleInit`, optionally with `prepareInput` and `readDocument` for its test cases and `removeSecrets`, which
  returns an answer without the values that no record, result, difference or case may hold. At boot
  the loader writes a new major version with its active version `.0`, refreshes comparators and
  not-stored marks of a registered one, and fails on a changed shape. It never changes content.
- **Versions.** Every write of the versions of a major version locks its row first. Activation asks
  the provider adapter for a check before the transaction, retires the previous version and records
  the account. It demands a reason unless the last completed battery against the active version,
  started after the last change of the version, compared at least one case, had no error and no field lost more cases than its threshold.
- **Providers.** Adapters implement `ToolsAgentProvider` and are listed in `@config/tools-agent/`:
  `anthropic` (documents, streaming, deferred through batches, the effort levels of its SDK;
  `ANTHROPIC_API_KEY`) and `openai-compatible` (text and streaming, effort `none`;
  `TOOLS_ASSISTANT_LOCAL_MODEL_URL`). Each variable is read on each call, never at boot.
- **Check.** It asks the provider for the model (Anthropic) or the model list (OpenAI-compatible),
  so it spends no tokens; it waits 10 seconds, never retries and never throws. Anthropic compares the
  maximum tokens, the effort and structured outputs when the API reports them, and takes the
  retirement date and the deprecation from it. An agent whose input has a
  document field is refused on a model that reports no PDF support, and by the OpenAI-compatible
  adapter, which reads no documents. Deferred support is not compared: a definition does not say
  whether its consumer defers.
- **State.** `state`, `stateMessage`, `checkedAt`, `modelRetiresAt` and `modelWarning` of a major
  version describe its active version, for people: no run reads them to decide anything. They are
  written after the boot (not awaited), after an activation, by `check-state`, and by a run of the
  active version: ready when it ends well, in error when the provider rejects the credential, the
  account or the model, or a variable is missing. A run writes only when the state changes. A pinned
  run, a refused one, a network failure and an invalid answer leave it. A result of a version that is
  no longer active is dropped. Outside `check-state`, a state that cannot be written is logged and
  changes nothing else.
- **Use figures.** `get-usage` returns figures only, never content: per version, the runs created from
  `from` up to `to` (failures, median and 95th percentile of the duration, tokens), and the tokens of
  the current month with the limit. A pending or erased run counts; a deferred run has no duration;
  batteries are not runs.
- **Monthly limit.** `monthlyTokenLimit` of the agent is read against the input and output tokens of
  all its runs created in the current calendar month (UTC), whatever the version. Once reached,
  `run`, `stream` and `submit` fail with `MONTHLY_LIMIT_REACHED` before the provider, without a run;
  `collect` is never refused. No value means no limit and `0` refuses everything. Calls that run at
  once can end above it. A deferred run counts in the month it was submitted.
- **Running.** A bounded context runs an agent through `TOOLS_AGENT_RUNNER` (`run`, `stream`,
  `submit`, `collect`, `eraseRuns`). The active version is read on each call; a pinned one may be
  active or retired. Input, capabilities and version are checked before the call, and a refusal there
  records nothing. Every call that reaches the provider leaves one run, without the fields not stored
  and with documents as their reference, written outside any transaction of the consumer. A good
  answer whose run cannot be written fails with `RECORD_FAILED`, because an unrecorded run would
  escape the usage figures and the erasure. Every failure is a `ToolsAgentRunError` with a code, a
  retryable mark and the usage when the provider reported it. A stream the consumer stops is a
  `FAILED` run with the tokens reported until then. `eraseRuns` takes the reference of a document and
  runs inside the transaction of the consumer: every run that read it, failed ones included, loses
  its content, corrections and cases; the figures stay. A loaded case that takes the document goes
  too, with its battery results.
- **Final values and corrections.** `recordFinal` takes the values a person accepted, partial or
  whole: a field not sent is not checked. Each difference with the answer, by the comparators of the
  major version, becomes a `PENDING` correction; a second call replaces them while none is
  classified, and is refused afterwards. A call for an erased run does nothing. `review` marks one
  `AGENT_ERROR` or `DISCARDED`. The review that leaves none pending creates one test case when some
  is an agent error, without the discarded fields, and the run accepts no further change. A run of
  an agent with an input field not stored, or a document without a reference, makes no case.
- **Test cases.** `createCase` of the runner and `load` check the same things: a stored input (with
  documents as references) or starting data, and expected values against the output shape. `load`
  reads a file with `code`, `boundedContext`, `major` and `cases` (`name`, `input` or
  `startingData`, `expectedValues`), at most 64 KiB, all or nothing. Loading it twice creates the
  cases twice.
- **Battery.** `start` takes a version that is not the active one and 1, 3 or 5 repetitions, and
  keeps the active version and the threshold of that moment. It answers at once and runs inside the
  backend process, so `tools` needs no Redis: one battery at a time per process, the others
  `PENDING`. At boot every `PENDING` or `RUNNING` battery becomes `FAILED` and nothing resumes; a
  person starts it again. With several instances on one database, a booting one can fail a battery
  alive in another, which still completes it. Each case is prepared once, without account or tenant
  (`prepareInput` and `readDocument`), and sent to both versions, four calls at a time, retrying a
  provider that does not answer. It leaves no run and touches neither the monthly limit nor the
  state. A failed execution is kept as the error of its case; a battery with an error does not
  pass. Without an active version there is no verdict.
- **Battery figures.** A field is hit by the majority of its repetitions and is unstable when they
  differ. `get-comparison` returns field names, case ids, hits and tokens, never a value.
- **Export and import.** A `.agent` file without the shape: `code`, `boundedContext`, `version`
  (quoted), `shapeHash` and `content`, at most 64 KiB, without aliases or tags. An import always
  creates a draft.
- **Permissions.** One per operation, seeded with `roleIds: []` and assigned by hand. `editDraft`
  covers `create-draft` and `update-draft`; `delete-draft` needs `tools.agentVersion.delete`;
  `get-usage` needs `tools.agent.get`; `get-comparison` needs `tools.agentBatteryResult.get`; the
  threshold and the limit need `tools.agent.update`.
- **Customer data.** `agent-run`, `agent-correction`, `agent-case` and `agent-battery-result` have
  their own read permissions and no data auditing, which would copy the data. No relation of `agent`,
  `agent-major`, `agent-version`, `agent-activation` or `agent-battery-run` reaches them. Among these
  four, a relation does cross permissions: reading corrections or cases reaches their run, and reading
  battery results reaches their case and its run.
  A battery reads the document that a case names without the permission of its consumer: loading cases,
  starting batteries and reading their results amounts to reading every supplier document, and with
  `editDraft`, to reading any value printed in one, those of ENCRYPTED custom fields included. Give
  these permissions to administrators only.
- **Deletes.** A version with a run or an activation record cannot be deleted. Deleting a draft
  deletes its batteries and their results. Deleting a run deletes its corrections and cases.

## Custom fields capability

`hasCustomFields: true` on a consuming module's YAML (outside `tools`) opts that aggregate into
value capture. The generator then emits, per module: a satellite table
`<bc>_<module>_custom_field_value` (typed columns), a value repository and value service, a
`customFieldValues` GraphQL relation and input, and a boot registration provider — no hand-written
seeder.

- **Write path.** The generated `create` and `updateById` take `customFieldValues:
  [{ definitionId, value }]` in the same payload as the parent entity, and persist the parent plus
  every value in ONE database transaction. Inside it, after the parent row, the values go through
  `tools`' value store (`IToolsCustomFieldValueStore`), whose single validator
  (`ToolsCustomFieldValueValidatorService`) checks every value against its definition, ENCRYPTED
  included (BR-TOOLS-CUSTOM-FIELD-007). Any rejection rolls the parent back.
- **Programmatic writes and reads.** Another bounded context (e.g. a handler filling invoice
  fields after OCR) writes and reads an item's values through the same port, token
  `TOOLS_CUSTOM_FIELD_VALUE_STORE`, identifying each field by its immutable definition `key`:
  `saveByKey` (update semantics, same validation as the form, unknown key = 404) and `readByKey`
  (key → typed value). Both accept the caller's transaction in `RepositoryOptions`; without one the
  store opens its own.
- **Required semantics.** BR-TOOLS-CUSTOM-FIELD-006.
- **Bulk operations.** The generated `createBatch` and `upsert` write no custom-field values; the
  programmatic bulk write path is a separate, not-yet-built capability.
- **Read and filtering.** `customFieldValues` is read like any other eager-loaded relation (via
  the query's `relations` block), and filtered the same way: a predicate nested under the
  `customFieldValues` relation key in `where` compiles to an EXISTS, including the paginated
  `count`. No custom-field-specific backend filter code exists.
- **Registration.** Each opted-in module's boot provider registers its `aggregateName` in
  `custom-field-entity` through `IToolsCustomFieldEntityRegistrar`, so it appears in the group
  form's `entityTypes` selector with no manual seeding, and hands `tools` its generated value
  repository — the only way the value store reaches that entity's satellite table.
- **Frontend.** The generated form, its form-embed variant (a child edited inside its parent's
  grid) and the generated list reach the catalog through the abstract `CustomFieldCatalogService`
  port (`@aurora/components/custom-field-capture-form/`), never by importing the `tools` domain.
  The concrete adapter lives in the `tools` domain and is bound in `app/aurora.provider.ts`; an
  application that installs `tools` must add that binding, because the packager strips it from the
  scaffold.
- **Live example.** `blueprint/fixture/` (`custom-field-parent`, `i18nStrategy: table`;
  `custom-field-child`, no i18n) exercises the whole capability end to end, covered by
  `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts`.
- **Layout (add-custom-field-layout).** Order and tab placement: BR-TOOLS-CUSTOM-FIELD-009,
  BR-TOOLS-CUSTOM-FIELD-010. Admin
  `classes`/`headerClasses` merge over the type/section defaults with `hlm()`. Because these classes
  arrive from the database, `frontend/src/styles.css` carries a Tailwind `@source inline(...)`
  safelist forcing the grid-span and spacing utilities into every build — see
  `backend/.claude/skills/catalyst-tools/SKILL.md` § Layout for the full contract.
- **Required role permissions.** Any role that uses an entity with `hasCustomFields: true` must
  also be granted `tools.customFieldGroup.get`, `tools.customFieldDefinition.get` and
  `tools.customFieldOption.get` — the generated list/form calls the catalog adapter, which reads
  through these three. Permission-to-role assignment is manual (seeds ship `roleIds: []`); a role
  missing them breaks the list/form for that entity with no generator-side guard against it.

## Mailbox capability

- **A catalog row is an address the platform authenticates against.** A consumer stores only the
  `mailboxId` (a real foreign key, `ON DELETE RESTRICT`) and never a connection of its own.
- **Secrets.** One JSON per direction (BR-TOOLS-MAILBOX-001). The form offers a per-provider
  template (`toolsGetSecretTemplateMailbox`) with a "reload template" action.
- **Statuses.** BR-TOOLS-MAILBOX-002. Connection tests: `toolsTestInboundConnectionMailbox` and
  `toolsTestOutboundConnectionMailbox` (the latter sends a real e-mail to a given recipient). The
  list shows the worst of the two directions.
- **Two ports.** Read: `TOOLS_MAILBOX_INBOUND` resolves a connection the consumer hands to
  `MailboxReaderService`, and `reportCredentialsRejected` reports rejected credentials
  (BR-TOOLS-MAILBOX-002). Send: `TOOLS_MAILBOX_SENDER.send(mailboxId, mail)` (BR-TOOLS-MAILBOX-001).
- **Requirements.** Sending needs `MAILER_ENABLED=true` (BR-TOOLS-MAILBOX-004).
  Microsoft 365 outbound needs the Graph `Mail.Send` application permission; Google needs a service
  account with domain-wide delegation for `https://mail.google.com/`.
- **Out of scope.** System mail (password reset, notices) stays in `@config/mailer`.
- Detail: `backend/.claude/skills/catalyst-tools/SKILL.md` § mailbox.

## Table views capability

- **Owner operations.** The account always comes from the token, never from the payload. Every
  operation requires the list's read permission `<bc>.<module>.get`, derived from the `tableId`;
  `iam.sudo` does not exempt.
- **Visibility.** An account sees its own personal views and the shared views of its direct tenants
  and of their ancestors (`dAncestorTenants` of the principal). It never sees the shared views of
  its children or siblings.
- **Sharing.** Needs `tools.tableView.share` (seeded with `roleIds: []`, assigned manually) and one
  direct tenant of the owner. Only the owner edits or deletes a view; `iam.sudo` also edits and
  deletes shared views of others, never their personal views.
- **State.** Filter, sort and column layout only. Search, page and page size are rejected: they live
  in the URL.
- **Default view.** One personal view per account and `tableId`, never shared, with a deterministic
  UUID v5 id, written only by `set-active`. It holds only the `activeViewId` pointer (the view the
  account last chose, so a new session starts from it); the installed `DataTableViewsStore` adapter
  reads it and never lists it as a view. Column changes made by hand are not stored on the server.
- **Account deletion.** The `iam.account.deleted` listener deletes the account's personal views and
  keeps its shared views with no owner.
- Detail: `backend/.claude/skills/catalyst-tools/SKILL.md` § table-view.

## Dependencies

- **Used by**: All bounded contexts (configuration), external systems (webhooks); `business-partner-portal` (legal entity references a mailbox by id)

## Technical Notes

- **Script Content**: upScript and downScript store raw SQL/DDL for direct database execution.
- **Hash Verification**: procedure.hash is SHA-256 of upScript for detecting local vs. deployed differences.
- **Event Patterns**: webhook.events supports wildcards (e.g., "user.*") for flexible event subscription.
- **Secret Encryption**: key-value with type=SECRET is encrypted and decrypted in one place, `ToolsKeyValueConfigService` (`Crypt.encryptWithAuroraPublicKey` / `Crypt.decryptWithAuroraPrivateKey`), and masked on API reads.
- **Get Configuration**: `ToolsKeyValueConfigService.getKeyValue(key)` reads the cache first; on a miss it reads the row, treats an inactive row as absent (`null`), parses the value by `type`, and repopulates the cache only when `isCached` is true and the type is not SECRET.
- **Run Migrations**: the `run-scripts` handler selects `isActive=true AND isExecuted=false`, ordered by `executionOrder` ASC (no version gate), runs every up-script in ONE all-or-nothing transaction and sets `isExecuted=true` + `executedAt`; it never touches `isActive`. The single `up-script` / `down-script` handlers set or clear `isExecuted` + `executedAt`, so an uninstalled migration can be re-run.
- **Deploy Procedures**: the `run-scripts` handler selects `isActive=true AND (isExecuted=false OR isUpdated=true)`, keeps only the highest `version` per procedure name, and deploys them in ONE all-or-nothing transaction, resetting `isUpdated`.
- **Webhook and webhook-log are declared only.** Their YAMLs exist but no backend module or screen is generated yet. The YAML intent: a POST to every webhook whose `events` match, signed with HMAC-SHA from its `secret` so the receiver can verify it; `webhook-log` excludes `update` (append-only audit trail).
- **Execution Order**: migration.executionOrder and procedure.sort control execution sequence within same version.
- **Webhook Digest**: digest API generates HMAC signatures for manual testing.
- **Assistant screen context**: the ask operation carries `form` and an optional `screen` (the closed vocabulary `status`, `issues`, `actions`, `facts`, `rows`). The handler validates `screen` with `toolsAssistantReadScreen` right after reading the form and before the quota check; a value over `TOOLS_ASSISTANT_SCREEN_LIMITS` is rejected with `tools.error.assistantInvalidScreen`, never truncated. Only the `<screen>` block of `messageTemplate` in `agents/assistant.agent` turns it into text for the model, and the screen is never stored in a turn or logged. The vocabulary and what a screen may publish are in `frontend/src/@aurora/modules/screen-context/README.md`.
- **Assistant model, hosting and cost**: each stored turn records `model` (the id the provider RETURNED in its response, not the model of the version that ran: a local server can answer with another loaded model), `modelHosting` (`HOSTED` or `SELF_HOSTED`) and `estimatedCost`. Hosting and prices come only from the key-value `tools.assistant.models` (type OBJECT), a map by model id: `{"<model id>": {"hosting": "HOSTED" | "SELF_HOSTED", "inputPricePerMTok": n, "outputPricePerMTok": n}}` (price per million tokens). `ToolsSeeder` creates the key at boot with Haiku 5.5 (0.10 / 0.50) and the local models compared in T-433.2 at 0, and never overwrites a value edited by hand. `toolsAssistantEstimateModelCost` computes `inputTokens × inputPricePerMTok / 1e6 + outputTokens × outputPricePerMTok / 1e6`. A model absent from the table (or a malformed entry) leaves `modelHosting` and `estimatedCost` null, never 0; the table is read before the model is called, so an unreadable key fails the question before any spend; a listed model priced at 0 gives cost 0. Hosting is never inferred from the adapter. Turns stored before this existed keep the three columns null.
- **Assistant as an agent**: the model of the assistant (text and voice) is the agent `tools/assistant` (`agents/assistant.agent`, generated to `backend/src/@app/tools/agents/`), so its provider, model, effort, maximum tokens, prompt, message and descriptions are the ACTIVE version, changed and tested in the agent manager. `TOOLS_ASSISTANT_MODEL` is bound to `ToolsAssistantAgentModelService`, which runs it through `ToolsAgentRunnerService`. The question, previous turns, open screen, sections, form, screen and answer text are fields not stored: a run keeps the language, channel, offered actions, coverage, ids, tokens and error. Each turn records `agentVersion`. The migration `0009_move_assistant_model_and_cap_to_agent` takes the model and the cap an installation holds in key-values to the agent and deletes those keys; a model the price table declares `SELF_HOSTED` gets provider `openai-compatible` and effort `none`. The monthly limit of the agent answers `tools.error.assistantAgentLimit` (voice code `AGENT_LIMIT`); it is the only limit over all accounts together, beside the quota policies per account. Test cases carry starting data `{ question, lang, route? }` and `ToolsAssistantAgentRegistration` builds the input from it with the manual and every permission; `backend/test/assistant-contract/questions.es.json` is a loadable case file. A case is also made from a stored turn (`toolsCreateAssistantCaseAssistantConversation`, `POST tools/assistant-conversation/create-assistant-case`): the person gives the screen, the expected coverage and sections and may edit the question; the case holds no answer, account or reference to the turn. It needs `tools.assistantConversation.get` AND `tools.agentCase.load`, the second checked in the handler because `@Auth` grants on any of its permissions.
- **Assistant voice**: two ports, `TOOLS_ASSISTANT_STT` (one PCM16 phrase in, final transcript out) and `TOOLS_ASSISTANT_TTS` (text in, PCM16 chunks out), bound to ElevenLabs adapters in `@config/tools-assistant/`; the server runs the whole voice turn (`ToolsAssistantVoiceService.runTurn`): speech to text, manual search, the shared ask steps (`prepare`, then `finish` to validate, record the quota and store), the model in streaming mode (`askStream`) and one TTS call per answer sentence, so the first audio starts before the answer ends. The voice channel asks the model with `channel: 'voice'`, which adds an instruction to answer for the ear to the last user message only. The server speaks only the `answer` its own model call produced; an interrupted turn (barge-in) is still stored whole, and a TTS failure mid-turn still delivers the turn, flagged `isSpeechFailed`, and the chat shows `VOICE_FAILED` with the answer. The key-values `tools.assistant.isPushToTalkEnabled` and `tools.assistant.isHandsFreeEnabled` (only `true` enables each mode) and `tools.assistant.voiceId` configure the channel, and the provider key is the env `ELEVENLABS_API_KEY`. The gateway `/tools-assistant-voice` checks the token, the `tools.assistant.ask` permission and the channel keys at the handshake and re-asserts token, permission and the channel keys on every message. Privacy: ElevenLabs retains audio by default and zero retention is enterprise-only, so a GDPR validation is pending before a pilot.

  Local profile (offline): for the model, activate a version of the agent `tools/assistant` with provider `openai-compatible` and effort `none`; for speech, the composition file binds `ToolsSherpaSpeechToTextService` and `ToolsSherpaTextToSpeechService` (`@app/tools/sherpa/`). Each piece is chosen independently, and an unbound speech provider's SDK or native binding is never loaded. Env vars, all read on use and never at boot: `TOOLS_ASSISTANT_LOCAL_MODEL_URL` (OpenAI-compatible server, e.g. LM Studio's `http://localhost:1234/v1`; a blank value fails the call naming it), `TOOLS_ASSISTANT_LOCAL_STT_MODEL_DIR` (Whisper `large-v3-turbo` int8) and `TOOLS_ASSISTANT_LOCAL_TTS_MODEL_DIR` (`vits-coqui-es-css10`). Constraints: the provider adapter sends `reasoning_effort: 'none'` because Qwen 3.x otherwise leaves `content` empty and writes the JSON in `reasoning_content`; the context length is set explicitly when the model is loaded in LM Studio (its default varies between loads); the TTS adapter spells out numbers, `%`, `€` and clock times in Spanish and drops characters outside the voice's tokens, and an acronym is still read as a word ("IVA" came back as "BAH"); Whisper via `sherpa-onnx-node` needs no `DYLD_LIBRARY_PATH` on darwin-arm64 (Linux not measured); the model files live outside the repository and never run in CI (specs fake the native binding and the SDK). LM Studio's desktop terms limit use to personal or internal business purposes, so check them before a customer-hosted deployment.
