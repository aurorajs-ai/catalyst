---
name: catalyst-project-structure
description: >
  Provides structured knowledge about the Aurora Catalyst frontend architecture, folder hierarchy,
  and file placement rules. Enables AI to plan file locations and identify which files to modify for
  new features. Covers the four layers (`app/`, `domains/`, `@aurora/`, `libs/ui/`), what the CLI
  generates versus what it patches in place, and the real file inventory of a module. Trigger: When
  navigating the codebase, asking "where is X", "where should I put X", planning a new feature, or
  creating new bounded contexts/modules.
license: MIT
metadata:
  author: aurora
  version: '2.0'
---

## When to Use

- User asks "where is..." or "where should I put..."
- Planning file locations for a new feature
- Creating a new bounded context or module
- Understanding which files to modify for a change
- Navigating between layers (layout, domains, framework, UI library)
- Deciding whether a file is CLI-owned before editing it

---

## Architecture Overview

Aurora Catalyst frontend has **four** layers:

| Layer         | Path               | Responsibility                                                         | Modify?                        |
| ------------- | ------------------ | ---------------------------------------------------------------------- | ------------------------------ |
| **App Shell** | `src/app/`         | Bootstrap, root config, global routes, navigation wiring               | Rarely — the CLI patches it    |
| **Domains**   | `src/app/domains/` | Feature domains, each with its own layout and bounded contexts         | YES — primary work area        |
| **Framework** | `src/@aurora/`     | Reusable platform: components, composables, modules, pipes, validators | YES — this is the platform layer |
| **UI Lib**    | `libs/ui/`         | Spartan Helm components, vendored locally                              | Yes, with a cost — see below   |

Each domain owns its layout. There is no shared `src/app/layout/` folder — layouts live inside their
domain. There is no `src/app/core/` nor `src/app/shared/`.

---

## Most of `domains/admin/apps/` is CLI-generated

**905 of the 1220 `.ts` files under `apps/` (74%) carry an `@aurora-catalyst-generated` header.**
Before editing anything there, check the first three lines:

```typescript
/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tag.module.yaml
 */
```

The header is **metadata about the file's origin, NOT a fence**. Generated files ARE editable: the
`.origin` reconciliation performs a three-way merge on every regeneration (codegen output vs your
edits vs the `.origin` snapshot). **Never create a parallel "custom" file to avoid touching a
generated one** — that fragments the module and is the shadow-module antipattern (`HR-MODULES-001`).

### The header's absence proves nothing

Some files the CLI owns are **patched in place** rather than emitted whole, and a patched file
**never gets the header**. Do not infer "hand-written, safe to restructure" from its absence —
check the generator instead (`packages/cli/src/generator/`). The three integration points below are
exactly this case.

When the change belongs in the generator rather than in this project, say so and edit the `.eta`
template in `packages/cli/`; a dispatched fix there gets its PR marked for human review
(`HUMAN_REVIEW_PATHS` in `scripts/backlog/guards.ts`; see root `CLAUDE.md`). See the monorepo-root
skill `catalyst-cli` for the regeneration workflow and `.origin` mechanics.

---

## Project Structure

```
frontend/
├── libs/ui/                               # Spartan Helm components, vendored
│   └── [component]/src/index.ts           # 56 dirs (55 components + utils), one alias each
│
├── src/
│   ├── @aurora/                           # FRAMEWORK layer (300 .ts) — see its own section
│   │
│   ├── app/
│   │   ├── app.ts                         # Root component (<router-outlet />)
│   │   ├── app.config.ts                  # Application providers
│   │   ├── app.routes.ts                  # Root routes (lazy-loads domains)
│   │   │
│   │   └── domains/
│   │       ├── admin/
│   │       │   ├── navigation-data.ts     # CLI-PATCHED: aggregates every BC navigation
│   │       │   ├── routes.ts              # CLI-PATCHED: lazy-loads each bounded context
│   │       │   ├── layout/
│   │       │   │   ├── layout.component.ts
│   │       │   │   ├── site-header.ts     # Header, breadcrumbs, language switcher
│   │       │   │   └── sidebar/
│   │       │   │       ├── app-sidebar.ts     # Consumes navigationData()
│   │       │   │       ├── nav-main.ts        # CLI-PATCHED: provideIcons per BC
│   │       │   │       ├── nav-filter.ts
│   │       │   │       ├── nav-sub-items.ts
│   │       │   │       ├── nav-secondary.ts
│   │       │   │       ├── nav-user.ts
│   │       │   │       └── types.ts           # NavItem interface
│   │       │   └── apps/
│   │       │       └── [context-name]/        # See "Bounded Context Structure"
│   │       │
│   │       └── auth/                      # Auth domain (minimal layout, no sidebar)
│   │
│   ├── environments/
│   ├── styles.css                         # Global styles (Tailwind v4 + Spartan theme)
│   └── main.ts
│
├── public/i18n/                           # Transloco translation JSON
├── angular.json
├── components.json                        # Spartan CLI config (componentsPath: libs/ui)
└── tsconfig.json
```

