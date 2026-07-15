# llm-provider-port Specification

## Purpose
TBD - created by archiving change add-gap-finder-ai-layer. Update Purpose after archive.

## Requirements

### Requirement: LlmProvider port with PRD-normative shape

The system SHALL expose an `LlmProvider` port (token `GAP_FINDER_LLM_PROVIDER`, a co-located `Symbol` mirroring the `sources/infrastructure/ports/` convention) with the PRD §4.6 shape: `readonly id`, `readonly capabilities { jsonMode, webSearch, promptCache, batch }`, `complete(req: LlmRequest): Promise<LlmResponse>`, and `completeJson<T>(req: LlmRequest, schema: ZodSchema<T>): Promise<LlmJsonResponse<T>>`. The port MUST be the only LLM surface consumers inject; no consumer may inject a concrete SDK transport.

#### Scenario: Consumer injects the port, never a transport

- **WHEN** an application service needs an LLM call
- **THEN** it injects `GAP_FINDER_LLM_PROVIDER` and calls `complete` / `completeJson`, and never imports `@anthropic-ai/sdk`, `openai`, or a concrete transport class

#### Scenario: completeJson validates the payload with the zod schema

- **WHEN** `completeJson(req, schema)` receives the model's text output
- **THEN** it parses the text and validates it against `schema`, returning `data: T` on success and throwing `LlmInvalidJsonError` when validation fails

### Requirement: Task-oriented request decouples callers from provider and model

The `LlmRequest` SHALL be task-oriented — it carries `task` (the `ai_task_config` key), `system?`, `messages`, `promptVersion`, `studyRunId?`, `maxOutputTokens?`, and `temperature?` — and MUST NOT carry a provider id or model name. Provider and model resolution happens above the transport, from `ai_task_config`, so callers stay decoupled from which provider runs a task.

#### Scenario: Caller specifies a task, not a model

- **WHEN** the peer-curation service builds its request
- **THEN** it sets `req.task = '<peer-curation task key>'` and the content, and never names a provider or model — those come from `ai_task_config`

### Requirement: SDK adapters isolated behind an internal transport port

The Anthropic and OpenAI SDKs SHALL be confined to their own submodules under `ai/infrastructure/adapters/{anthropic,openai}/`, each implementing an internal `LlmTransport` port (providerId, capabilities, `invoke(resolvedReq)`). The BC core barrels (`ai/index.ts`, `ai/domain/index.ts`) MUST NEVER re-export those submodules, so importing a core barrel never pulls a provider SDK into the module graph.

#### Scenario: Core barrel import does not pull an SDK

- **WHEN** a test mocks `@anthropic-ai/sdk` and `openai` to throw on require, then requires the `ai/` core barrel
- **THEN** the require does not throw, proving neither SDK is reachable through the core barrels

#### Scenario: Transport maps SDK usage and typed errors

- **WHEN** a transport calls its SDK and the SDK returns a response or errors
- **THEN** it returns `{ text, usage, model, stopReason? }` on success, and translates transport failures into typed `LlmDownError` / `LlmRateLimitedError` (never a raw SDK error leaking to callers)

### Requirement: Both providers registered live and selected per task

Both provider transports SHALL be registered simultaneously (multi-provider token `GAP_FINDER_LLM_TRANSPORT`, `multi: true`, spread into the MANUALLY-MAINTAINED block of `gap-finder.module.ts` like `FmpProviders`/`FredProviders`), and the middleware MUST select the transport per call by matching `ai_task_config.provider` against `transport.providerId`. Provider choice is data-driven per task, NOT a per-project single-provider composition point.

#### Scenario: Task config selects the provider

- **WHEN** `ai_task_config` for a task names provider `openai`
- **THEN** the middleware dispatches that task's call to the OpenAI transport, while a task naming `anthropic` dispatches to the Anthropic transport — both live in the same running app

#### Scenario: Fallback on a typed provider failure

- **WHEN** the primary transport throws `LlmDownError` / `LlmRateLimitedError` and `ai_task_config.fallback` (`{provider, model, params?}`) is present
- **THEN** the middleware retries once with the fallback provider/model; if there is no fallback, or the fallback also fails, it propagates the typed error

### Requirement: Adapters read API keys inertly and never crash boot

Each transport SHALL read its API key via `ConfigService.get('ANTHROPIC_API_KEY' | 'OPENAI_API_KEY', '')` (the FMP/FRED inert pattern) and MUST NOT throw at construction when the key is absent; a call made without a configured key fails with a typed `LlmDownError`, never a boot crash.

#### Scenario: Missing key does not break boot

- **WHEN** the app boots without `ANTHROPIC_API_KEY` set
- **THEN** the Anthropic transport constructs without throwing, and only a call attempted through it fails with `LlmDownError`
