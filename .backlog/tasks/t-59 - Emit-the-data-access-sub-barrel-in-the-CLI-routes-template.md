---
id: T-59
title: Emit the data-access sub-barrel in the CLI routes template
status: To Do
assignee: []
created_date: '2026-09-10 22:44'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
dependencies: []
references:
  - T-45
priority: medium
type: bug
ordinal: 62000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The CLI routes template emits the resolver import by deep path, which HR-BARRELS-003 (soon HR-BARRELS-004) reports. Measured on a clean main, 2026-09-11: 57 findings across 10 generated `*.routes.ts` files (biller 13, production-planning 12, tools 7, o-auth 6, iam 6, business-partner-portal 6, sap-integration 3, common 2, northwind 1, hub 1).

Emitted today, in `frontend/src/app/domains/admin/apps/tools/tools.routes.ts`:

    import {
      customFieldDefinitionDetailResolver,
      customFieldDefinitionListResolver,
      customFieldDefinitionNewResolver,
    } from './custom-field-definition/data-access/custom-field-definition.resolvers';

FIX: emit the `data-access` SUB-BARREL, not the file:

    } from './custom-field-definition/data-access';

DO NOT EMIT THE MODULE BARREL. `./custom-field-definition/index.ts` re-exports `./features`, so a static import from it would pull every feature component of that module into the routes chunk — the eager-payload regression the rule exists to prevent, and the same trap T-45 documented for lazy-route imports. The `data-access` sub-barrel is a legitimate barrel form under the rule's case 2 (a folder with its own `index.ts` exposing a bounded surface), and it costs nothing extra: the resolvers already import `detail-config` and `list-config` themselves, so the sub-barrel adds only the `.graphql` module beside them.

SCOPE: the routes template under `packages/cli/`. The module barrel and the `data-access` sub-barrel are already generated correctly and need no change. The dynamic `loadComponent: () => import('./<module>/features/<x>.component')` imports stay EXACTLY as they are — T-45 exempted that form on purpose, and routing them through a barrel would break per-route code splitting.

FRAMEWORK MODE. This task edits the generator. Switch with `/catalyst-dev-mode framework` before working it. Verify the change by regenerating a module and reading the emitted file, not only by unit test.

Related observation, NOT in scope: `custom-field-definition.resolvers.ts:21` imports a SIBLING module's barrel (`'../../custom-field-group'`), which drags that module's feature components into the same chunk. That is a second eager-payload leak in generated data-access code, with its own cause and its own template. Raise it separately if it proves real.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The routes template emits the resolver import from the module data-access sub-barrel, never from the resolvers file and never from the module barrel
- [ ] #2 The dynamic loadComponent import() specifiers are byte-identical to what the template emits today
- [ ] #3 A regenerated tools.routes.ts produces zero HR-BARRELS findings, and pnpm hr:lint-barrels drops the 57 generated routes findings to zero
- [ ] #4 pnpm cli:test passes
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
