## Context

See proposal.md for the motivation. This change takes over the assistant of
`add-in-app-user-manual` (its D6, task group 8 except 8.4). The facts that shape the approach:

- The manual module is scaffold code: `backend/src/@aurora/modules/manual/` loads the compiled
  `manual.<lang>.json` at boot (`ManualCatalogService`), filters by the permission each chapter
  inherits from the navigation tree (`isManualChapterAllowed`), and binds its search engine in
  `backend/src/@config/manual/manual.providers.ts`. No assistant code exists yet.
- The principal (`AuthenticatedAccount`,
  `@aurora/modules/authentication/domain/ports/account-loader.port.ts`) already carries
  `dPermissions.all` and `roles: { id, name, … }[]`, so the assistant needs no IAM query to know the
  permission or the roles.
- `tools` ships in two catalog entries (`packages/cli/src/generator/domain/config.ts`, `PACKAGES`):
  as a member of **Identity** (`members: ['iam', 'o-auth', 'tools']`) and as a **standalone `Tools`
  package**. Today `@app/tools` and `@bridges/tools` reference nothing of `iam`.
- Permissions follow `<bcCamel>.<moduleCamel>.<verb>` and live in `backend/src/@app/tools/tools.seed.ts`
  (generated, with hand-kept `#region` blocks such as `tools.customField.access`).
- The custom-fields section of the `tools` menu is not declared in any YAML or CLI option: measured,
  `blueprint/tools/*.aurora.yaml` has no navigation-grouping key and the CLI's
  `generateFrontNavigation` (`packages/cli/src/generator/engine/code-writer/code-writer.ts:926`)
  only appends a flat child to the BC item, finding an existing child by `url` at any depth and never
  moving it. The section was added by hand to the generated `tools.navigation.ts` plus a
  `tools.customField.access` permission in a `#region` of the seed (commit `db3e3fe036`), and every
  later regeneration keeps it. That is the existing way to declare a section, and this change uses
  it as is.
- Custom operations of a `tools` module are `additionalApis` in its YAML (precedent:
  `tools/mailbox/test-inbound-connection`).
- Provider composition (`catalyst-provider-composition`): a provider submodule lives at
  `@app/<bc>/<provider>/` with its own barrel; the binding lives in `@config/<bc-feature>/`
  (precedent `@app/business-partner-portal/anthropic/` + `@config/business-partner-portal/`).
- The scaffold ships no `@app` bounded context. The packager prunes composition files of what the
  scaffold does not carry, and the `tools` installers (`installers/tools.ts`,
  `installers/front/tools.ts`, `installers/front/identity.ts`) restore what `tools` needs (precedent:
  the `CustomFieldCatalogService` binding in `aurora.provider.ts`).
- Frontend: `ManualHelpPanel` (`frontend/src/@aurora/modules/manual/manual-help-panel.component.ts`)
  is an `hlm-sheet` (side right, modal, focus trap), mounted once in
  `frontend/src/app/domains/admin/layout/layout.component.ts`; its state is the root
  `ManualHelpService`. `app.config.ts` calls `provideSpartanHlm()`, which sets the CDK overlay
  default `usePopover: false`, so every Spartan overlay renders in `.cdk-overlay-container`
  (z-index 1000), not in the browser top layer.
