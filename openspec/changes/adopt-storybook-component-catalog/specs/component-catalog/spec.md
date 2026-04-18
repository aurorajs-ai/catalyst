## ADDED Requirements

### Requirement: Storybook 10 is the canonical catalog for @aurora/components

The frontend project SHALL host a Storybook 10.x installation configured for Angular 21, serving as the single interactive catalog for every component exported from `frontend/src/@aurora/components/`. Storybook MUST be launchable locally without additional setup once dependencies are installed.

#### Scenario: Developer launches the catalog

- **WHEN** a developer runs `pnpm front:storybook` from the repository root (or `pnpm storybook` inside `frontend/`)
- **THEN** Storybook starts on `http://localhost:6006` and renders the catalog with all registered stories
- **AND** the dev server reports zero configuration errors in the terminal

#### Scenario: Developer produces a static build

- **WHEN** a developer runs `pnpm front:storybook:build`
- **THEN** Storybook emits a static bundle to `frontend/storybook-static/` suitable for hosting

### Requirement: Every public @aurora/components export has a colocated story file

Every Angular component, directive, or composable exported from a barrel file under `frontend/src/@aurora/components/**/index.ts` SHALL have a colocated `*.stories.ts` sibling file. Stories MUST follow the Storybook CSF3 format (`Meta<T>` + named `StoryObj<T>` exports) so that tooling (Claude, Storybook, addon-vitest) can statically introspect them.

#### Scenario: Public component ships a colocated story

- **WHEN** a new component file `foo.component.ts` is added under `frontend/src/@aurora/components/foo/` and exported through its `index.ts`
- **THEN** a sibling `foo.stories.ts` exists in the same directory
- **AND** the story file exports a default `Meta<FooComponent>` object with `title`, `component`, and at least one named `StoryObj<FooComponent>` export

#### Scenario: Composable or directive is cataloged by proxy

- **WHEN** the public export is a composable or directive (not a standalone component)
- **THEN** the sibling `*.stories.ts` provides a minimal host component demonstrating usage
- **AND** the story title uses the path convention `@aurora/<area>/<name>`

### Requirement: Stories render under both light and dark themes

Storybook SHALL be configured with `@storybook/addon-themes` using `parentSelector: 'html'` so that the `dark` class is toggled on `<html>` — mirroring the production runtime. Every story MUST render without visual breakage under both themes.

#### Scenario: User toggles theme in the Storybook toolbar

- **WHEN** a user switches the theme selector from light to dark (or vice versa)
- **THEN** the `dark` class is added to or removed from the `<html>` element in the preview iframe
- **AND** the rendered story re-renders with the corresponding Tailwind 4 dark-mode styles

### Requirement: Stories execute as smoke tests via Vitest

Storybook SHALL integrate with the existing Vitest 4 runner through `@storybook/addon-vitest`. Every `*.stories.ts` file under `frontend/src/@aurora/components/**` MUST be picked up by Vitest and MUST pass by rendering its stories without throwing.

#### Scenario: A story passes CI

- **WHEN** `pnpm front:test` runs in CI
- **THEN** every story is rendered at least once through the Vitest-Storybook integration
- **AND** the test run passes only if every story renders without error

#### Scenario: A broken story fails the build

- **WHEN** a component prop is renamed but the story still references the old prop name
- **THEN** the Vitest run fails for that story with a clear error pointing at the story file

### Requirement: Stories render spartan-ng, Transloco, and Tailwind 4 faithfully

The Storybook preview SHALL use `applicationConfig` decorators to provide the Angular providers required by `@aurora/components` — at minimum Transloco (with the `default` scope loaded), the Angular router, and any spartan-ng primitives used by the component under story. The Tailwind 4 stylesheet MUST include an `@source` directive that scans `*.stories.ts` files so utility classes used only in stories are generated.

#### Scenario: A story uses Transloco pipes

