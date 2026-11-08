# Skill Registry — Aurora Catalyst

A navigable catalog of the project's skills, organized by **scope** (physical location) and within
each scope by **type**. Each `SKILL.md` is the source of truth — this file is only the index.

**Sync rule**: after creating, editing, or deleting any skill, regenerate this file so it reflects
the real state.

## How to use this registry

1. Detect the **scope** of your task (monorepo, frontend, backend) — usually the first thing you
   know
2. Go to the matching section and locate the applicable skill type
3. Read the `SKILL.md` BEFORE writing code
4. Multiple skills may apply at once — read them all and combine their rules

---

## Monorepo (`.claude/skills/`)

Apply to the whole project, stack-agnostic.

### Aurora Domain

| Skill                     | Trigger                                                                                                                                                                                                                                                                                                                                                                                        | Path                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| `catalyst-business-rules-guard`     | Adding, modifying, or derogating business rules; rule cited or asked about by `BR-<BC>-<AGGREGATE>-<NNN>`; about to touch code of an aggregate with active rules; any `/business-rules:*` command run                                                                                                                                                                                        | `.claude/skills/catalyst-business-rules-guard/SKILL.md`     |
| `catalyst-cli`             | Running `catalyst …` commands, regenerating a module, reconciling `.origin` files, adding or upgrading a package (`catalyst add`/`upgrade`), wiring custom code into generated composition files, deciding whether a change belongs in YAML or in code                                                                                                                                         | `.claude/skills/catalyst-cli/SKILL.md`             |
| `catalyst-harness-rules-guard`      | An HR rule cited or asked about by `HR-<TOPIC>-<NNN>`; about to touch paths governed by an active harness rule; during `/opsx:propose` (declaring `## Harness rules applicable`); files under `cliter/harness-rules/`                                                                                                                                                                          | `.claude/skills/catalyst-harness-rules-guard/SKILL.md`      |
| `catalyst-langs`           | Idiomas, lang, i18n de datos, traducciones, `CommonLang`, `environment.lang`, `coreGetLangs`, selector/switcher de idioma, swap de adaptador de idiomas; el mecanismo puerto + dos adaptadores (JSON/tabla), el composition point `@config/lang`, y la separación panel-vs-datos | `.claude/skills/catalyst-langs/SKILL.md`           |
| `catalyst-processes-guard`          | Adding, changing or retiring a business process («proceso»); opening or editing `cliter/<bc>/processes.yaml`; judging whether a diff changes a process; the process-review criterion of a `bc:<bc>` task; a `## Processes affected` proposal section; any `/processes:*` command | `.claude/skills/catalyst-processes-guard/SKILL.md`          |
| `catalyst-query-dsl`       | Composing/reading ANY `QueryStatement` (`where`/`relations`/`order`/`aggregation`/`limit`/`offset`); a GraphQL `query`/`constraint` arg; importing `WHERE_OPERATOR`/`LOGICAL_OPERATOR` from `@aurorajs.dev/core-back` or `@aurora/query-dsl`; filtering/sorting/paginating on EITHER stack — even if "DSL"/"QueryStatement" never appear. NOT frontend wiring (→ `catalyst-data-layer`), backend Drizzle/`FieldSchema` internals (→ `catalyst-field-schema`), or YAML authoring (→ `catalyst-schema`) | `.claude/skills/catalyst-query-dsl/SKILL.md`       |
| `catalyst-report-creator`  | Any natural-language reporting need ("quiero un reporte de X agrupado por Y, con la media de Z"), report/informe/KPI-table requests, or mentions of `ReportCube`, `definitionKey`, `selection`, `systemReports`, `ReportEngineModule.forFeature`, files under `report-engine/` or `shared/cubes/`. Four-level triage + gap-closing interview before writing code. NOT for dashboard widgets (`catalyst-widget-creator`) | `.claude/skills/catalyst-report-creator/SKILL.md`  |
| `catalyst-schema`          | Analyzing or editing `*.aurora.yaml` files, validating naming, descriptions, and DDD semantics                                                                                                                                                                                                                                                                                                 | `.claude/skills/catalyst-schema/SKILL.md`          |
| `catalyst-user-manual`     | `/manual:reconcile-prd`, `/manual:write`; writing, reviewing or updating any file under `cliter/*/manual/` or `docs/manual/`; end-user manual, guided tour (`tours/*.yaml`, `data-tour`), guided actions (`actions.yaml`), help chapter, reconciling a PRD with what was built | `.claude/skills/catalyst-user-manual/SKILL.md` |

