Backlog: T-338 (redesigned by this change) — milestone m-30. Takes over task group 8 of
`add-in-app-user-manual` except 8.4 (done by T-339).

## Why

The assistant of `add-in-app-user-manual` (D6) answers from the manual, but it gives every account
the same access and counts a global cap in calls, which says nothing about cost. An owner needs to
decide who may ask, how much each role may spend, and to see what was spent. The answer alone also
leaves the user to find the screen: the differentiating value is to take the user to the right
screen, open its form and start its tour, from actions each screen declares.

## What Changes

- **The assistant joins the `tools` bounded context.** No new bounded context and no new package:
  `tools` already ships in the Identity meta-package beside `iam` and `o-auth`. The handler, the
  quota, the provider adapters and the chat live in `tools`; the manual content, videos and tours
  stay in the scaffold `@aurora/modules/manual`, which offers the assistant a read of sections (and
  their guided-action declarations) by id, filtered by the principal's permissions. An application
  without `tools` has no assistant at all.
- **Access by permission.** Asking needs `tools.assistant.ask`, granted to roles in IAM like any
  other permission. There is no separate list of allowed roles.
- **An «Assistant» section in the `tools` menu**, gated by `tools.assistant.access`, mirroring the
  custom-fields section, with two generated modules:
  - `assistant-usage-policy`: a monthly token limit per role (admin CRUD);
  - `assistant-usage`: tokens consumed per account and month (read-only list; written only by the
    assistant);
  - `assistant-conversation`: each question and answer with its quality signals (read-only list,
    gated by its own read permission `tools.assistantConversation.get`, separate from configuring
    the assistant, because the text can carry personal or business data).
- **Conversation retention.** Turns are deleted (real delete) after the days held in key-value
  `tools.assistant.conversationRetentionDays` (seeded 90) by a daily job in the existing scheduler.
  Conversation text never reaches the logs.
- **Quality evaluation.** The model declares the coverage of each answer (`ANSWERED`, `PARTIAL`,
  `NOT_FOUND`); each turn stores the sections sent and cited, tokens, the action offered and opened,
  the tour completed and the user's feedback (useful / not useful with a reason). The on-demand
  contract suite gains out-of-scope, false-refusal, retrieval, candidate-count and instruction
  ablation checks, so each failure maps to content, retrieval or harness. An LLM-as-judge over real
  conversations is deferred.
- **Retrieval over the split manual (T-338.4).** The manual now has common chapters, screen chapters
  and processes across screens. The compiler resolves each section's links, and the assistant adds
  the sections they point to, one hop and under the same permission filter, with the screen each
  section belongs to (D16).
- **Knowledge sources.** The manual stays the only source. Active business rules as a second source
  are deferred until phase A data asks for them; source code is rejected.
- **Token quota.** Limits are counted in tokens per calendar month. An account with several roles
  gets the highest limit among its roles' policies. A role with no policy sets no per-role limit;
  only the global cap applies to it. The global cap of D6 is now counted in tokens too. Every call
  records its consumed tokens, including a question the assistant declines as out of scope.
- **The model port reports usage.** The assistant's model port returns the input and output tokens
  of each call.
- **Topic restriction (D6 behavior, made explicit).** The assistant answers only from manual
  sections the user may read (ids in, forbidden ids dropped, no free-text context). Business
  concepts are in scope through the manual; business data is out of scope.
- **Guided actions (phase A).** Each screen declares its guided actions (route, kind, optional tour,
  label). The model only picks among declared action ids; the backend validates the choice and drops
  any action whose screen the user may not open. Running an action navigates to the screen, opens
  its creation form and starts its tour. The assistant never submits or saves a form: the user
  confirms. No generator change.
- **Floating chat.** A floating, compact, non-modal widget mounted in the admin layout, collapsible
  to a launcher, with an empty state of example questions, the assistant's steps while it works and
  a jump-to-latest control. The manual search and reader stay in the existing help sheet. While a
  tour runs, the chat hides so it never covers a highlighted element.
- **Replaces** T-338's criterion «the model does not choose the tour» with the declared-action
  contract above.

Architectural artifacts (design.md D12): the per-BC «concepts» manual chapter and the guided-action
declaration file `blueprint/<bc>/manual/actions.yaml` are **consented**.

## Non-goals

- **Phase B (prefilling form fields from a guided action)** is out of this change. It moves to a
  future change, `add-guided-action-prefill`, created after phase A results with real users; design
  D9 records the measured facts it starts from. Its prefill contract in `packages/core-front` and
  the CLI templates (D12 (c)) is decided there.
- Querying business data; streaming answers; restoring a conversation in the chat after a reload.

## Capabilities

### New Capabilities

- `tools-assistant-usage-policies`: the permission, the «Assistant» section, role usage policies,
  the usage ledger, the effective-limit rule and the global token cap.
- `tools-assistant-guided-actions`: declared guided actions, the model's choice among them, backend
  validation and permission filtering, navigation, form opening and tour start, and the never-submit
  guarantee.
- `tools-assistant-chat`: the floating non-modal chat widget, its root-level conversation state, its
  empty state, progress steps, scrolling and answer rating, and its coexistence with the help sheet
  and with guided tours.
- `tools-assistant-conversations`: the stored turns with their quality signals, their own read
  permission, the user's rating, the retention job and the no-text-in-logs guarantee.

### Modified Capabilities