---

## Bounded Context Structure

```
apps/[context-name]/
├── index.ts                               # generated — re-exports navigation + types
├── [context].navigation.ts                # generated — exports NavItem[]
├── [context].routes.ts                    # generated — routes for the context's modules
├── [context].types.ts                     # generated — shared context types
├── [context]-icons.providers.ts           # generated — icon map consumed by nav-main.ts
├── shared/                                # optional — code shared across the context's modules
└── [module-name]/
    ├── index.ts                           # barrel exports
    ├── [module].columns.ts                # data-table column definitions
    ├── features/
    │   ├── [module]-list.component.ts      # list view
    │   ├── [module]-detail.component.ts    # detail / create / edit view
    │   └── [something].page.ts             # non-CRUD routed page (dashboards, workbenches)
    └── data-access/
        ├── [module].graphql.ts             # GraphQL documents
        ├── [module].list-config.ts         # generated — binds list ops + response keys
        ├── [module].detail-config.ts       # generated — same, for the detail screen
        ├── [module].resolvers.ts           # Angular Router ResolveFn
        ├── [module].derive.ts              # pure derivation logic + local types
        ├── [something].fetcher.ts          # escape hatch: Apollo injected directly
        └── [module].service.ts             # rare — only when a service is genuinely needed
```

Occasional per-module subdirectories, by file count: `ui/` (65), `pipes/` (10), `dialogs/` (7),
`validators/` (2), `directives/` (2). A `shared/` or `widgets/` folder at BOUNDED-CONTEXT level
(`apps/<bc>/shared/`) is cross-module code for the whole context, not a module.

### File Responsibilities

Counts are the real inventory under `apps/`, so you can tell the norm from the exception.

| File                             | Count | Purpose                                                                |
| -------------------------------- | ----- | ---------------------------------------------------------------------- |
| `features/*.component.ts`        | 313   | List / detail page components (standalone, `default export`)            |
| `data-access/*.graphql.ts`       | 92    | GraphQL query and mutation documents                                    |
| `data-access/*.list-config.ts`   | 79    | Binds the list screen's operations to their response keys               |
| `data-access/*.detail-config.ts` | 79    | Same, for the detail screen                                             |
| `data-access/*.resolvers.ts`     | 73    | `ResolveFn` used to pre-load data before the route activates            |
| `*.columns.ts`                   | 70    | Data-table column definitions (module level, NOT inside a subdirectory) |
| `*.derive.ts`                    | 21    | Pure derivation + local types, no Angular imports, unit-testable        |
| `features/*.page.ts`             | 11    | Routed page that is NOT the standard CRUD shape (dashboard, workbench)  |
| `data-access/*.fetcher.ts`       | 6     | Escape hatch: injects Apollo directly for non-CRUD response shapes      |
| `data-access/*.service.ts`       | 5     | **The exception, not the rule.** Most modules need no service at all    |

At bounded-context level: `routes.ts` (13), `navigation.ts` (12), `*-icons.providers.ts` (12),
`types.ts` (12), `index.ts` (12).

`list-config.ts` is a small generated const, not a class:

```typescript
export const TAG_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
```

---

## The `@aurora/` framework layer

Everything reusable across bounded contexts. Single barrel: `import { … } from '@aurora'`.

| Directory      | `.ts` files | What lives there                                                                                          |
| -------------- | ----------- | --------------------------------------------------------------------------------------------------------- |
| `modules/`     | 117         | `authentication`, `dashboard`, `graphql`, `health`, `lang`, `report-viewer`, `session`, `theme`, `widget` |
| `components/`  | 110         | Shared components + their `*.stories.ts` documentation                                                     |
| `composables/` | 39          | Stateful reusable logic                                                                                    |
| `lib/`         | 12          | Helpers and utilities                                                                                      |
| `pipes/`       | 7           | Shared pipes                                                                                                |
| `validators/`  | 6           | Reusable form validators                                                                                    |
| `directives/`  | 3           | Shared directives                                                                                           |
| `query-dsl/`   | 3           | Frontend mirror of the Aurora Query DSL types                                                               |

