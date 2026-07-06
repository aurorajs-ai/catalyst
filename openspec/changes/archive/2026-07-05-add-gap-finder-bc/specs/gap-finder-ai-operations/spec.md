# Spec: gap-finder-ai-operations

Operación de IA y registro de fuentes del BC `gap-finder` (PRD §2.4 FR-27..30, §2.6 FR-35..36, §4.4 y §4.6). Fase 1 crea el modelo de datos; el puerto LlmProvider, el middleware de presupuesto y los adaptadores llegan en la Fase 4.

## ADDED Requirements

### Requirement: AI usage accounting is append-only
The system SHALL provide a `GapFinderAiUsage` aggregate recording calledAt, provider, model, task, input/output/cached token counts, costUsd, optional studyRunId FK and promptVersion (FR-28), without bulk update/upsert operations (an accounting log is never edited; append-only as data convention, design D6).

#### Scenario: Record a call with its cost
- **WHEN** an ai-usage row is created for provider ANTHROPIC and task `narrative` with token counts and cost
- **THEN** it persists linked to its study run and is aggregable by provider/model/task via the generated paginate query

### Requirement: AI price list is versioned by validity date
The system SHALL provide a `GapFinderAiPrice` aggregate with provider, model, input/output/cached price per million tokens and validFrom date, so historical costs remain computable when providers change prices (tarifario versionado, FR-28).

#### Scenario: New price coexists with the old one
- **WHEN** a new price row is created for an existing provider/model with a later validFrom
- **THEN** both rows persist and the applicable price is resolvable by date

### Requirement: AI task configuration maps tasks to providers
The system SHALL provide a `GapFinderAiTaskConfig` aggregate with unique task name (varchar; the task catalog stays open until Fase 4), provider, model, params json and fallback json, editable without redeploy (FR-27: cambiar el proveedor de una tarea = editar una fila).

#### Scenario: Task name is unique
- **WHEN** a second config is created with an existing task name
- **THEN** the database rejects it by the unique index

### Requirement: Source registry tracks adapter health
The system SHALL provide a `GapFinderSourceRegistry` aggregate with unique source code, capabilities json, isActive flag, lastHealthcheck and health enum (HEALTHY, DEGRADED, DOWN, UNKNOWN) (FR-36; healthcheck execution is a later phase).

#### Scenario: Register a source with capabilities
- **WHEN** a source-registry row is created for `fmp` with its capability list
- **THEN** it persists with health UNKNOWN until a healthcheck updates it

### Requirement: Ingestion quarantine captures rejected data noisily
The system SHALL provide a `GapFinderIngestionQuarantine` aggregate with source, payload json, ruleViolated and isResolved flag (gap G3, NFR-06), so corrupt data never enters silently and every quarantined row is reviewable from the generated list screen.

#### Scenario: Quarantined payload is reviewable
- **WHEN** an ingestion-quarantine row is created with the offending payload and the violated rule
- **THEN** it appears in the generated list filtered by isResolved = false
