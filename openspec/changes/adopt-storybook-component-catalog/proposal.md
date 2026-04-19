## Why

The `frontend/src/@aurora/` layer holds platform-level, reusable infrastructure (composables, components like `data-table` and its sub-components, and directives) that every generated module consumes. Today, there is no executable catalog documenting how these building blocks look, behave, or compose — humans explore them by grepping and reading code, and Claude Code does the same with no structured source of truth. This causes duplicated invention in generated modules, drift between intended and actual usage, and a high onboarding cost each time someone (or an AI agent) needs to pick a component.

Storybook 10 solves this for both audiences at once: humans get an interactive, visual catalog served locally; Claude gets `*.stories.ts` files it can glob and read as a deterministic, canonical source of truth for component APIs, variants, and composition patterns — no MCP bridge required until the Angular ecosystem supports it.

## What Changes

- Introduce **Storybook 10** as the component catalog for `frontend/src/@aurora/components/**`, configured for Angular 21 + Tailwind 4 + spartan-ng alpha.
- Establish a convention: every component exported from `@aurora/components` MUST ship a colocated `*.stories.ts` describing its public API and representative variants.
- Wire Storybook into the existing **Vitest 4** infrastructure via `@storybook/addon-vitest` so stories double as smoke tests (no separate test harness).
- Adopt `@storybook/addon-themes` with `parentSelector: 'html'` to render stories under the project's existing dark-mode strategy.
- Add a new Claude skill `frontend/.claude/skills/component-catalog/` that teaches agents to **read `*.stories.ts` files directly** (glob + Read) when composing UI, instead of re-inventing variants.
- Add pnpm scripts: `front:storybook` (dev server on `:6006`) and `front:storybook:build` (static build for future hosting).
- **NOT included** (explicit deferral): `@storybook/addon-mcp` — it is React-only today; we revisit when Angular manifest generation is supported upstream, or we self-host `@storybook/mcp` with a manifest generator emitted by `aurora-catalyst-cli`.

## Capabilities

### New Capabilities

- `component-catalog`: Defines how reusable components under `frontend/src/@aurora/components/**` are documented, visualized, and consumed — both by developers (Storybook UI) and by AI agents (`*.stories.ts` as canonical source of truth). Covers story authoring conventions, theme/locale decorators, interaction/visual coverage, and the Claude-facing discovery protocol.

### Modified Capabilities

<!-- None. No existing specs in openspec/specs/ and this adds a new capability area that does not alter requirements of any other capability. -->

## Impact

- **Code**: New files under `frontend/.storybook/`, new `*.stories.ts` colocated with components in `frontend/src/@aurora/components/**`, new skill at `frontend/.claude/skills/component-catalog/`.
- **Dependencies**: Add devDependencies to `frontend/package.json` — `storybook`, `@storybook/angular`, `@storybook/addon-docs`, `@storybook/addon-themes`, `@storybook/addon-vitest` (all v10.x). No runtime dependencies added.
- **Build / CI**: New pnpm scripts in `frontend/package.json` and root `package.json` (`front:storybook`, `front:storybook:build`). No changes to `ng build` or existing test pipelines; the story-vitest integration reuses the current Vitest 4 runner.
- **Tailwind 4 config**: Update `@source` directives in the Tailwind entry CSS so classes used only inside stories are discovered.
- **Angular workspace**: `angular.json` gains a Storybook builder target (`storybook` / `build-storybook`) under the frontend project.
- **Agent behavior**: `frontend/CLAUDE.md` (and the frontend skill index) gains a pointer instructing agents to consult the `component-catalog` skill before composing screens with `@aurora/components`.
- **Non-impact**: No changes to backend, to `cliter/` schemas, to generated module code, or to existing component implementations. Stories are additive.