- **WHEN** a story renders a component that calls `| transloco` or uses the Transloco directive
- **THEN** the translation keys resolve instead of rendering raw key strings
- **AND** switching the Transloco locale in the Storybook toolbar updates the rendered strings

#### Scenario: A story uses a Tailwind utility class that no app code references

- **WHEN** a story demonstrates a variant with a Tailwind class not used anywhere else in `frontend/src/`
- **THEN** the class is still generated at build time and applies correctly
- **AND** no "missing utility" console warning is emitted

### Requirement: Claude agents use *.stories.ts as the source of truth for UI composition

A Claude skill SHALL exist at `frontend/.claude/skills/component-catalog/SKILL.md` that instructs agents to consult `*.stories.ts` files — via `Glob` and `Read` — before composing screens that use `@aurora/components`. The skill MUST be referenced from `frontend/CLAUDE.md` so that it is auto-invoked when relevant context is detected.

#### Scenario: Agent composes a screen using an @aurora component

- **WHEN** an agent is asked to build a UI that consumes `@aurora/components/data-table`
- **THEN** the skill directs the agent to `Glob frontend/src/@aurora/components/data-table/**/*.stories.ts` and `Read` the matching files before writing code
- **AND** the agent's output uses prop names, slot shapes, and composition patterns lifted from the stories rather than re-derived

#### Scenario: Agent encounters an undocumented component

- **WHEN** the agent cannot find a `*.stories.ts` for an `@aurora/components` export it needs to use
- **THEN** the skill instructs the agent to flag the gap and propose a story before consuming the component, rather than inventing usage silently

### Requirement: Storybook installation does not introduce React as a runtime dependency

The installed Storybook packages MUST NOT add React (or any other UI framework) to `frontend/package.json` `dependencies`. Transitive devDependencies are acceptable only if they do not appear in the production bundle.

#### Scenario: Dependency audit after install

- **WHEN** Storybook and its addons have been installed
- **THEN** `frontend/package.json` `dependencies` contains no new UI framework entries (no `react`, no `react-dom`, no `vue`, no `svelte`)
- **AND** the production Angular build (`ng build`) bundle size is unchanged within a ±1% tolerance

### Requirement: Stories MAY declare aurora semantic metadata for AI discovery

Story files MAY declare a `parameters.aurora` object on their `Meta` export with the fields `category`, `when`, and `whenNot`. These fields are OPTIONAL in this change (adoption is incremental) but, when present, SHALL follow a fixed shape so agents can parse them deterministically. The fields provide explicit "when to use / when not to use" hints that scale better than inference from titles, argTypes, or variant names once the catalog grows past ~15 components.

#### Scenario: A story declares aurora metadata

- **WHEN** a story's `Meta` exports a `parameters: { aurora: { category, when, whenNot } }` object
- **THEN** all three fields are strings (no null, no undefined, no empty values)
- **AND** `category` groups the component into a coarse family (e.g., `'data-table'`, `'navigation'`, `'form'`)
- **AND** `when` describes the primary use case in one sentence
- **AND** `whenNot` describes at least one scenario where a different component is the better choice, referencing that alternative by name

#### Scenario: An agent selects a component using aurora metadata

- **WHEN** an agent needs to pick between two `@aurora/components` that could satisfy a user requirement
- **THEN** the `component-catalog` skill directs it to read `parameters.aurora.when` and `parameters.aurora.whenNot` from candidate stories
- **AND** if those fields are absent, the skill falls back to title/argTypes inference (degraded but functional)

### Requirement: Story authoring convention is documented for humans and agents

A `STORIES.md` (or equivalent section inside the `component-catalog` skill) SHALL document the story authoring convention: file naming, title path format, minimum required variants (default + edge cases), and decorator usage. The document MUST be the single reference consulted by both humans adding stories and agents generating them.

#### Scenario: New contributor adds their first story

- **WHEN** a contributor opens the story authoring reference
- **THEN** they find an end-to-end example story for a real `@aurora/components` component
- **AND** the example demonstrates theme decorator usage, Transloco, argTypes, and at least one `play` interaction