### Code Quality

| Skill          | Trigger                                                                                                    | Path                                    |
| -------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| `judgment-day` | judgment day, dual review, adversarial review, juzgar. Run blind judges, verify every severe finding against the code, fix, then re-judge the fixed hunks | `.claude/skills/judgment-day/SKILL.md`  |
| `typescript`   | Implementing or refactoring TS in `.ts`/`.tsx` (types, interfaces, generics, type guards, removing `any`)  | `.claude/skills/typescript/SKILL.md`    |

### Workflow — OpenSpec SDD

| Skill                     | Trigger                                                            | Path                                              |
| ------------------------- | ------------------------------------------------------------------ | -------------------------------------------------- |
| `openspec-apply-change`   | Implement the tasks of an existing change                          | `.claude/skills/openspec-apply-change/SKILL.md`   |
| `openspec-archive-change` | Finalize and archive a change after implementation                 | `.claude/skills/openspec-archive-change/SKILL.md` |
| `openspec-explore`        | Think through an idea or investigate before committing to a change | `.claude/skills/openspec-explore/SKILL.md`        |
| `openspec-propose`        | Create a new change proposal with all artifacts in one step        | `.claude/skills/openspec-propose/SKILL.md`        |
| `openspec-sync-specs`     | Sync delta specs from a change into main specs without archiving   | `.claude/skills/openspec-sync-specs/SKILL.md`     |

### Workflow — Task Dispatch

| Skill              | Trigger                                                                                                                                                                                                                                                        | Path                                          |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `catalyst-backlog` | Creating a task for a Medium/Complex request, queueing or releasing a task, planning a PRD, archiving a document under `.backlog/docs/`, writing the «Registro de ejecución» block when a task moves to `Done`, or ANY mention of backlog, Queued, Blocked, dispatcher, encolar, PRD, subtarea, milestone, `--depends-on`, grafo, `board:graph`, supervisada, headless, `tier:`, `lane:` or `mode:` | `.claude/skills/catalyst-backlog/SKILL.md`    |

### Meta

| Skill                             | Trigger                                                                                                                                                                                                                                              | Path                                                      |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| `catalyst-delegation`               | BEFORE the FIRST Agent/Task call of every session; again after compaction or whenever a sub-agent report returns a `fallback-*` or missing contract field. Applies to ALL code-touching delegations, including SDD phases (`/opsx:explore`, `/opsx:apply`) and ad-hoc reviews | `.claude/skills/catalyst-delegation/SKILL.md`               |
| `catalyst-skill-creator`           | Create new skills following the Agent Skills spec, document AI patterns                                                                                                                                                                              | `.claude/skills/catalyst-skill-creator/SKILL.md`            |
| `catalyst-update-skill-registry`   | Regenerate this `REGISTRY.md` after creating/editing/deleting/renaming any skill                                                                                                                                                                     | `.claude/skills/catalyst-update-skill-registry/SKILL.md`    |

---

## Frontend (`frontend/.claude/skills/`)

Angular-specific.

### UI & Components

