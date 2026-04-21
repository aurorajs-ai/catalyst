## 1. Write SKILL.md

- [x] 1.1 Create `frontend/.claude/skills/catalyst-data-layer/SKILL.md` with YAML frontmatter (`name: catalyst-data-layer`, full description with trigger phrases, `license: MIT`, `metadata.author: aurora`, `version: '1.0'`)
- [x] 1.2 Write a "When to Use" section listing the explicit trigger conditions
- [x] 1.3 Write the "Discovery Protocol" section that directs the AI to read `composables/index.ts` and `fetchers/index.ts` and to open individual files on demand
- [x] 1.4 Write the "Conceptual Hierarchy" section explaining fetchers (one-shot, pure) vs composables (stateful, component-scoped)
- [x] 1.5 Write the five pattern sections: list, detail, resolver, escape hatch, anti-patterns
- [x] 1.6 For `buildSearch/Filter/Sort`, write a one-paragraph cross-reference to `catalyst-data-table-management` (including the one-liner about `buildSortOrder([])` for resolvers' default order)
- [x] 1.7 Write the anti-patterns section enumerating the three explicit smells with correct alternatives (Apollo, signals, `Operator.iLike`)

## 2. Write references/known-patterns.md

- [x] 2.1 Create the file with sections: "List flow (iam/tag)", "Detail flow (iam/tag)", "Resolver flow (iam/tag)", "Escape hatch (inject Apollo directly)"
- [x] 2.2 List section — copy the relevant parts of `tag-list.component.ts` (composable wiring, `useDataTable`, search/filter/sort handlers)
- [x] 2.3 Detail section — copy the form setup, `pickModel`, `signalForm`, and `onSubmit` logic from `tag-detail.component.ts`
- [x] 2.4 Resolver section — copy the updated `tag.resolvers.ts` (post-SPEC-03a) with `queryPaginate` + `queryFindById` and config destructuring
- [x] 2.5 Escape hatch — a minimal example of `inject(Apollo)` with one-line explanation of when this is appropriate

## 3. Register in CLAUDE.md

- [x] 3.1 Edit `frontend/CLAUDE.md` — add a row to the "Skills (Auto-invoke based on context)" table: Context column says something like "Wiring components or resolvers to the data layer; writing a query/mutate call; debugging Apollo/signal mismatches"; Read This File column points to `.claude/skills/catalyst-data-layer/SKILL.md`
- [x] 3.2 Update the "Project Skills Index" one-liner at the bottom of `frontend/CLAUDE.md` to include `skills/catalyst-data-layer:{SKILL.md,references/known-patterns.md}`

## 4. Register in REGISTRY.md

- [x] 4.1 Invoke the `catalyst-update-skill-registry` skill to regenerate `.claude/skills/REGISTRY.md` (new `Data Access` subcategory created under frontend scope to host `catalyst-data-layer`)
- [x] 4.2 Verify the new skill appears under the frontend scope with the correct description (19 SKILL.md files on disk = 19 entries in REGISTRY.md)

## 5. Verification

- [x] 5.1 Grep `SKILL.md` for inline lists of composables/fetchers — no enumerative catalog found; remaining mentions are scoped examples inside each pattern section (list, detail, resolver), which is intended. Discovery Protocol section directs the reader to `index.ts` for the full list.
- [x] 5.2 Known-patterns.md authored from live reads of `tag.resolvers.ts`, `tag-list.component.ts`, `tag-detail.component.ts`, `tag.list-config.ts`, `tag.detail-config.ts` (post-SPEC-03a state).
- [x] 5.3 Auto-invoke trigger verified — SKILL.md frontmatter `description` lists explicit phrases ("composing a list or detail screen", "writing a `ResolveFn`", "useGraphql", "query/mutate", "resolver"). CLAUDE.md Context column narrows the auto-invoke to data-layer wiring.
- [x] 5.4 `openspec validate catalyst-data-layer-skill --strict` → `Change 'catalyst-data-layer-skill' is valid`
