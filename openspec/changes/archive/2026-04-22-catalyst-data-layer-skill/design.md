## Context

The project's `frontend/.claude/skills/` folder contains seven skills today, each covering one surface of the frontend: project structure, layout, i18n, data-table columns, form composition, component catalog, component story composition. None of them covers the question "how does my component get data from the server?".

This gap shows in AI-generated code: it imports `HttpClient` instead of Apollo, or creates a `BehaviorSubject` in `ngOnInit` to mirror the loaded item, or writes a Sequelize-like operator as a string (`{ '[iLike]': '%foo%' }`) instead of using the `Operator` enum from `@aurorajs.dev/core-common`. These are not code quality problems; they are missing-knowledge problems. The fix is a written skill.

After the SPEC-03a refactor lands, the data-access layer has a clean two-tier shape — fetchers (pure calls) and composables (stateful for components) — and the resolver pattern becomes the canonical pre-fetch mechanism. A skill is worth writing now because it documents an architecture that is stable and about to be replicated by the CLI generator across every module.

The existing skill `catalyst-component-catalog` is the model to follow: it is small, it directs the AI to read the actual `*.stories.ts` files instead of copying them into the skill, and it survives the addition of new components without being edited. This skill should follow the same philosophy applied to fetchers and composables.

## Goals / Non-Goals

**Goals:**
- Give Claude Code a single file to consult when it is about to write code that reads or mutates data.
- Let the skill stay correct as new composables and fetchers are added, without maintenance.
- Anchor the skill in real `iam/tag` code so every pattern has an executable example.
- Eliminate the three most common AI-generated anti-patterns (HttpClient, BehaviorSubject, operator string literals) by naming them explicitly.

**Non-Goals:**
- Describing the `buildSearchWhere / buildFilterWhere / buildSortOrder` helpers in detail — that belongs to `catalyst-data-table-management` and is referenced, not duplicated.
- Teaching GraphQL fundamentals or Apollo client internals.
- Covering mutation composition patterns (multiple mutations in one flow) — this is the CLI generator's future territory; the skill will grow into it when those patterns appear in real code.
- Writing any runtime code (this is a documentation-only change).

## Decisions

### Decision 1: Discovery protocol, not catalog

`SKILL.md` describes the hierarchy (fetchers vs composables) and the five patterns in prose. It does not list which composables or fetchers exist. The AI is instructed to read `composables/index.ts` and `fetchers/index.ts` and to open individual files to see signatures.

**Rationale**: three of the existing eight composables (`useGraphqlFind`, `useGraphqlFindById`, `useGraphqlUpdate`) are not in the ROADMAP's original list of five. A manual catalog would be born stale. A protocol stays correct.

**Alternatives considered**:
- A full inline catalog with signatures. Rejected: it would need to be updated every time a fetcher or composable is added, which is a maintenance tax that experience with `catalyst-component-catalog` has already rejected.

### Decision 2: Five explicit patterns

The skill has exactly five pattern sections: list, detail, resolver, escape hatch, anti-patterns. Not more; not fewer.

**Rationale**: the five cover 100% of the data-access surface that exists in the codebase today. A sixth section would either be speculative (for a pattern that does not yet exist in code) or an anti-pattern masquerading as a pattern.

**Alternatives considered**:
- A dedicated "custom composition" section for complex modules. Rejected for v1: no such module exists in the project. When one appears, the skill is updated to describe the pattern that actually emerged.

### Decision 3: Anchored examples live in a sibling `references/known-patterns.md`

The SKILL.md keeps its length short and guides the reader. The longer executable code anchors live in `references/known-patterns.md`. Both files are committed.

**Rationale**: mimics the proven shape of other skills (`catalyst-form-composer-auditor/references/catalyst-detail-form-rules.md`, `catalyst-component-story-composer/STORIES.md`). Keeps SKILL.md fast to read; keeps the heavy code in a file the AI only needs to open when drilling into one pattern.

### Decision 4: Cross-reference `catalyst-data-table-management` instead of duplicating

For `buildSearchWhere / buildFilterWhere / buildSortOrder`, the skill mentions the minimum (the builders exist; `buildSortOrder([])` is used in resolvers for default order) and directs the reader to `catalyst-data-table-management` for the complete contract.

**Rationale**: these helpers live under `@aurora/components/data-table/lib/`, not under `@aurora/modules/graphql/`. Their canonical documentation belongs in the table skill, which already has it. Duplicating would invite drift.

### Decision 5: Register in both `frontend/CLAUDE.md` and `.claude/skills/REGISTRY.md`

`CLAUDE.md` provides the auto-invoke trigger phrase. `REGISTRY.md` is regenerated via the `catalyst-update-skill-registry` skill so the top-level catalog remains the source of truth.

**Rationale**: the project already separates per-scope auto-invoke triggers from the cross-scope catalog. Any new skill must appear in both to avoid breaking existing discovery patterns.

## Risks / Trade-offs

- **Risk**: the skill drifts from the code if a pattern is introduced or changed (e.g., a new composable with different semantics). → **Mitigation**: the discovery-protocol approach keeps the skill correct for the list/signature dimension. A deeper behavioral change would require a skill edit, which is an acceptable maintenance burden.

- **Risk**: the anchored examples from `iam/tag` go stale if `tag.resolvers.ts` or `tag-list.component.ts` change. → **Mitigation**: reviewers of those files should check the skill's `known-patterns.md` as part of review. Over time, a consistency check (maybe part of `catalyst-review-module`) can be added. For now, low frequency of change in generated files makes this acceptable.

- **Trade-off**: the skill depends on SPEC-03a landing first. → Acceptance: intentional. Writing the skill against the pre-refactor shape would either capture the smell as canonical or require a rewrite after SPEC-03a ships. Ordering the two proposals is the clean approach.

## Migration Plan

This change is strictly additive. Files are created; two existing files (`frontend/CLAUDE.md` and `.claude/skills/REGISTRY.md`) receive additions. There is no runtime rollback because there is no runtime change. If the skill turns out to be misleading, it can be edited in place or the auto-invoke entry removed from `CLAUDE.md` — neither action breaks anything.

## Open Questions

- Should the skill also document what to do when a module is custom (`moduleType: custom` from the upcoming SPEC-05 YAML extension)? This is deferred to SPEC-05 landing — until then, custom modules don't have a distinct shape in the codebase.