| Skill                               | Trigger                                                                                                                                                                                                                     | Path                                                                 |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `catalyst-component-catalog`        | **Consume** `@aurora/components`: compose UI, generate screens, pick between existing components by reading `*.stories.ts`. Consuming, not authoring.                                                                                  | `frontend/.claude/skills/catalyst-component-catalog/SKILL.md`        |
| `catalyst-component-story-composer` | **Author** stories for `@aurora/components`: add a new component, update a stale story, batch-document. Three-phase procedure (extract facts from `.ts` → demand intent from dev → write + `tsc --noEmit`). Authoring, not consuming. | `frontend/.claude/skills/catalyst-component-story-composer/SKILL.md` |
| `catalyst-data-table-management`    | Define columns, render cells, reactive translations, table infrastructure (TanStack + Spartan)                                                                                                                              | `frontend/.claude/skills/catalyst-data-table-management/SKILL.md`    |
| `catalyst-form-composer-auditor`    | Compose or audit `*-detail.component.ts` / `*-form.component.ts` components (COMPOSE or AUDIT mode)                                                                                                                         | `frontend/.claude/skills/catalyst-form-composer-auditor/SKILL.md`    |
| `catalyst-widget-creator`           | Publish a dashboard widget: two-path gate (declarative archetype vs bespoke), `defineStatWidget`/`defineChartWidget`/`defineTableWidget`, `WidgetDataSource`, `provideWidget`, CDN icons, i18n in `dashboard` scope, or declare a per-instance `AuroraWidgetConfigContract` (version, validateConfig, editor, reconfigure). NOT for styling the dashboard grid, tile chrome, spacing, or visual density (`layout-design-system`)         | `frontend/.claude/skills/catalyst-widget-creator/SKILL.md`           |
| `spartan` | Add, compose, fix, debug, or style Spartan UI (Brain/Helm); `@spartan-ng/brain`, `@spartan-ng/helm`, the `@spartan-ng/cli` generators, a `components.json` file, or "spartan init" / "add a spartan component" | `frontend/.claude/skills/spartan/SKILL.md` |

### Data Access

| Skill                 | Trigger                                                                                                                                                     | Path                                                   |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `catalyst-data-layer` | Wire components / resolvers / ad-hoc code to `@aurora/modules/graphql` (fetchers vs composables, query/mutate, resolver pattern, `pickModel`, escape hatch) | `frontend/.claude/skills/catalyst-data-layer/SKILL.md` |

### Layout & Design

| Skill                  | Trigger                                                                            | Path                                                    |
| ---------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `layout-design-system` | Review layout, adjust spacing, density, visual hierarchy, compose dashboards/forms. NOT for authoring or registering a NEW dashboard widget (`catalyst-widget-creator`) | `frontend/.claude/skills/layout-design-system/SKILL.md` |

### i18n

| Skill            | Trigger                                                                          | Path                                              |
| ---------------- | -------------------------------------------------------------------------------- | ------------------------------------------------- |
| `transloco-i18n` | Add translations, create i18n files, configure scope, debug missing translations | `frontend/.claude/skills/transloco-i18n/SKILL.md` |

### Structure & Review

Skills marked with `*` also exist in `backend/.claude/skills/`. When modifying one version, evaluate
whether the change applies to the other.

| Skill                           | Trigger                                                                                    | Path                                                          |
| ------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| `catalyst-project-structure` \* | Navigate the frontend codebase, "where is X", plan where to place new files. Covers the FOUR layers (`app/`, `domains/`, `@aurora/`, `libs/ui/`), the real per-module file inventory with counts (`columns.ts`, `list-config.ts`, `detail-config.ts`, `derive.ts`, `page.ts`, `fetcher.ts` — `service.ts` is the exception at 5 files), and the codegen boundary: 905 of 1220 files under `apps/` are generated, and the three integration points (`admin/routes.ts`, `navigation-data.ts`, `sidebar/nav-main.ts`) are PATCHED IN PLACE by the CLI — a patched file carries no `@aurora-catalyst-generated` header, so its absence never means "hand-written" | `frontend/.claude/skills/catalyst-project-structure/SKILL.md` |
| `catalyst-review-module` \*     | Coherence review of a complete frontend module (tree, naming, alignment with other skills) | `frontend/.claude/skills/catalyst-review-module/SKILL.md`     |

---

## Backend (`backend/.claude/skills/`)

NestJS-specific.

### Architecture