Working here means generalizing: ask "who else needs this?". Adding a component
to `@aurora/components/` also means authoring its story — see `catalyst-component-story-composer`.

---

## Routing Architecture

```
app.routes.ts
└── loadChildren → domains/admin/routes.ts
    └── loadComponent → admin/layout/layout.component.ts (sidebar shell)
        └── children:
            └── path: 'iam' → loadChildren → apps/iam/iam.routes.ts
                ├── path: 'users'     → users-list.component.ts
                └── path: 'users/:id' → users-detail.component.ts
```

### Key Patterns

- **Root routes** lazy-load entire domains
- **Domain routes** load the layout + lazy-load bounded contexts (14 `loadChildren` in `admin/routes.ts`)
- **Context routes** define module-level paths
- **Routed components** use `default export` for clean `loadComponent()` imports (71 of 72 list components)

---

## Adding a New Bounded Context — the CLI wires it for you

`catalyst generate front module` does the whole job. Besides emitting `apps/<bc>/`, it **patches
three existing files in place** so the context is reachable and styled:

| Patched file                              | Generator function                | What it inserts                        |
| ----------------------------------------- | --------------------------------- | -------------------------------------- |
| `domains/admin/routes.ts`                 | `declareFrontBoundedContext()`    | the lazy `loadChildren` route block    |
| `domains/admin/navigation-data.ts`        | `registerFrontNavigation()`       | the nav import + spread                |
| `layout/sidebar/nav-main.ts`              | `registerBcAggregatorInNavMain()` | the `<bc>Icons` import + `provideIcons` |

All three are invoked from `front.handler.ts`, on the ordinary generate path — not only by the
package installers. The `nav-main.ts` bootstrap is idempotent, so re-running is safe.

**Do not hand-write these three edits before running the generator, and do not "fix" them by hand
when they look unwired — regenerate.** They carry no `@aurora-catalyst-generated` header because
in-place patching never adds one; that absence is not evidence that they are yours to restructure.

Two files the old version of this skill referenced **do not exist**: there is no `apps/index.ts`
(navigation is aggregated in `navigation-data.ts`) and no `sidebar-data.ts` (the `NavItem`
interface lives in `layout/sidebar/types.ts`).

---

## Tests

188 `.spec.ts` files across the frontend, colocated next to the code they exercise. Split by area —
these are disjoint, so they add up:

| Area                        | Count | Notes                                                     |
| --------------------------- | ----- | --------------------------------------------------------- |
| `domains/admin/apps/**`     | 107   | Bounded-context modules                                    |
| `@aurora/**`                | 72    | 34 in `modules/`, 26 in `components/`, the rest elsewhere  |
| rest of `src/app/**`        | 9     | Shell, layout, sidebar                                     |

**The framework layer is genuinely tested** — 72 specs, more than a third of the total. Do not assume
`@aurora/` is uncovered.

Within `apps/`, specs sit wherever the code sits: next to a component in `features/`, next to a
resolver in `data-access/`, at module root, and inside `ui/` or `dialogs/`. There is no separate test
tree. Of the 21 `*.derive.ts` files, each has a `*.derive.spec.ts` beside it.

`*.derive.ts` exists precisely so logic can be tested without the Angular compiler. When a component
grows testable logic, extracting it to a `derive.ts` is the established move.

---

## Decision Tree: Where to Put Code?

```
Adding a new business entity/module?
  → Prefer `catalyst generate`: declare it in blueprint/<bc>/<module>.module.yaml first
  → It emits features/ + data-access/ + columns.ts + index.ts

Adding a new bounded context?
  → catalyst generate emits apps/[name]/ AND patches the three integration points
  → Do not wire routes.ts / navigation-data.ts / nav-main.ts by hand

Adding a new domain (e.g. public, customer portal)?
  → Create domains/[name]/ with its own layout and routes.ts
  → Add the lazy route in app.routes.ts

Logic worth unit-testing inside a component?
  → Extract it to data-access/[module].derive.ts (pure, no Angular imports)

A screen that is not list+detail (dashboard, workbench)?
  → features/[something].page.ts, not *-list/*-detail.component.ts

A GraphQL operation whose response is not a CRUD entity?
  → data-access/[something].fetcher.ts — inject Apollo directly

Something reusable across bounded contexts?
  → src/@aurora/ (the platform layer) — components, composables, pipes, validators
  → A new @aurora/components/ entry also needs its *.stories.ts

A hand-written screen the assistant should read?
  → Contribute its sections to @aurora/modules/screen-context — see its README

Modifying the sidebar or header?
  → layout/sidebar/ or layout/site-header.ts

Modifying grid columns for a module?
  → [module].columns.ts   (NOT "columns-config.ts" — that file does not exist)

Adding a new route to an existing context?
  → [context].routes.ts

Modifying the navigation menu for a context?
  → [context].navigation.ts (generated) — regenerate rather than hand-edit when possible
```

