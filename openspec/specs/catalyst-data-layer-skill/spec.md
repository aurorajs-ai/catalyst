# catalyst-data-layer-skill

## Purpose

Defines the AI-facing skill that teaches how to wire components, router resolvers, and ad-hoc code to the `@aurora/modules/graphql/` data-access layer (fetchers + composables). Covers the skill's location, metadata, internal structure (discovery protocol), the five canonical patterns (list, detail, resolver, escape hatch, anti-patterns), the anchored real-code examples in `references/known-patterns.md`, and the registration points that make Claude Code auto-invoke it.

## Requirements

### Requirement: Skill exists with canonical metadata

A skill SHALL exist at `frontend/.claude/skills/catalyst-data-layer/SKILL.md` with YAML frontmatter including `name: catalyst-data-layer`, a `description` that names the trigger conditions (components consuming data, resolvers pre-loading data, writing GraphQL queries/mutations, debugging Apollo/signal mismatches), and the standard `license: MIT` plus `metadata.author: aurora` fields used by the other project skills.

#### Scenario: Skill frontmatter resolves

- **WHEN** the skill file is read by Claude Code's skill loader
- **THEN** the `name` resolves to `catalyst-data-layer`
- **AND** the `description` field includes explicit trigger phrases (component + data, resolver, query/mutate, GraphQL call)

### Requirement: Skill uses discovery protocol instead of manual catalog

The body of `SKILL.md` SHALL NOT hardcode the list of composables or fetchers. Instead, it MUST direct the AI to read `frontend/src/@aurora/composables/atoms/graphql/index.ts`, `frontend/src/@aurora/composables/presets/index.ts` and `frontend/src/@aurora/modules/graphql/fetchers/index.ts`, and to open the individual files of each export when it needs the signature. The conceptual hierarchy (fetchers vs composables) is described in prose; the concrete list is not copied.

#### Scenario: New composable or fetcher added

- **WHEN** a new composable or fetcher is added to the project
- **THEN** `SKILL.md` continues to be correct without modification
- **AND** the discovery protocol in `SKILL.md` naturally picks it up the next time an AI follows the skill

#### Scenario: AI asked "how do I list items"

- **WHEN** an AI reads `SKILL.md` to answer "how do I wire a list"
- **THEN** the skill directs it to read the composables index, identify `useGraphqlList`, and open the file for the exact signature
- **AND** the skill does not duplicate the signature inline

### Requirement: Five patterns are covered with clear boundaries

The skill MUST document five patterns as distinct sections of `SKILL.md`, each with a named use case and a reference to the anchored example in `references/known-patterns.md`:

1. **List pattern** — component consuming `useGraphqlList` with a `LIST_CONFIG`, `useDataTable`, and the `buildSearchWhere / buildFilterWhere / buildSortOrder` helpers (referencing `catalyst-data-table-management` for the builders' own documentation).
2. **Detail pattern** — component consuming `useGraphqlDetail` with a `DETAIL_CONFIG`, `pickModel` to map the resolver-loaded item into the form shape, and a reactive `signalForm`.
3. **Resolver pattern** — `ResolveFn` consuming fetchers (`queryPaginate` / `queryFindById`) with config destructuring, including the default `buildSortOrder([])` call for list pre-loads.
4. **Escape hatch** — `inject(Apollo)` directly, reserved for the rare cases that neither fetchers nor composables cover. Positioned as "if you are here, first verify no fetcher covers your case".
5. **Anti-patterns** — explicit enumeration of the three smells: using `HttpClient` (reject: use Apollo), using `BehaviorSubject` for state (reject: use signals), using GraphQL operator string literals like `'[iLike]'` (reject: use `Operator.iLike` from `@aurorajs.dev/core-front`).

#### Scenario: AI chooses between list and detail patterns

- **WHEN** the AI reads `SKILL.md` while composing a new module screen
- **THEN** it can identify which of the five patterns applies without ambiguity
- **AND** the skill directs it to the corresponding section of `references/known-patterns.md` for an executable example

#### Scenario: AI encounters an anti-pattern

- **WHEN** the AI is about to write `new BehaviorSubject(...)` or `'[iLike]'` as a GraphQL operator key
- **THEN** `SKILL.md`'s anti-patterns section names the specific smell and prescribes the correct alternative (`signal`, `Operator.iLike`)

### Requirement: `references/known-patterns.md` contains executable real examples

A companion file `references/known-patterns.md` SHALL exist next to `SKILL.md`, containing anchored inline examples drawn from `iam/tag` for each of the four non-anti-pattern patterns. Each example MUST include the complete, up-to-date code snippet (resolver body, component composable wiring, form setup with `pickModel`) so that the AI can copy the structure with confidence that it matches the current codebase.

#### Scenario: Example reflects current code

- **WHEN** the skill is read
- **THEN** the `iam/tag` snippets in `known-patterns.md` match the current contents of `tag.resolvers.ts`, `tag-list.component.ts`, and `tag-detail.component.ts`

#### Scenario: Example is self-contained

- **WHEN** an AI copies the structure from an example
- **THEN** the copy compiles without needing to consult additional files beyond what the skill links to

### Requirement: Skill is registered in discovery artifacts

The skill MUST be registered in two places so that Claude Code discovers and auto-invokes it:

1. `frontend/CLAUDE.md` — a new row in the "Skills (Auto-invoke based on context)" table with a trigger phrase ("Wiring components or resolvers to the data layer; writing a query/mutate call") and the file path.
2. `.claude/skills/REGISTRY.md` — regenerated via the `catalyst-update-skill-registry` skill (so the generated catalog stays consistent with the two other scopes).

#### Scenario: Auto-invoke trigger fires

- **WHEN** a user asks to wire a component to data, create a resolver, or write a custom GraphQL query/mutation
- **THEN** Claude Code loads `catalyst-data-layer/SKILL.md` before producing code

#### Scenario: Registry stays in sync

- **WHEN** `.claude/skills/REGISTRY.md` is opened
- **THEN** it lists `catalyst-data-layer` with its description and path