| Skill                                  | Trigger                                                                                                                                                                                                                                                                                                                                  | Path                                                                   |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `catalyst-cross-bounded-context-ports` | Cross-BC dependency (consumer BC needs to read/write data from supplier BC). Canonical Hexagonal pattern: port in consumer side, adapter in supplier side, bridge in composition root. Trigger words: "cross-bc", "consume service from another BC", "imports OtherBcModule". Antipattern detection on `imports: [OtherBcModule]` or wholesale `exports: [...XServices]` in new code | `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` |
| `catalyst-provider-composition`        | "Provider composition by code": hand-wiring which ONE concrete implementation of a BC's OWN abstract port (Local/Azure/AWS-style) is bound per project, without the BC core knowing any concrete class. Covers the intra-BC provider submodule placement (HR-BRIDGES-002), the `@config/*.providers.ts` composition point (and its bare-`@config` import gotcha), the hand-wired-registration trade-off + swap recipe, the barrel-isolation invariant + regression test (now also guarding `@config`), the "available capability ≠ dead code" note for unwired providers, and the per-mailbox dispatcher case (several adapters served at once, chosen per call by a port-declared provider const map, `Record<…>` completeness check; worked example `@config/mailbox`). NOT cross-BC (→ `catalyst-cross-bounded-context-ports`), NOT consuming the storage-account ports from another BC (→ `catalyst-storage-account`) | `backend/.claude/skills/catalyst-provider-composition/SKILL.md` |

### Application Layer

| Skill                        | Trigger                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Path                                                         |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `catalyst-handler-composer`  | Fill in business logic inside CLI-generated handlers in `@app/*/application/*/` (CRUD archetypes + `additionalApis` scaffolds); wire `@EmitEvent` / `@ApplySchema` / `@Format`; decide handler-vs-service split. Step 0 routes CLI-territory through the CLI before any hand edit. ALSO covers hand-written COMPOSITE HANDLERS for protocol-flow endpoints (OAuth token, JWKS, webhooks): the dispatch lives in the handler, NEVER duplicated across transports. Antipattern detection on `if (grantType==='X') ... else if ...` repeated in controller AND resolver | `backend/.claude/skills/catalyst-handler-composer/SKILL.md`  |
| `catalyst-field-schema`      | Declarative data-access layer: `FieldSchema` + 21 type handlers, the three decorators `@ApplySchema` / `@Format` / `@Sanitize` with decision tree + `payloadIndex`, the `Obj.diffAtomic` / `Obj.diff` pair (persistence delta vs structural report, `HR-PERSISTENCE-001`), and the BACKEND application of the Aurora Query DSL (`queryStatement` vs `constraint` in handlers, Drizzle translation gotchas — unknown-relation crashes, per-BC relation declarations, the two-step read and its order/aggregation join constraints). The DSL language itself is taught by `catalyst-query-dsl` (monorepo root) — read that first. NOT YAML authoring (→ `catalyst-schema`), full-module audits (→ `catalyst-review-module`), or the DSL language reference (→ `catalyst-query-dsl`)                                       | `backend/.claude/skills/catalyst-field-schema/SKILL.md`      |
| `catalyst-nestjs-primitives` | Catalog + reuse-first gate for NestJS primitives: the 5 catalyst-authored items (`@Auth` composite, `AuthenticationJwtGuard`, `AuthorizationPermissionsGuard`, `@TenantConstraint`, `@TenantPolicy` — the last two reach consumers via the `@aurorajs.dev/core-back` specifier but live in `packages/core-back`, NOT upstream), upstream decorator catalog (`@Timezone`, `@Auditing`, `@CurrentAccount`, `@ContentLanguage`, `Permissions`), dual REST/GraphQL context via `Api.getRequestFromExecutionContext()`, `dPermissions.all` convention, tenant-scoping arguments/fail-closed/transport-boundary contract + the `hasTenant: true` module inventory, and last-resort templates | `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md` |
| `catalyst-backend-testing`   | Vitest testing conventions for catalyst backend: the decorator-fires-in-TestingModule gotcha (`@ApplySchema` / `@Format` / `@Sanitize` / `@EmitEvent` all run during `handler.main()` in tests), write/read handler and dual-context guard anchors on real converted suites, `vi.hoisted` / `importOriginal` module mocking, supertest REST+GraphQL patterns, and the `dPermissions.all` seed pattern for `@Auth`-protected endpoint tests | `backend/.claude/skills/catalyst-backend-testing/SKILL.md`   |

### Platform Tooling

