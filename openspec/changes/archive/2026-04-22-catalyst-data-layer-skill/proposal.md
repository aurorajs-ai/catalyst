## Why

Claude Code has comprehensive skills for UI composition (`catalyst-component-catalog`, `catalyst-form-composer-auditor`), for data tables (`catalyst-data-table-management`), for i18n (`transloco-i18n`), and for project structure (`catalyst-project-structure`), but there is no skill that teaches it how to connect a component to the project's data layer. Without an explicit skill, the AI invents patterns: uses `HttpClient`, creates `BehaviorSubject` for state, writes GraphQL operator strings (`'[iLike]'`) instead of using the `Operator` enum from `@aurorajs.dev/core-common`, or duplicates queries the CLI already generated.

The data-layer architecture is non-trivial: two layers (fetchers and composables), each with its own contract (one-shot vs stateful), and a resolver pattern that pre-loads data via fetchers and a component pattern that consumes composables with config objects. A canonical written guide stops every AI from rediscovering these from scratch.

## What Changes

- Create a new skill at `frontend/.claude/skills/catalyst-data-layer/` that documents how components, resolvers, and ad-hoc code consume the `@aurora/modules/graphql/` layer.
- Structure the skill as a **discovery protocol**, not a manual catalog: the `SKILL.md` instructs the AI to read `composables/index.ts` and `fetchers/index.ts` and to inspect each export on demand, so the skill does not age as new composables/fetchers land.
- Cover five patterns explicitly: list (component with facade + `useDataTable`), detail (component with facade + `pickModel` + `signalForm`), resolver (fetchers one-shot + config destructuring), escape hatch (`inject(Apollo)` directly for the rare advanced case), and anti-patterns.
- Add `references/known-patterns.md` with the real flows from `iam/tag` as anchored examples (list, detail, resolvers) with inline code.
- Register the skill in `frontend/CLAUDE.md` under "Skills (Auto-invoke based on context)" and in `.claude/skills/REGISTRY.md` (via the `catalyst-update-skill-registry` skill).

## Capabilities

### New Capabilities
- `catalyst-data-layer-skill`: the AI-facing skill that teaches how to wire a component, resolver, or ad-hoc code to the `@aurora/modules/graphql/` data-access layer.

### Modified Capabilities
<!-- None. -->

## Impact

- **Files created**:
  - `frontend/.claude/skills/catalyst-data-layer/SKILL.md`
  - `frontend/.claude/skills/catalyst-data-layer/references/known-patterns.md`
- **Files modified**:
  - `frontend/CLAUDE.md` — add entry in the skill auto-invoke table
  - `.claude/skills/REGISTRY.md` — regenerated via the `catalyst-update-skill-registry` skill
- **Dependencies**: requires `query-mutate-layer-separation` (SPEC-03a) to land first, because the skill describes the post-refactor shape — `queryX/mutateX` fetchers plus `useGraphqlX` composables. Without that refactor, the skill would describe a contract that does not match the code.
- **No runtime code changes**. This is a skill documentation change only.
