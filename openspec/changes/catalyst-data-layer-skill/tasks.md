## 1. Write SKILL.md

- [ ] 1.1 Create `frontend/.claude/skills/catalyst-data-layer/SKILL.md` with YAML frontmatter (`name: catalyst-data-layer`, full description with trigger phrases, `license: MIT`, `metadata.author: aurora`, `version: '1.0'`)
- [ ] 1.2 Write a "When to Use" section listing the explicit trigger conditions
- [ ] 1.3 Write the "Discovery Protocol" section that directs the AI to read `composables/index.ts` and `fetchers/index.ts` and to open individual files on demand
- [ ] 1.4 Write the "Conceptual Hierarchy" section explaining fetchers (one-shot, pure) vs composables (stateful, component-scoped)
- [ ] 1.5 Write the five pattern sections: list, detail, resolver, escape hatch, anti-patterns
- [ ] 1.6 For `buildSearch/Filter/Sort`, write a one-paragraph cross-reference to `catalyst-data-table-management` (including the one-liner about `buildSortOrder([])` for resolvers' default order)
- [ ] 1.7 Write the anti-patterns section enumerating the three explicit smells with correct alternatives (Apollo, signals, `Operator.iLike`)

## 2. Write references/known-patterns.md

- [ ] 2.1 Create the file with sections: "List flow (iam/tag)", "Detail flow (iam/tag)", "Resolver flow (iam/tag)", "Escape hatch (inject Apollo directly)"
- [ ] 2.2 List section — copy the relevant parts of `tag-list.component.ts` (composable wiring, `useDataTable`, search/filter/sort handlers)
- [ ] 2.3 Detail section — copy the form setup, `pickModel`, `signalForm`, and `onSubmit` logic from `tag-detail.component.ts`
- [ ] 2.4 Resolver section — copy the updated `tag.resolvers.ts` (post-SPEC-03a) with `queryPaginated` + `queryById` and config destructuring
- [ ] 2.5 Escape hatch — a minimal example of `inject(Apollo)` with one-line explanation of when this is appropriate

## 3. Register in CLAUDE.md

- [ ] 3.1 Edit `frontend/CLAUDE.md` — add a row to the "Skills (Auto-invoke based on context)" table: Context column says something like "Wiring components or resolvers to the data layer; writing a query/mutate call; debugging Apollo/signal mismatches"; Read This File column points to `.claude/skills/catalyst-data-layer/SKILL.md`
- [ ] 3.2 Update the "Project Skills Index" one-liner at the bottom of `frontend/CLAUDE.md` to include `skills/catalyst-data-layer:{SKILL.md,references/known-patterns.md}`

## 4. Register in REGISTRY.md

- [ ] 4.1 Invoke the `catalyst-update-skill-registry` skill to regenerate `.claude/skills/REGISTRY.md`
- [ ] 4.2 Verify the new skill appears under the frontend scope with the correct description

## 5. Verification

- [ ] 5.1 Grep `SKILL.md` for inline lists of composables/fetchers — there should be none (only protocol-style references to index.ts)
- [ ] 5.2 Open each of the four pattern examples in `known-patterns.md` — verify the code matches the current state of `iam/tag` files
- [ ] 5.3 Mentally test the auto-invoke trigger: pretend the user says "add a new module screen with a list" — verify the `CLAUDE.md` wording points at this skill
- [ ] 5.4 Run `openspec validate catalyst-data-layer-skill --strict`
