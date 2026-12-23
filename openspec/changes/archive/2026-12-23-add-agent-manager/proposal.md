# Proposal

## Why

Every change of a prompt, a model or an effort level of an AI agent needs a code change and a
deploy. Two versions of an agent cannot be compared with a shared method, and the assistant does not
record which prompt produced an answer. The owner wants agents to be managed from Aurora, not from
code. Backlog task: T-472.

## What Changes

- **Agent manager in the `tools` bounded context.** An agent has major versions (one input and
  output shape each) and minor versions (its content). A minor version holds the system prompt, the
  user-message template, the provider, the model, the effort, the maximum number of tokens and the
  output field descriptions. An agent is an atomic unit: it has no variants.
- **`.agent` file.** An agent called from code is born in `blueprint/<bc>/agents/<agent>.agent`
  (YAML). The file declares its code, major version, input and output shape, comparators and initial
  content.
- **Types from the file.** `catalyst generate back agent` validates the file and emits the
  TypeScript input and output types and the definition the backend registers.
- **Boot loader.** It registers new major versions and seeds their first minor version. It fails the
  boot when the shape of a registered major version changed. It never overwrites content edited in
  Aurora.
- **Lifecycle.** `DRAFT`, `ACTIVE`, `RETIRED`, with one active minor version per major version.
  Activation has its own permission and an append-only record. A rollback activates an older
  version. A consumer can pin a version.
- **Shared ports.** One port runs any agent (single call, streaming, deferred batch). One provider
  port has several adapters active at the same time; the version names the provider. The first
  delivery has `anthropic` and `openai-compatible`.
- **One schema per major version**, sent to the provider and used by ajv to validate the answer.
- **Agent state.** Each agent shows `READY` or `ERROR` with the cause. Aurora checks the credential
  and the model after each boot, after each activation and on request, without spending tokens. It
  also shows the retirement date of the model.
- **Run record.** Each run stores its version, input values, output, tokens and errors. A field
  marked as not stored is never written, and such a run cannot become a test case.
- **Use panel.** The detail of each agent shows runs, failures, duration and tokens per version and
  period.
- **Monthly limit.** Each agent can have an optional monthly token limit, changed in Aurora without
  a version or a deploy. A reached limit refuses the run before the provider is called.
- **Corrections.** The consumer sends the final values. Aurora compares them field by field, and a
  person classifies each difference as an agent error or discards it. Agent errors become test
  cases.
- **Test cases from conversations.** The assistant module lets a person turn a conversation turn
  into a test case. That logic belongs to the assistant; the agent manager only offers the port that
  creates a case.
- **Common battery.** It runs the candidate and the active version at the same time over the same
  prepared inputs, with 1, 3 or 5 repetitions, and compares them field by field. A regression above
  the threshold does not block the activation: it demands a written reason.
- **Export and import** of a version as a readable `.agent` file. An existing version is never
  overwritten.
- **First consumers migrated**: invoice step 1, invoice step 2 and the assistant. Step 2 becomes two
  agents, `invoice-fields` and `invoice-review`; each invoice still needs one call.
- **Skill `catalyst-agent`**, written after the four agents are migrated: when an agent is needed,
  how to write its file, when to raise the major version and what to review. The generator checks
  the shape.
- **BREAKING**: the key-values `tools.assistant.model`,
  `businessPartnerPortal.extractionStepOne.model` and
  `businessPartnerPortal.extractionStepTwo.model` are removed. A migration keeps the configured
  model.
- **BREAKING**: the key-value `tools.assistant.monthlyTokenCap` is removed. A migration copies its
  value to the monthly limit of the assistant agent. The limit per role stays.
- **BREAKING**: the assistant model binding in `@config/tools-assistant` is replaced by the provider
  list and the provider of the active version.
- **BREAKING**: a missing `ANTHROPIC_API_KEY` no longer fails the boot of the portal. The
  application boots, the agent shows `ERROR` with the cause, and its runs fail with an error that
  names the variable.

**Deferred, each to its own change:** agents as rules-engine actions (they need a two-phase design:
enqueue in the transaction, run after the commit), agents born entirely in Aurora, custom fields as
rule conditions, other providers, and PDF input through the OpenAI-compatible adapter.

The seven new architectural artifacts (modules, `.agent` file, loader, type generation, shared
ports, the HR-ACL-001 replacement and the skill) have the explicit consent of the owner, given on
2026-12-22.

## Capabilities

### New Capabilities

- `agent-definition-file`: the `.agent` format, its validation, the generated types and the boot
  loader.
- `tools-agent-versions`: agents, major and minor versions, lifecycle, activation, deletion, export
  and import.
- `tools-agent-execution`: the run port, version resolution, providers, answer validation and the
  run record.
- `tools-agent-battery`: final values, comparators, correction review, test cases and version
  comparison.
- `business-partner-portal-invoice-agents`: the three invoice agents and what the portal sends and
  stores.

### Modified Capabilities

- `business-partner-portal-purchase-invoice-extraction-step-two`: the adapter runs agents, the
  credential is read on each call, and the model no longer comes from key-value.
- `user-manual-assistant`: the active version of the assistant agent chooses the provider and the
  prompt.
- `tools-assistant-usage-policies`: the monthly limit of the agent replaces the global cap.
- `tools-assistant-voice`: the refusal code of the global cap becomes the code of the agent limit.

## Processes affected

- `tools.improve-agent-version` — added: a person edits a draft, runs the battery and activates it.
- `tools.review-agent-corrections` — added: a person classifies the differences and creates test
  cases.