| Skill            | Trigger                                                                                                                                                                                                                                                                                                                                          | Path                                          |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `catalyst-automation` | Adopting the two engines of the `automation` BC: the **state-machine** (a configurable lifecycle — states, transitions, authorized roles, append-only history — via `AUTOMATION_STATE_MACHINE_REGISTRAR`/`_TRANSITIONER`/`_READER` plus a `readOnly` state relation named by the machine's `field`; a machine is keyed by `entityType` + `field`, so one entity can hold several) and the **rules-engine** (client-edited rules authored as decision tables: typed fields with resolvers, actions with typed parameters and handlers, options resolvers and the options query, custom operators, optional `MOVE_TO_STATE` bound per field through `stateMachines` with `field:code` values, via `AUTOMATION_RULES_ENGINE_REGISTRAR`/`_EVALUATOR`; the save / reorder / delete APIs of a definition, its two permissions, two-level priority, single write door for rules, side-effect constraint; rule-by-rule semantics, savepoint failure isolation, catalog-in-tables). Measured traps (relations loaded only when asked, barrel cycles breaking Nest DI, `AppModule` DI probe, duplicate `entityType` + `field`, several rules-engine entities per BC with only one carrying `stateMachines`) and the fixture worked example. Fires on lifecycle / state machine / transitions / rules engine / reglas / decision tables / conditions / actions, `AUTOMATION_*` tokens, `automationSaveRulesEngineDefinition`, or paths under `@app/automation/`, `@bridges/automation/`, `cliter/automation/`. NOT the domain description (→ `cliter/automation/CONTEXT.md`), the generic cross-BC port pattern (→ `catalyst-cross-bounded-context-ports`) or `tools` capabilities (→ `catalyst-tools`) | `backend/.claude/skills/catalyst-automation/SKILL.md` |
| `catalyst-schema-migrations` | Two-stage drizzle-kit workflow: `generate` (offline, diffs `*.schema.ts` vs last `snapshot.json`, never the DB) + boot `migrate()` (`DrizzleMigrationsRunner`, gated by `DATABASE_MIGRATE_ON_BOOT`, matches by folder name vs `drizzle.__drizzle_migrations.name`). Covers `db:generate`/`db:migrate`/`db:check`/`db:query` (the last one being the read-only path to the LIVE Postgres catalog when the environment has no `psql`), generate-vs-migrate-vs-push, `DATABASE_MIGRATIONS_SCHEMA`/`_TABLE` + restricted-hosting gotcha, and verified failure modes (hand-edited `.sql` without snapshot regen, worktrees sharing dev DB, index-name collisions, CLI ships definitions not migrations). Fires on editing any `*.schema.ts`, running `drizzle-kit`/`db:*`, needing to read the live catalog or a row count from a headless session, a failing `schema-drift-check.yml`, or touching `drizzle-migrations.module.ts` — even if the user only says "I added a field to the schema". NOT ad-hoc ALTERs/data backfills via the `tools` BC (→ `catalyst-tools`) | `backend/.claude/skills/catalyst-schema-migrations/SKILL.md` |
| `catalyst-storage-account` | Consuming the `storage-account` BC from another BC: upload/delete through `STORAGE_ACCOUNT_FILE_MANAGER`, short-lived read URLs through `STORAGE_ACCOUNT_SIGNED_URL`, `visibility` public vs private (`STORAGE_ACCOUNT_VISIBILITY`), the `StorageAccountFileManagerFile` descriptor persisted as is in the aggregate JSON column (never a signed URL, which expires), signing at read time (worked example: `business-partner-portal/supplier-document` find-by-id), the serve-time CSP + nosniff protection consumers must not re-implement, and what stays the consumer's job (its own mimetype allowlist, server-side paths). Imports only from `@bridges/storage-account/...`. Fires on uploading, storing, serving or signing files, signed URL / URL firmada, shared access signature, subir fichero, `STORAGE_ACCOUNT_*` tokens — even if the BC is not named. NOT provider wiring Local vs Azure (→ `catalyst-provider-composition`) nor generic cross-BC mechanics (→ `catalyst-cross-bounded-context-ports`) | `backend/.claude/skills/catalyst-storage-account/SKILL.md` |
| `catalyst-tools` | Reusable capabilities of the `tools` BC: **key-value** (runtime app-wide config / feature flags / encrypted secrets via the `TOOLS_KEY_VALUE_CONFIG` port; bootstrap seeding of a BC's config keys via `TOOLS_KEY_VALUE_SEEDER`), **procedures** (lifecycle of Postgres FUNCTIONs/PROCEDUREs/TRIGGERs), **migrations** (DDL/DML schema evolution + rollback), **custom-fields** (runtime-defined fields on ANY consuming aggregate via `hasCustomFields: true` — generated write path, fail-closed validation, required-field resulting-state semantics, bulk rejection, EXISTS-based filtering, boot registration, the `TOOLS_CUSTOM_FIELD_VALUE_STORE` port to write/read values by key from another BC, and the `CustomFieldCatalogService` frontend port), **mailbox** (a catalog of e-mail addresses — Microsoft 365, Google, IMAP inbound; SMTP, Microsoft 365, Google outbound — with one encrypted secret per direction and a status per direction, referenced by id: `TOOLS_MAILBOX_INBOUND` resolves a connection the consumer reads with `MailboxReaderService`, `TOOLS_MAILBOX_SENDER` sends without the secret leaving `tools`; real FK + 409 `tools.error.mailboxInUse` on delete), **assistant** (per-role monthly token policies, the append-only `(accountId, period)` ledger written only by the atomic `increment`, the `ToolsAssistantQuotaService` check with `ALLOWED/DISABLED/GLOBAL_CAP/ACCOUNT_LIMIT` verdicts, the `tools.assistant.access`/`ask` permissions, the `tools.assistant.*` key-values, and the `ManualSectionReader` port over the manual). Fires whenever a design needs runtime config, seeding config keys at boot, a stored procedure, a schema/data migration, entity fields defined at runtime, a backend handler writing custom-field values of another BC's entity (e.g. after OCR), reading/sending e-mail through a configured mailbox, or bounding the tokens an account may spend on the help-center assistant (`tools.assistant.*`, `ToolsAssistantQuotaService`, `ManualSectionReader`) — even if the `tools` BC is not named. Excludes webhook (not implemented) and the `automation` BC engines (→ `catalyst-automation`) | `backend/.claude/skills/catalyst-tools/SKILL.md` |

### Structure & Review

Skills marked with `*` also exist in `frontend/.claude/skills/`. When modifying one version,
evaluate whether the change applies to the other.

| Skill                           | Trigger                                                                                   | Path                                                          |
| ------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------|
| `catalyst-project-structure` \* | Navigate the backend codebase, "where is X", plan where to place new files. Includes the **Hand-written protocol-flow endpoints** section (barrel-and-spread: a `<flow>/` dir with `controllers/` + `resolvers/` + `graphql/` subdirs + a barrel, spread into the generated `<bc>.module.ts`; NO dedicated `<flow>.module.ts`) and the **Auxiliary / helper functions — placement by scope** section (scope decision tree: one module/BC → `@app/<bc>[/<module>]/shared/functions/<bc>-<verb>-<noun>.function.ts`, cross-BC → upstream to `core-back`, back+front; mandatory two-barrel rule; pure helpers never under `@bridges/.../adapters/`) | `backend/.claude/skills/catalyst-project-structure/SKILL.md` |
| `catalyst-review-module` \*     | Coherence review of a complete backend module (tree, naming, alignment with other skills) | `backend/.claude/skills/catalyst-review-module/SKILL.md`     |

---

## CLI (`packages/cli/.claude/skills/`)

Generator-specific — `packages/cli/` changes on every path, interactive or dispatched; a dispatched
task that touches it gets its PR marked for human review (`HUMAN_REVIEW_PATHS` in
`scripts/backlog/guards.ts`; see root `CLAUDE.md`). Discovered lazily: these skills enter context
the first time a file under `packages/cli/` is read.

### Code Generation

| Skill              | Trigger                                                                                                                                                                                                                                                                | Path                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `eta-templating`   | Writing, editing, reviewing or debugging the `.eta` codegen templates under `packages/cli/src/templates/codegen/` (and its `partials/`): whitespace control, indentation, partial resolution. The authoring counterpart of `catalyst-cli`, which covers CONSUMING the CLI | `packages/cli/.claude/skills/eta-templating/SKILL.md`      |