- `user-manual-assistant`: the assistant belongs to `tools` and reads sections through the manual's
  read port; access needs a permission; the cap is counted in tokens; the port returns token usage;
  the quota is checked before the provider is called and every call records its tokens; the port
  returns the declared coverage; the contract suite separates the failure layers. (Delta over
  the spec introduced by `add-in-app-user-manual`, which archives first.)
## Open questions

None: Spartan 1.9.0 ships `trace` (design D7, measured).

## Business rules affected

- `BR-IAM-ROLE-004` — mantiene: the new permissions are granted to roles through the existing role
  writes, so nobody grants them without holding them.
- `BR-IAM-ACCOUNT-007` — mantiene: the assistant reads `dPermissions` and roles from the principal,
  recomputed at each token emission; a role change applies from the next token.
- `BR-IAM-ACCOUNT-009` — mantiene: usage is always recorded for the token's account; no client
  payload names the account.

### Nuevas

- BR-TOOLS-ASSISTANT-USAGE-POLICY en `tools/assistant-usage-policy` — El límite mensual de tokens de
  una cuenta es el mayor entre las políticas de sus roles; un rol sin política no impone límite
  propio y solo rige el tope global
- BR-TOOLS-ASSISTANT-USAGE en `tools/assistant-usage` — Toda llamada al proveedor consume y registra
  sus tokens, también la que se rechaza o queda fuera de alcance; alcanzado el límite de la cuenta o
  el tope global, no se llama al proveedor
- BR-TOOLS-ASSISTANT-USAGE en `tools/assistant-usage` — El asistente solo ofrece acciones declaradas por la pantalla, a
  pantallas que la cuenta puede abrir, y nunca envía ni guarda un formulario
- BR-TOOLS-ASSISTANT-CONVERSATION en `tools/assistant-conversation` — Los turnos del asistente se
  borran de forma definitiva al superar los días de retención configurados; sin valor configurado no
  se borra ninguno, y leerlos exige un permiso propio, distinto del de configurar el asistente

## Harness rules applicable

- `HR-PORTS-001` — COMPLY: the scaffold manual module exposes a read abstraction that `tools`
  consumes; no `tools` or `iam` type enters `@aurora`, and the scaffold binds no assistant.
- `HR-BRIDGES-003` — COMPLY: `tools` reads its own key-value directly; the policy → `iam/role`
  foreign key is a YAML-declared E4 relation, valid only while `iam` is always installed with
  `tools` (design D11); any behavioral `tools` → `iam` dependency goes through `@bridges/`.
- `HR-CODEGEN-001` — COMPLY: the three modules are generated from `blueprint/tools/*.aurora.yaml`;
  hand-written logic (atomic increment, ask handler, retention job, the section in
  `tools.navigation.ts`) edits generated files in place and reconciles through `.origin`.
- `HR-MODULES-001` — COMPLY: no parallel module; the ask operation is an `additionalApis` entry of
  `assistant-usage`, registered by the generated `tools` module.
- `HR-FLOWS-001` — COMPLY: one handler for the ask operation, shared by its transports.
- `HR-PERSISTENCE-001` — COMPLY: policy updates use the generated `Obj.diffAtomic` delta; the ledger
  increment is one atomic upsert, not a read-modify-write.
- `HR-ACL-001` — COMPLY: adapters consume the canonical `@api/graphql` types with no double cast.
- `HR-BARRELS-002` — COMPLY: new ports and adapters are exported from their barrels; provider
  submodules keep their own barrel, never re-exported by the BC core.
- `HR-BARRELS-005` — COMPLY: new code imports through barrels.
- `HR-ARTIFACTS-001` — COMPLY: compiled action declarations are build output; the packager mirror is
  regenerated, never hand-edited.

## Impact

- **Backend `tools`:** three new modules with their migration; a daily retention job on the
  existing `@nestjs/schedule` registration; the ask handler and status query as
  `additionalApis` of `assistant-usage`; the model port and one provider submodule
  (`@app/tools/<provider>/`) bound in a new composition point `@config/tools-assistant/`; seed with
  the permissions (`tools.assistant.access`, `tools.assistant.ask`) and the key-value keys. First
  dependency of `tools` on `iam`: the policy's foreign key to `iam/role` (declarative, E4) and its
  generated role select in the frontend. The standalone `Tools` package now requires Identity
  (design D11): an application without `iam` that used `tools` through the guard's anonymous mode is
  no longer supported.
- **Backend scaffold:** `@aurora/modules/manual` exports a section reader (sections and action
  declarations by id, permission-filtered). No assistant code in the scaffold.
- **Frontend:** the «Assistant» section and three generated screens in `tools`; the chat widget, its
  root service and the guided-action runner in the `tools` frontend domain; the admin layout mounts
  the chat; new Spartan helm components (`message`, `message-scroller`, `bubble`, `trace`).
- **Manual compile:** reads `blueprint/<bc>/manual/actions.yaml`; the manual skill gains the concepts
  chapter and the actions file.
- **Not touched:** `packages/core-front` and the CLI `.eta` form templates (phase B is a future
  change).
- **Harness:** the `catalyst-tools` skill gains a sixth capability; `REGISTRY.md` is regenerated.
- **Configuration:** key-value keys `tools.assistant.isEnabled`, `tools.assistant.monthlyTokenCap`,
  `tools.assistant.conversationRetentionDays`; the provider credential in the environment variable
  `ANTHROPIC_API_KEY`.
- **Data:** the question, the allowed sections and the allowed action declarations go to the
  configured provider only when the switch is on and the quota allows it. The question and answer
  text is stored in `tools` until the retention period ends.