---

## Component Conventions

| Convention         | Rule                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Change detection   | NEVER set explicitly (`OnPush` is default in Angular 22); use `Eager` only for cells reading in-place-mutated state |
| State              | Use `signal()`, `computed()`, `input()`, `output()`                                                                |
| Modules            | Standalone only — no `NgModule`                                                                                    |
| `standalone: true` | NEVER set explicitly (default in Angular 20+)                                                                      |
| Templates          | Inline for small, external for complex                                                                             |
| Exports            | `default export` for routed components                                                                             |
| Control flow       | `@if`, `@for`, `@switch` (native)                                                                                  |
| Injection          | `inject()` function, not constructor injection                                                                     |
| Forms              | Reactive forms only                                                                                                |

---

## `libs/ui/` — vendored, not frozen

56 directories, each with its own path alias — but one of them is `utils`, so there are
**55 actual components**. The Spartan CLI
manages them, but **they do get customized by hand** — the git history shows local fixes and even
added components.

The real constraint is not "never touch": it is that **a Spartan update overwrites local changes**,
so every customization must be re-applied afterwards. Mark customizations clearly and expect to
redo them. Prefer composing around a Helm component over editing it when both are viable.

---

## Path Aliases

| Alias                     | Resolves to                   | Usage                                       |
| ------------------------- | ----------------------------- | ------------------------------------------- |
| `@aurora`                 | `src/@aurora/index.ts`        | The whole framework layer, single barrel    |
| `@src/*`                  | `frontend/*`                  | See the gotcha below — NOT `frontend/src/*` |
| `environments/*`          | `src/environments/*`          | Environment config                          |
| `@public/*`               | `public/*`                    | Static assets, i18n JSON                    |
| `@spartan-ng/helm/<name>` | `libs/ui/<name>/src/index.ts` | One alias per Helm component                |

**`@src/*` gotcha:** it maps to `./*` with no `baseUrl`, so it resolves against `frontend/`, not
`frontend/src/`. Reaching anything under `src/` therefore needs a doubled segment — this is what the
real imports look like:

```typescript
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import { useGraphqlFind, useGraphqlCreate } from '@aurora';
import { environment } from '@src/src/environments/environment';
```

There is no bare `useGraphql` export; the composables are named per operation
(`useGraphqlFind`, `useGraphqlGet`, `useGraphqlCreate`, `useGraphqlUpdate`, `useGraphqlDelete`,
`useGraphqlPaginate`, `useGraphqlDetail`, …). See `catalyst-data-layer` for picking between them.

---

## Quick Navigation Commands

```bash
# Is this file emitted by the generator? (absence of the header does NOT mean hand-written)
head -3 <file> | grep -q "@aurora-catalyst-generated" && echo generated || echo "check the generator"

# Every file of a module
fd "users" src/app/domains/admin/apps/

# List bounded contexts
ls src/app/domains/admin/apps/

# The three CLI-patched integration points
bat src/app/domains/admin/routes.ts \
    src/app/domains/admin/navigation-data.ts \
    src/app/domains/admin/layout/sidebar/nav-main.ts

# Spartan components available
ls libs/ui/
```

---

## Related Skills

| Skill                               | When                                                            |
| ----------------------------------- | ----------------------------------------------------------------- |
| `catalyst-data-layer`               | Reading or mutating server data from any of these files           |
| `catalyst-component-catalog`        | Composing a screen out of `@aurora/components`                    |
| `catalyst-component-story-composer` | Adding or updating a component in `@aurora/components`            |
| `catalyst-data-table-management`    | Columns, cells, sorting, filtering                                |
| `catalyst-form-composer-auditor`    | Composing or auditing a detail/form component                     |
| `transloco-i18n`                    | Translations, scopes, language switching                          |
| `spartan`                           | Brain/Helm components under `libs/ui/`                            |
| `catalyst-cli` (monorepo root)      | `catalyst generate`, `.origin` reconciliation, schema-first flow   |