## Business rules affected

- `BR-BPP-SUPPLIER-DOCUMENT-026` — deroga: the step 1 model comes from the active agent version, not
  from key-value. The rest of the rule passes to its replacement.
- `BR-BPP-PURCHASE-INVOICE-HEADER-069` — extiende: a reading records the agent, its version and its
  run.
- `BR-BPP-PURCHASE-INVOICE-HEADER-080` — extiende: the two request shapes become two agents; still
  one call.
- `BR-BPP-PURCHASE-INVOICE-HEADER-090` — extiende: deleting an invoice also erases the content of
  its agent runs and deletes the corrections and test cases made from them.
- `BR-BPP-PURCHASE-INVOICE-HEADER-017`, `-083`, `-086` — mantiene.
- `BR-BPP-PURCHASE-INVOICE-HEADER-068` — mantiene: the extra fields of an ENCRYPTED definition stay
  out of the snapshot, now those of position definitions too.
- `BR-BPP-SUPPLIER-DOCUMENT-028` — mantiene: a reached limit or a missing credential is an error
  without retries.
- `BR-BPP-SUPPLIER-DOCUMENT-031`, `-032`, `-034`, `-035`, `-036`, `-038`, `-041`, `-044` — mantiene.
  No conflict: they describe the content Aurora ships, now in the `.agent` file, and the code that
  checks the answer does not change. A project that edits a prompt in Aurora owns that edit.
- `BR-BPP-PARTNER-EXTRACTION-FIELD-001` — mantiene: the effective profile is an input value of the
  agent.
- `BR-TOOLS-ASSISTANT-USAGE-001` — deroga: the limit of the agent replaces the global cap. The rest
  of the rule passes to its replacement.
- `BR-TOOLS-ASSISTANT-USAGE-POLICY-001` — deroga: an account without a policy depends on the limit
  of the agent and not on the global cap. The rest of the rule passes to its replacement.
- `BR-TOOLS-ASSISTANT-USAGE-003`, `-006` and `BR-TOOLS-ASSISTANT-CONVERSATION-001` — mantiene: the
  assistant agent marks its questions, screen data and answer text as not stored.

### Nuevas

- BR-TOOLS-AGENT en `tools/agent` — Un cambio de forma exige una versión mayor nueva; el arranque
  falla si cambia una registrada
- en `tools/agent` — Se ejecuta la versión menor activa de la versión mayor que espera el código,
  salvo versión fijada
- en `tools/agent` — Una versión activada es inmutable y nunca se borra; solo se borra un borrador
  que nunca estuvo activo
- en `tools/agent` — Activar sin una batería superada frente a la versión activa exige un motivo
  escrito
- en `tools/agent` — Importar una versión que ya existe se rechaza
- en `tools/agent` — Un campo marcado como no guardable no se escribe y su ejecución no puede ser un
  caso
- en `tools/agent` — Una corrección solo entra en la batería cuando una persona la marca como fallo
  del agente
- en `tools/agent` — Un agente que alcanza su límite mensual de tokens no llama al proveedor; las
  baterías no cuentan
- BR-TOOLS-ASSISTANT-USAGE en `tools/assistant-usage` — Toda llamada consume los tokens que reporta;
  alcanzar el límite de la cuenta o el del agente rechaza la pregunta antes del proveedor
- BR-TOOLS-ASSISTANT-USAGE-POLICY en `tools/assistant-usage-policy` — El límite mensual de una
  cuenta es el mayor entre las políticas de sus roles; sin política solo rige el límite del agente

## Harness rules applicable

- HR-ACL-001 — DEROGATE: replaced by a new rule with the same prohibition that also admits ajv as a
  real runtime validator. Approved by the owner through the Architectural Artifact Gate.
- HR-BRIDGES-004 — COMPLY: consumers use a port in `@bridges/tools/agent/`; no bounded context
  imports `tools`.
- HR-BARRELS-002 — COMPLY: the module barrel exposes contracts and the adapters use their own
  sub-barrel.
- HR-BARRELS-005 — COMPLY: imports use public barrels.
- HR-PORTS-001 — COMPLY: the core depends on the provider port; adapters are bound in
  `@config/tools-agent/`.
- HR-CODEGEN-001 — COMPLY: the modules are generated from YAML and reconciled through `.origin`.
- HR-MODULES-001 — COMPLY: hand-written operations extend the generated modules.
- HR-FLOWS-001 — COMPLY: each hand-written flow has one composite handler and its barrel.
- HR-PERSISTENCE-001 — COMPLY: draft updates use the generated services and their atomic delta.
- HR-ARTIFACTS-001 — COMPLY: the packager mirror keeps its existing drift gate.

## Impact

- **Backend**: new modules and runner in `@app/tools`, ports in `@bridges/tools/agent`, provider
  list in `@config/tools-agent`. The Anthropic code of `business-partner-portal` and its SDK import
  are removed.
- **Frontend**: agent list and detail, version editor, battery comparison and correction review
  screens.
- **CLI**: a new `agent` element in `catalyst generate`; the packager ships the `.agent` files.
- **Dependencies**: `ajv` and `yaml` become backend dependencies. `handlebars` is already one.
- **Data**: new tables with customer data in runs and cases. New permissions, granted by hand to
  roles.
- **Installed projects**: run the migration after the first boot. A project that binds the assistant
  to a local model must create and activate a version with the `openai-compatible` provider.
