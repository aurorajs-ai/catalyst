## 1. Dependency and workspace setup

- [ ] 1.1 Install Storybook 10 core: `pnpm --filter aurora-front add -D storybook@^10 @storybook/angular@^10`
- [ ] 1.2 Install required addons: `pnpm --filter aurora-front add -D @storybook/addon-docs@^10 @storybook/addon-themes@^10 @storybook/addon-vitest@^10` — note: `addon-docs` enables CSF3 **autodocs** from JSDoc; it does NOT imply authoring `.mdx` pages (out of scope)
- [ ] 1.3 Verify `frontend/package.json` `dependencies` did NOT gain `react`, `react-dom`, or any non-Angular UI framework (audit with `pnpm --filter aurora-front ls react` — must return empty)
- [ ] 1.4 Verify `angular.json` has `storybook` and `build-storybook` targets under the `frontend` project (Angular project name, NOT the pnpm package name `aurora-front`). Because this change does NOT run `storybook init`, add them manually with builders `@storybook/angular:start-storybook` and `@storybook/angular:build-storybook`; rename or remove conflicting targets if any exist

## 2. Storybook configuration (`.storybook/`)

- [ ] 2.1 Create `frontend/.storybook/main.ts` with `framework: '@storybook/angular'`, `stories: ['../src/@aurora/**/*.stories.@(ts|mdx)']`, and the three addons from 1.2 registered
- [ ] 2.2 Create `frontend/.storybook/preview.ts` with global decorators: `applicationConfig({ providers: [...] })` wiring the Transloco root provider (scope loader for the `default` scope), the router testing providers, and any spartan-ng providers the @aurora components require
- [ ] 2.3 In `preview.ts`, register `withThemeByClassName({ themes: { light: '', dark: 'dark' }, defaultTheme: 'light', parentSelector: 'html' })` from `@storybook/addon-themes`
- [ ] 2.4 Create `frontend/.storybook/tsconfig.json` extending the frontend tsconfig and including `../src/**/*.stories.ts`
- [ ] 2.5 Wire Tailwind 4: in the Tailwind entry CSS used by the preview (either the project's `styles.css` referenced from `preview.ts`, or a dedicated `.storybook/preview.css`), add `@source "../src/**/*.stories.ts"` so story-only utilities are discovered

## 3. Scripts and developer ergonomics

- [ ] 3.1 Add `storybook` and `build-storybook` scripts to `frontend/package.json` that delegate to `ng run frontend:storybook` and `ng run frontend:build-storybook` (`frontend` is the Angular project name in `angular.json`; the pnpm package name `aurora-front` is only used with `pnpm --filter`, NOT with `ng run`)
- [ ] 3.2 Add `front:storybook` and `front:storybook:build` scripts to the root `package.json` that proxy into the frontend workspace
- [ ] 3.3 Run `pnpm front:storybook` and confirm the dev server starts on `:6006` with zero errors in the terminal and the seed story (or empty catalog shell, if story not yet added) renders in the browser without console errors

## 4. Vitest integration (story-as-test) — integration gate

> **Decision gate**: If 4.2 fails despite correct configuration (known risk: `addon-vitest` + Angular 21 is a green combination), STOP this phase, leave stories as renderable-only in Storybook UI for this change, and open a follow-up OpenSpec change `enable-story-vitest-tests`. Do NOT block the rest of the rollout on this.

- [ ] 4.1 Update `frontend/vitest.config.ts` (create if missing) to register the Storybook-Vitest plugin per `@storybook/addon-vitest` docs
- [ ] 4.2 Confirm `pnpm front:test` picks up `*.stories.ts` files and executes their default render; check CI locally by running the command and inspecting the report
- [ ] 4.3 Deliberately break the seed story (rename a prop) and confirm the Vitest run fails with a pointer to the story file; revert after verifying
- [ ] 4.4 If 4.2 fails: document the failure mode (error message, Storybook/Angular/Vitest versions) in the change's verify report and open the `enable-story-vitest-tests` follow-up change instead of forcing a fix

## 5. Seed story — `table-search` (smallest standalone @aurora surface)

> **Seed choice**: `TableSearchComponent` is self-contained (only `placeholder` + `debounce` inputs, `search` output) and does NOT need a TanStack `Table<T>` context like `sort-button` / `table-pagination` do — making it the smallest @aurora component that can render standalone in a story. The original seed candidate (`breadcrumb`) was dropped: `@aurora/components/breadcrumb/` exports only a service + composable, not a component, and is slated for relocation out of `@aurora/components/`.

- [ ] 5.1 Create `frontend/src/@aurora/components/data-table/components/table-search.stories.ts` with a `Meta<TableSearchComponent>` default export (title: `@aurora/components/data-table/table-search`) and a `Default` `StoryObj<TableSearchComponent>`
- [ ] 5.2 Add at least one variant story demonstrating a non-trivial state (custom placeholder translated via Transloco, or a short `debounce` input showcasing the emit cadence)
- [ ] 5.3 Declare `parameters.aurora = { category: 'data-table', when: '...', whenNot: '...' }` on the `Meta` export — serves as the reference implementation for the optional aurora metadata convention (spec requirement "Stories MAY declare aurora semantic metadata")
- [ ] 5.4 Add a `play` interaction that types into the `hlmInput` and asserts the `search` output emits the expected debounced value
- [ ] 5.5 Run `pnpm front:storybook` and visually confirm: (a) story renders, (b) light/dark toggle works, (c) Transloco strings resolve in the translated-placeholder variant, (d) `parameters.aurora` appears in the story's Docs tab if autodocs is enabled
- [ ] 5.6 Run `pnpm front:test` and confirm the table-search story test passes (skip if Task 4 was deferred per the decision gate)

## 6. Claude skill — `component-catalog`

- [ ] 6.1 Create `frontend/.claude/skills/component-catalog/SKILL.md` following the project's skill template (frontmatter, trigger keywords, checklist). Triggers include: composing UI with `@aurora/components`, generating screens, answering "how do I use X component?"
- [ ] 6.2 In the skill, encode the discovery protocol: (1) `Glob frontend/src/@aurora/components/**/*.stories.ts`, (2) `Read` the matching file, (3) lift prop names, slot shapes, and composition patterns from stories instead of re-deriving
- [ ] 6.3 In the skill, add the escalation rule: if no `*.stories.ts` exists for a required component, flag the gap and propose a story before consuming the component
- [ ] 6.4 Create `frontend/.claude/skills/component-catalog/STORIES.md` documenting the authoring convention: file naming (`<component>.stories.ts`), title path format (`@aurora/<area>/<name>`), minimum variants, decorator usage, the **optional `parameters.aurora.{category, when, whenNot}` semantic metadata** (shape + when to declare it + worked example), and an end-to-end worked example referencing the `table-search` seed story
- [ ] 6.5 In the `component-catalog` skill, encode the two-tier agent lookup: (tier 1) read `parameters.aurora.when` / `whenNot` from candidate stories to pick between components; (tier 2) fall back to title/argTypes inference if metadata is absent
- [ ] 6.6 Add a row pointing to the `component-catalog` skill in the "Skills (Auto-invoke based on context)" table in `frontend/CLAUDE.md`

## 7. Verification against specs

- [ ] 7.1 Walk `openspec/changes/adopt-storybook-component-catalog/specs/component-catalog/spec.md` scenario-by-scenario and confirm each passes. Spot-check: `pnpm front:storybook` runs; `pnpm front:storybook:build` emits `frontend/storybook-static/`; `pnpm front:test` green; theme toggle switches `html.dark`; Transloco resolves; no React in production `dependencies`; skill auto-invokes on a dry-run prompt
- [ ] 7.2 Fix any scenario that does not pass; re-run the relevant command or manual check

## 8. Follow-ups and archive

- [ ] 8.1 Open (or queue for next planning session) the follow-up OpenSpec change `enforce-story-colocation` per `design.md > Follow-ups`. This tracks the lint/CI rule that enforces the colocation convention once the catalog has ≥5 stories — leaving it only in design.md risks the convention decaying silently
- [ ] 8.2 If Task 4 was deferred, ensure the follow-up `enable-story-vitest-tests` is opened before archiving
- [ ] 8.3 Run `openspec status --change adopt-storybook-component-catalog` and confirm all artifacts are done
- [ ] 8.4 Run `/opsx:archive adopt-storybook-component-catalog` to close the change once verified