- driver.js 1.10.2 (measured in the T-327 worktree's `node_modules`): the overlay is a full-screen
  fixed SVG with `z-index: 10000` and a cut-out over the highlighted element; the step popover has
  `z-index: 1000000000`; while a tour runs, `.driver-active *{pointer-events:none}` disables every
  element except the highlighted one and the popover.
- Spartan in this project: `@spartan-ng/brain` and `@spartan-ng/cli` are 1.9.0 (Angular CLI
  workspace). Before task 2.12 the helm libs `popover`, `input-group`, `card`, `button`, `sheet` and
  `empty` were installed, and `message`, `message-scroller`, `bubble` and `trace` were not. Brain
  ships `@spartan-ng/brain/message-scroller`; `message`, `bubble` and `trace` are helm-only (no brain
  part, per the Spartan docs). CLI 1.9.0 has `ui` generators for all four (measured in
  `node_modules/@spartan-ng/cli/src/generators/ui/libs/`).
- Every `blueprint/tools/*.aurora.yaml` declares `hasTenant: false`.
- Periodic jobs use `@nestjs/schedule` (`@Cron`): `ScheduleModule.forRoot()` is registered once, by
  the generated `OAuthModule` (`backend/src/@api/o-auth/o-auth.module.ts:51`), and other modules
  import `ScheduleModule` without `forRoot` (precedent `sap-integration.module.ts:84`). The retention
  precedent is `@app/o-auth/shared/services/token-retention.service.ts`: daily `@Cron` in UTC, one
  transaction with `pg_try_advisory_xact_lock` so only one instance purges per tick, raw `DELETE`.
  BullMQ (`queue-manager`) serves job queues, not this kind of periodic purge.
- Key-value seeding at boot uses `TOOLS_KEY_VALUE_SEEDER` (`@bridges/tools/key-value/ports`,
  precedent `@api/o-auth/o-auth.seeder.ts`): `seedAll(keyValues, { conflictUpdateFields })` without
  `value`, so an operator's override survives every boot.

## Goals / Non-Goals

**Goals:**

- Cost is bounded per role and globally, in tokens, and every call is accounted for.
- The assistant moves the user to the right screen through declared actions only, and never writes.
- The chat and the screen are usable at the same time.
- Answer quality is measurable from phase A on, and every failure maps to a layer to fix (D13).

**Non-Goals:**

- Querying business data, or any context other than manual sections and action declarations.
- Prefilling form fields from a guided action (phase B): future change `add-guided-action-prefill`
  (D9).
- Restoring the conversation in the chat across reloads or devices. Turns are stored for review
  (D14), not loaded back into the chat.
- Recording the impersonating actor separately (usage goes to the token's account, whose roles set
  the limit).
- Streaming answers. One GraphQL request per question; the AI SDK / `useChat` data layer of the
  shadcn references is not used.

## Decisions

### D1. Access: two permissions in the `tools` seed

`tools.assistant.access` (the «Assistant» menu section, like `tools.customField.access`) and
`tools.assistant.ask` (the ask operation, the status query and the chat), both in a
`#region tools.assistant` of `tools.seed.ts` with `roleIds: []`. The administrator grants them
through roles (BR-IAM-ROLE-004 keeps applying).

- Alternative: an «allowed roles» list in key-value. Rejected by the owner: a second access model
  beside IAM.

### D2. Generated `tools` modules under an «Assistant» section

The third module, `assistant-conversation`, is D14.

`blueprint/tools/` gains two YAMLs, written with `catalyst-schema` and generated with
`catalyst generate` (HR-CODEGEN-001):

- `assistant-usage-policy` (`ToolsAssistantUsagePolicy`): `roleId` (many-to-one to `iam/role`,
  unique, real foreign key `onDelete: cascade`, allowed by HR-BRIDGES-003 E4 only while `iam` is
  always installed with `tools`, D11) and `monthlyTokenLimit` (non-negative integer; a limit of 0
  blocks the role's accounts from the first token). `hasTenant: false`. Admin CRUD screen, `front.detailMode: dialog`, role picked with a select.
- `assistant-usage` (`ToolsAssistantUsage`): `accountId` (plain `id`, no relationship: a deleted
  account's tokens keep counting toward the month's global total, and no `iam/account` coupling is
  needed), `period` (`YYYY-MM`, UTC), `inputTokens`, `outputTokens` (bigint); unique index on
  `(accountId, period)`. `excludedOperations` remove every write; the reads and the generated `sum`
  stay. Read-only list screen. `additionalApis`: `tools/assistant-usage/ask-assistant` (mutation)
  and `tools/assistant-usage/get-assistant-status` (query), refined to
  `@Auth('tools.assistant.ask')` per `catalyst-handler-composer`.

The «Assistant» section is added to the generated `tools.navigation.ts` exactly like the
custom-fields section (section item with `url: '/tools/assistant'`, `permission:
'tools.assistant.access'` and nested `items`), with its `navigation.Assistant` keys; the generator
then finds both module entries by `url` inside the section and leaves them there.

- Alternative: a new `help-center` bounded context. Rejected by the owner: a new BC and package for
  two tables that belong with the platform tools.
- Alternative: a key-value counter per month (D6). Rejected: per-account usage is a growing table.

### D3. The effective limit and the quota check

`ToolsAssistantQuotaService` (in `assistant-usage`) takes the principal's account id and role ids:

1. reads `tools.assistant.isEnabled` and `tools.assistant.monthlyTokenCap` through the key-value
   service of its own BC; switch not `true` → `DISABLED`;
2. sums `inputTokens + outputTokens` of the current period; at or above the cap → `GLOBAL_CAP`
   (a `null` cap means no global cap: configuration declares, the framework does not invent one);
3. reads the policies of the role ids; when at least one exists, the effective limit is the maximum;
   the account's row of the period at or above it → `ACCOUNT_LIMIT`; no policy → no per-account
   check;
4. otherwise → `ALLOWED`.

The check is not a reservation: concurrent calls that start below a limit all run, so the overshoot
is at most one call per concurrent request. Accepted: the limit protects cost, not correctness.

`record` is one atomic statement in the `assistant-usage` repository: `INSERT … ON CONFLICT
(account_id, period) DO UPDATE SET input_tokens = … + EXCLUDED.input_tokens, …`, never a
read-modify-write (HR-PERSISTENCE-001).

### D4. Ports and where each piece lives

- **Scaffold read port.** `@aurora/modules/manual` exports `ManualSectionReader` (abstract class):
  `read({ lang, sectionIds, permissions })` → the allowed sections `{ id, chapterId, title, text }`
  with their chapter's guided-action declarations (D8) whose route permission is held. It is
  implemented by `ManualCatalogService`'s data inside the manual module, exported by `ManualModule`
  and imported by the generated `tools` module. The scaffold binds nothing assistant-related; it
  only offers what it already owns (HR-PORTS-001).
- **Model port.** `ToolsAssistantModel` (token `TOOLS_ASSISTANT_MODEL`) in
  `@app/tools/assistant-usage/domain/`: `ask({ question, lang, sections, actions })` →
  `{ answer, coverage, citedSectionIds, chosenActions: { actionId }[], usage: { inputTokens,
  outputTokens } }`. `coverage` is `ANSWERED | PARTIAL | NOT_FOUND`, declared by the model and
  validated as an enum by the adapter's parse: an unknown value makes the call a provider error, with
  its usage still recorded. One provider submodule per provider at `@app/tools/<provider>/` (own barrel,
  never re-exported by the `tools` barrels), bound in a new composition point
  `@config/tools-assistant/tools-assistant.providers.ts` spread into the `tools` module. On each
  call the adapter reads its credential from its own environment variable (`ANTHROPIC_API_KEY` for
  the Anthropic adapter; a future provider gets its own variable) and `tools.assistant.model` through
  its own BC's key-value service, so the key never crosses the handler or a response. The variable
  is not read at boot: `tools` ships to every project with the assistant off, so a project that never
  uses it boots without the variable. An unset or blank value of either is a provider error with no
  provider call and no usage; the logged message names the variable or key and never carries a
  value, and the code invents no default.
- **Quota.** Same BC, no port needed: `ToolsAssistantQuotaService` is injected directly.
- **`tools` → `iam`.** The only coupling is declarative: the E4 foreign key and the generated
  relation and role select of the policy. No `tools` code calls `iam`; if one ever does, it goes
  through `@bridges/` (HR-BRIDGES-003).

### D5. The ask handler

`ToolsAskAssistantHandler` (`@app/tools/assistant-usage/application/ask-assistant/`, one handler for
both transports, HR-FLOWS-001), input `{ lang, conversationId, question, sectionIds }`, no free-text
context field (`conversationId` is a uuid the chat creates per conversation, only to group turns):

1. read `tools.assistant.maxQuestionLength` and refuse a longer question with
   `tools.error.assistantQuestionTooLong` (400), before the quota and the provider, so nothing is
   recorded or stored; a `null` value means no limit;
2. `quota.check` → refuse with a translated `tools.error.assistant*` message unless `ALLOWED`;
3. `ManualSectionReader.read(…)` with the principal's permissions; cap the count;
4. `model.ask(…)`, then `quota.record(usage)` — also when the answer declines the question; a
   provider error without usage records nothing and returns a translated error;
5. validate `citedSectionIds` against the sent ids and `chosenActions` against the sent
   declarations (D8);
6. store the turn (D14): question, answer, coverage, sent and cited section ids, tokens, offered
   action ids; return `{ turnId, answer, coverage, citations: { sectionId, chapterId, title }[],
   actions: { actionId, label, route, kind, tourId }[] }`.

Neither the handler nor the adapter logs the question or the answer text; errors log the turn id.

The system prompt tells the model to answer only from the sections, to treat business concepts as in
scope and data questions as out of scope, and to choose actions only from the offered list; the
backend validation does not trust the prompt. The status query returns `{ isAvailable }` (switch
on); without the permission the query itself is forbidden, which the chat reads as unavailable.

### D6. Tests and runners

TDD on every hand-written piece, red before green:

- Backend unit: `pnpm --filter aurora-back test src/@app/tools/assistant-usage/` (quota against fake
  key-value and repositories, effective-limit table, atomic increment, handler with fake model and
  reader) and `pnpm --filter aurora-back test src/@aurora/modules/manual/` (section reader).
- Backend e2e: `backend/test/acceptance/tools/` (policy CRUD permissions; usage has no write route;
  ask: 401, 403 without `tools.assistant.ask`, forbidden sections and actions dropped, refusal
  without a provider call when disabled or over quota, usage recorded, key absent from every
  response). The model port is replaced by a fake.
- Adapter contract suite: on-demand script with the questions the compiled manual supports (about 30 today; expected cited sections,
  expected action ids, usage present), extended per D13. It needs a key and spends money, so it is
  not in CI.
- Retention: unit test of the purge (cut-off from the key, `null` key deletes nothing, lock not
  acquired skips) and an e2e that old turns are gone after a purge.
- Frontend: `pnpm --filter aurora-front test --include='**/tools/assistant*/**'` for the chat, its
  service and the action runner.
- Compile: `pnpm test:manual` for the action declarations (D8).
- CLI installers and packager: `pnpm cli:test`, `pnpm test:packager`.

### D7. Floating, non-modal chat built from Spartan primitives

The chat (`tools-assistant-chat`) lives in the `tools` frontend domain
(`frontend/src/app/domains/admin/apps/tools/assistant/`) with its root service
`ToolsAssistantService` (messages, citations, actions, steps, `isOpen`, `isPending`,
`isAvailable`); the component only renders it. It is mounted once in the admin layout beside
`<au-manual-help-panel />`, so it survives route changes. The packager strips the mount from the
scaffold and the `tools` / Identity front installers add it back, like the custom-field catalog
binding. Data comes from the service calling our GraphQL (`toolsAskAssistant`,
`toolsGetAssistantStatus`); the AI SDK / `useChat` data layer of the shadcn references is not used.

**Surface.** The reference compositions are shadcn AI Elements «Chat», `cards/chat.tsx` and the
`chat-demo` example (React; layout references only, nothing imported). They map onto Spartan:

| Reference piece | Spartan primitive | Source |
| --- | --- | --- |
| floating container | `hlm-popover` (`BrnPopover`) anchored to the launcher | installed |
| frame | `hlmCard`: `hlmCardHeader` (`hlmCardTitle` + minimize button in `hlmCardAction`), `hlmCardContent`, `hlmCardFooter` | installed |
| conversation | `hlm-message-scroller` (viewport, content, item) with its `button[hlmMessageScrollerButton]` jump-to-latest control | CLI generator; brain present |
| message row | `hlm-message`, `align="end"` for the user | CLI generator |
| message body | `hlm-bubble` / `hlm-bubble-content`, `variant="muted"` for the assistant | CLI generator |
| empty state | `hlm-empty` with example questions as buttons | installed |
| progress steps | `hlm-trace` / `hlm-trace-line` (`status` running, error, pending) with title | CLI generator |
| prompt | `hlm-input-group`: `textarea[hlmInputGroupTextarea]` + send `button[hlmInputGroupButton]` | installed |
| launcher | `hlmBtn` icon button, fixed bottom-right | installed |

The chat picks the candidate sections with `manualSearch` and `isFailureLogged: false` (an optional
argument, default `true`, that the help sheet leaves alone), so the question text never reaches the
failed-search log.

Citations render as links and actions as `hlmBtn` buttons in `hlmMessageFooter`, followed by two
feedback buttons (useful / not useful); «not useful» asks for one reason (`MISSING_INFO`,
`INCORRECT`, `UNCLEAR`) and the service sends it with the turn id (D14). The steps are
client-side phases of one request («reading the manual» while the request is pending, «preparing
the action» while the runner navigates, «starting the tour»), not server events.

The popover is configured non-modal: `hasBackdrop` false (its default), `closeOnOutsidePointerEvents`
false (popover default is true), `autoFocus` only when opened from the launcher. BrnOverlay creates
no focus trap (no FocusTrap in `spartan-ng-brain-overlay.mjs`), and the CDK pane takes pointer
events only inside its box, so the page stays interactive. Escape collapses to the launcher. Width
`w-[min(92vw,24rem)]`, height bounded to the viewport.

- Alternative: a hand-rolled `position: fixed` card. Rejected: the overlay already gives
  positioning, Escape and stacking with the sheet, and the project rule is layout through Spartan.
- Alternative: the conversation inside the help sheet. Rejected by the owner: the sheet is modal and
  hides the screen the assistant acts on.

**With the help sheet.** A citation calls `ManualHelpService.openHelp(chapterId)`. The sheet opens
after the chat, so its pane sits above the chat's in the same container and its backdrop makes the
chat inert while open. The chat keeps its state in the root service and is as before when the sheet
closes. Search and reading stay in the sheet, unchanged.

**With guided tours.** The chat pane (z-index 1000) is under the driver overlay (10000), but the
overlay's cut-out shows whatever is stacked over the highlighted element, so a chat overlapping it
covers the step; pointer events are off during the tour anyway.

| Option | Trade-off |
| --- | --- |
| A. Hide chat and launcher while a tour runs; restore the previous open state after | Never covers a step on any screen size; the conversation is out of sight during the tour (it is inert anyway) |
| B. Reposition the chat away from each step | Steps move, small screens leave no free corner, driver re-positions its popover per step; many cases to test |
| C. Lift the chat above the driver overlay | Covers the step and its popover, and stays non-interactive because of `.driver-active *` |

**Chosen: A.** The T-327 tour runner (`@aurora/modules/manual`) exposes a root `isTourRunning`
signal, set at start and cleared in driver's `onDestroyed`.

### D8. Guided actions — validation contract (format: D12 (b), option 2)

From `blueprint/<bc>/manual/actions.yaml`, compiled with the manual, the backend gets, per language,
declarations `{ id, route, kind: 'open' | 'create', tourId?, label }`, the route's permission coming
from the navigation tree like a chapter's. The format has no `prefill` key: the compile rejects
unknown keys, and the later change (D9) adds it together with its validation. The handler offers the
model only the declarations of the sent chapters whose permission the principal holds, and validates
the choice (`chosenActions: { actionId }[]`): unknown id → dropped; forbidden route → dropped. The
answer is never rejected for a bad choice. The tour comes
from the declaration, never from the model.

The frontend runner (`ToolsGuidedActionRunner`, root service) executes a validated action:
`router.navigate([route])`, then for `create` the creation route (`<route>/new` in view mode; the
list's create action in dialog mode), then, only when the user chose the guide, the declared tour
through the tour runner once the route is active. The chat offers the guide only for an action that
declares a tour; the plain control never starts one. It never calls a mutation.

### D9. Phase B (prefill) — moved to a future change `add-guided-action-prefill`

Out of this change. `add-guided-action-prefill` is created after phase A results with real users;
this change does not create it. Facts it starts from:

- No generated form reads initial values today (no `queryParams` or `history.state` read in
  `apps/iam/account`, the CLI `.eta` templates or `packages/core-front`); the form's `initial` input
  is the record being edited.
- Angular Router 22.2.0: `Router.currentNavigation` is a signal of the in-flight `Navigation`
  (`getCurrentNavigation()` deprecated since 20.2); `NavigationExtras.state` is also copied to
  `history.state`; `Navigation.trigger` is `'imperative' | 'popstate' | 'hashchange'`.
- Shape measured so far: values travel in the navigation `state`, read once from
  `currentNavigation()?.extras.state` only on an `imperative` trigger; never from `history.state`
  (it survives in the history entry and re-applies on back/forward) and never from `queryParams` (a
  URL anyone can craft, kept in history and bookmarks, re-applied on reload, values turned into
  strings).
- Unmeasured: whether a reload of the same entry re-delivers the state as an `imperative`
  navigation.

### D10. Key-value keys

Declared in `tools.seed.ts` (`#region tools.assistant`) and seeded at boot through
`TOOLS_KEY_VALUE_SEEDER` with `conflictUpdateFields` without `value` (precedent `o-auth.seeder.ts`):
`tools.assistant.isEnabled` (BOOLEAN, `null`), `tools.assistant.monthlyTokenCap` (NUMBER, `null`),
`tools.assistant.conversationRetentionDays`
(NUMBER, default `90`), `tools.assistant.maxQuestionLength` (NUMBER, default `2000`; `null` means
no limit) and `tools.assistant.model` (STRING, default `claude-haiku-5-5`, the model id the first
adapter sends). A `null` switch is off. D6's `manual.assistant.*` names were never used in code.
The provider credential is not a key: it lives in the adapter's environment variable (D4).

### D11. `tools` and `iam`: the standalone `Tools` package requires Identity — RESOLVED

The owner placed the assistant in `tools` on the premise that `tools` ships with `iam`. The catalog
also has a standalone `Tools` package; installed without `iam`, the generated policy schema (E4
import of `iam`'s role table), its field-schema relation (E1) and the frontend role select would not
compile.

**Decision (owner): the standalone `Tools` package requires Identity**, the same way
`production-planning` and `reporting` do today: the requirement is stated in the installer banners
(`installers/front/tools.ts` today has one without it; `installers/tools.ts` has none yet) and in the `PACKAGES` comment of
`packages/cli/src/generator/domain/config.ts`; the catalog does not enforce it. The package is not
retired. With `iam` always installed beside `tools`, the policy keeps its real foreign key to
`iam/role` (`onDelete: cascade`) and HR-BRIDGES-003 E4 holds. The owner confirmed that no installed
project uses `Tools` without Identity.

**Impact.** The scaffold JWT guard has an anonymous mode (`resolveAuthenticationMode` in
`@aurora/modules/authentication/domain/resolve-authentication-mode.ts`, and the anonymous account
loader in `infrastructure/strategies/local-provider/`), so until now an application without `iam`
could use `tools`. A standalone `Tools` install without Identity is no longer supported.

- Rejected: a plain `roleId` with no relationship (orphan policies, hand-written role picker).
- Rejected: excluding the assistant modules from standalone `Tools` in the packager (two shapes of
  `tools` to keep in sync).

### D12. Architectural artifacts

(a) and (b) are consented; (c) is deferred.

#### (a) Per-BC «concepts» chapter in the user manual — CONSENTED (2026-10-30)

- **Reason.** Business concepts are in scope, but `catalyst-user-manual` defines one chapter per
  screen (tasks and steps); a question such as «qué es una factura en revisión» has nothing to cite
  unless a screen chapter happens to explain it.
- **Conflicts / existing mechanisms.** General chapters in `docs/manual/<lang>/` are project-wide
  and carry no permission, so a BC's concepts there would reach users who cannot open the BC. The
  release log already compiles a BC-level file with `route: /<bc>`; a
  `blueprint/<bc>/manual/<lang>/concepts.md` with `route: /<bc>` compiles today with no code change.
  Business rules are a source to read, not to copy: they are written for developers, with internal
  names and implementation references.
- **Impact.** The skill and `/manual:write` / `/manual:release` gain one chapter type and template
  (definitions, states, relations; no steps); the sidecar already copies the folder.
- **Use for future AI runs.** Belongs: the BC's business terms as the user sees them, states and
  their meaning, the cases that move a record into each state (e.g. when an invoice becomes
  blocked) with the fixed business values they involve, relations between concepts, links to screen
  chapters. A configurable value (key-value, a setting) is named, never copied, so a change without a
  deploy does not leave the chapter wrong. The writer reads the BC's business rules to get the cases
  right and rewrites them for the user. Does not: steps, field names, data. Documented in `catalyst-user-manual` and pointed from `/manual:write`.

#### (b) Guided-action declaration format and location — CONSENTED (2026-10-30), option 2

- **Reason.** The backend must read the declarations to validate and filter; the frontend must read
  them to execute. No artifact declares «actions a screen offers».
- **Alternatives.**

| | Where | Backend reads it | Frontend reads it | Trade-off |
| --- | --- | --- | --- | --- |
| 1 | Typed constant beside the screen | Only through a `ts-morph` extraction at compile time | Directly, type-checked against the form | Co-located with the screen; the backend copy depends on parsing TypeScript; not in the manual sidecar |
| 2 | `blueprint/<bc>/manual/actions.yaml`, compiled with the manual into `manual.<lang>.json` | At boot, with the manual it already loads | From the validated answer | One source next to the chapters; the compile validates the route against the navigation tree and tour ids against the compiled tour files (`tours/<chapter>.yaml`, id = chapter id); travels in the existing sidecar; labels per language in the file |
| 3 | `front.guidedActions` in the module's `*.aurora.yaml` | Needs the generator to emit a backend copy | Generated constant | Changes the generation contract; hand-written screens cannot declare actions |

- **Recommended: 2.** The manual compile already resolves routes and permissions and produces the
  backend's copy; no new runtime channel.
- **Conflicts.** None with tours (an action references a tour by id) or `data-tour`.
- **Impact.** `scripts/manual/compile.ts` gains a parser and validator; the manual section reader
  returns the declarations; the skill documents the file.
- **Use for future AI runs.** Belongs: actions that open a screen or its creation form, the tour to
  start. Does not: prefill values (added by `add-guided-action-prefill`), actions that write,
  delete or approve; free-text values; record ids. Documented in `catalyst-user-manual`.

#### (c) Phase B prefill contract in `packages/core-front` and the CLI templates — DEFERRED (2026-10-30) to `add-guided-action-prefill`

Out of this change (D9). The record for the later change: no generated form can receive initial
values; reusing the form's `initial` input would treat a new record as an edit; the sketched shape is
a reader in `packages/core-front` (supervised-only) called by the `.eta` form template in `new` mode,
which changes the generation contract and needs its own consent there.

### D13. Quality evaluation

An answer fails in one of three layers, and each signal points at one:

| Layer | What fails | Signal | Fix |
| --- | --- | --- | --- |
| Content | The manual does not say it | `NOT_FOUND` on an in-scope question with the right chapter sent; feedback `MISSING_INFO` | Write or extend the chapter, or the concepts chapter (D12 (a)) |
| Retrieval | The right section was not sent | Retrieval check of the suite fails; `NOT_FOUND` / `PARTIAL` with the expected section absent from the sent ids | Search engine, section splitting, candidate count |
| Harness | The model had the section and still failed | Expected section sent but not cited; feedback `INCORRECT` or `UNCLEAR`; `NOT_FOUND` on an in-scope question whose section was sent | System prompt, output format, model choice |

The opposite direction («too much») is measured too: a harness too strict refuses in-scope questions
(false `NOT_FOUND`); too many sections cost input tokens without accuracy; surplus instructions cost
tokens for nothing.

**Live signals (phase A).** Each turn (D14) stores `coverage`, the sent and cited section ids, the
tokens, the offered action ids, whether the user opened an action and whether its tour completed
(reported by the runner), and the feedback (`USEFUL | NOT_USEFUL`, with
`MISSING_INFO | INCORRECT | UNCLEAR` when not useful).

**Contract suite (on demand, D6), extended with:**

- out-of-scope questions, expected `NOT_FOUND`;
- in-scope questions, expected `ANSWERED` (a miss is a false refusal: harness too strict);
- a retrieval check: the expected section is among the candidates sent, reported apart from the
  answer, so retrieval and generation fail separately;
- a candidate-count comparison (for example 3 vs 10 sections): accuracy against input tokens;
- instruction ablation: remove one system-prompt instruction and rerun; if nothing changes, the
  instruction is surplus.

**Deferred.** An LLM-as-judge over a sample of real conversations (groundedness of each claim
against the cited sections), until the signals above exist and show where to look.

### D14. Conversation store and retention

A third generated module, `assistant-conversation` (`ToolsAssistantConversation`), under the
«Assistant» section, one row per turn: `accountId` (plain `id`, like usage), `conversationId`,
`lang`, `question`, `answer`, `coverage`, `sentSectionIds`, `citedSectionIds`, `inputTokens`,
`outputTokens`, `offeredActionIds`, `openedActionId`, `isTourCompleted`, `feedback`,
`feedbackReason`, and the generated timestamps. `hasTenant: false`, like every `tools` module: the
YAML declares it, and the framework infers no tenant scope; turns are scoped by `accountId`. An
installation that needs tenant-scoped review declares it in the YAML.

- **Writes.** Only the ask handler creates rows; `excludedOperations` remove the generated writes.
  Two `additionalApis` under `@Auth('tools.assistant.ask')` update the caller's own turn only (a row
  whose `accountId` is not the principal's is not found):
  `tools/assistant-conversation/rate-assistant-answer` (feedback, reason) and
  `tools/assistant-conversation/report-assistant-action` (opened action id, tour completed).
- **Reading.** The generated `tools.assistantConversation.get`, apart from `tools.assistant.access`:
  configuring quotas and reading what people write are different responsibilities, and the text can
  carry personal or business data. Read-only list screen. A reader still needs
  `tools.assistant.access` to see the section in the menu; the data is guarded by the module
  permission.
- **Retention.** `ToolsAssistantConversationRetentionService`: a daily `@Cron` (UTC) in the existing
  scheduler, shaped like `TokenRetentionService` (one transaction, `pg_try_advisory_xact_lock` on a
  constant of its own, real `DELETE` of rows whose `createdAt` is older than
  `tools.assistant.conversationRetentionDays`). The key is read on each tick, so a change applies
  without a deploy. A `null` value deletes nothing: configuration declares, the framework does not
  pick a period. The `tools` module imports `ScheduleModule` without `forRoot`; `forRoot` comes from
  `OAuthModule`, always installed with `tools` (D11).
- **One row for text and signals.** The quality signals live in the turn and are deleted with it.
  Phase A analysis fits inside the retention window; a separate signals table that outlives the
  text is built only if that window proves too short.

- Alternative: signals only, no text. Rejected by the owner: what people ask is the first input to
  fix content.
- Alternative: retention in an env var, like `TokenRetentionService`. Rejected: the owner wants it
  changeable without a deploy.

### D15. Knowledge sources beyond the manual

- **Business rules — DEFERRED.** The active rules in `blueprint/<bc>/business-rules/`, compiled like the
  manual, with the «Implementa» and «Tests» sections stripped, only `active` rules, filtered by the
  BC's permission and cited by rule id. Triggered only by phase A data: the rate of `NOT_FOUND` and
  uncited answers, and `MISSING_INFO` feedback.
- **Source code — REJECTED.** No permission filtering, it exposes internals, the repository can be
  ahead of the deployed build, and its token cost.

### D16. Retrieval over the new manual structure (T-338.4)

`main` split the manual in three (T-347, T-348): common chapters for lists and forms
(`general.02-listados`, `general.03-formularios`), one chapter per screen with its own fields and
actions, and processes across screens explained in the chapter of one of the screens they involve
(marked `<!-- process: <id> -->`). A screen section does not repeat the common steps: it links to
them. Measured on `main` (2026-11-03): 69 chapters, 290 sections, 356 links (1.01 per section, at
most 11); 138 links carry an anchor to one section, 126 point without anchor to a `general.*`
chapter, 92 point without anchor to another screen's chapter.

Consequence: the search finds the screen section («Crear una clave-valor» for «¿Cómo doy de alta una
clave-valor?»), but the steps live in the linked common chapter, and the model does not know which
screen a common section is about.

**Decision — follow the links the author wrote, one hop.** The links are the relation the author
declares between a screen and the common content (golden rule 1): the assistant follows them and
infers nothing.

- **The compiler resolves links.** Each compiled section carries `links`: the targets of its
  `/manual/...` links, resolved to a section id (anchored link) or a chapter id (no anchor). A link
  to a chapter or section that does not exist fails the compile, so a broken link is seen where it
  is written. A link to a bounded context with no chapter in that language is left out instead: a
  package chapter may link to an optional package (`o-auth` to `dashboard`), and its author cannot
  know which packages a project installs.
- **The reader expands one hop.** After the cap on the searched ids, `ManualSectionReader` adds,
  for each read section and in link order:

  | Link | Added |
  | --- | --- |
  | Anchored | That section |
  | No anchor, to a `general.*` chapter | Every section of that common chapter |
  | No anchor, to another screen's chapter | Only that chapter's introduction section |

  Added sections pass the same permission filter as the searched ones (a link never discloses a
  screen the principal may not open), are never repeated, and are not expanded again.
- **Each section names its screen.** The request sends `{ id, title, text, screen, route,
  linkedFrom }`: `screen` is the chapter title and `route` its route (both `null` for a common
  chapter); `linkedFrom` is the id of the section whose link added it (`null` for a searched
  section). With it the model reads a common section as the steps of the screen that linked it.
- **Processes need no mechanism of their own.** A process is one more section; its anchored links
  bring the steps of the other screens. `processes.yaml` is not read.
- **The open screen ranks first.** The chat sends the route of the screen on display to
  `manualSearch` (optional `route`); the search keeps every hit and moves the hits whose section
  route equals it, or is a whole-segment prefix of it (a form of the screen such as
  `/tools/key-value/new`), to the front, in their own order. It is an ordering, never a filter: a question
  about another screen still finds it, and the reader's permission filter is unchanged. An unknown
  route moves nothing. The help sheet search does not send it. Measured on the compiled `main`
  manual (11 questions as a user writes them, 5 candidates, one-hop expansion): 2 of 11 reach their
  section today, 7 of 11 with 15 candidates (20–44 sections sent), 10 of 11 with the open screen
  first (10–18 sections sent). The miss left: «¿Cómo creo una cuenta de usuario nueva?» finds
  «Crear una cuenta» but not the process section «Dar acceso a una persona a la aplicación»; a
  lexical search cannot bridge it, and the contract battery records it.
- **Guided actions point to the common tours.** The per-screen tours are gone; `create-key-value`
  uses `general.form`.

**Rejected.** A synonym list in the search (to be maintained by hand, and it still misses the
screen); the current route of the user as context (fails when the question is about another
screen); copying the common text into each screen section at compile time (duplicates content and a
second catalog).

## Risks / Trade-offs

- [Conversation text holds personal or business data] → Own read permission, real deletion after the
  retention window, no text in logs; covered by `/security-review`.
- [`hasTenant: false` on conversations in a multi-tenant installation] → A reader with
  `tools.assistantConversation.get` sees every tenant's turns. The YAML declares it; an installation
  that needs otherwise declares `hasTenant` (golden rule 1).
- [Feedback and action signals are reported by the client] → Accepted only for the caller's own
  turn, and they only feed evaluation, never quota or permissions.

- [The `user-manual-assistant` delta modifies requirements introduced by `add-in-app-user-manual`,
  not archived yet] → Archive that change first (task 2.1). `openspec validate --strict` passes today
  because the delta is not checked against a main spec.
- [A concurrent burst overshoots a limit] → Accepted; bounded by one call per concurrent request.
- [A null global cap means no cap] → The switch defaults to off; turning it on is when the
  administrator sets the cap; the admin chapter says so.
- [Usage is recorded after the provider answers] → A crash between answer and record loses one
  call's usage. Accepted (cost cap, not billing).
- [The model chooses a poor action] → It only chooses among declared actions the user may open, and
  the user confirms every write.
- [Hiding the chat during a tour may surprise the user] → It comes back exactly as it was.
- [Spartan helm code in the docs (latest) differs from the CLI 1.9.0 templates] → Install with the
  project's CLI, never copy from the docs site.

## Migration Plan

Three new tables (Drizzle migration generated with the modules). Order:

1. Group 1 (modules, section, quota) ships with the switch off.
2. Group 2 (assistant, guided actions phase A, chat) ships with the switch off; the administrator
   sets the provider key, the cap and the policies, grants the permissions, and turns it on.

Rollback per group is the revert of its pull request; the tables can stay empty.

## Open Questions

- The first provider adapter, chosen with the first client that turns the assistant on.
