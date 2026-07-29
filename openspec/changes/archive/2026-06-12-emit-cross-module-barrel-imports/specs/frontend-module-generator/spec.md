# frontend-module-generator Delta Specification

## ADDED Requirements

### Requirement: Cross-module references are emitted as barrel imports

Generated frontend code SHALL reference symbols of OTHER modules exclusively through the target module's barrel (`../../<targetMod>` same-BC, `../../../<targetBc>/<targetMod>` cross-BC) or through a public sub-barrel of the target module — never through a deep path to an implementation file. This applies to every cross-module emission site: the resolver's target list-config imports and the detail component's target columns, list-config, and embedded child list component imports. Imports of the module's OWN files keep their current relative form (same-unit imports are not governed).

#### Scenario: resolver imports the target list-config via the module barrel

- **WHEN** a module with a relational property targeting `iam/permission` (same BC) generates its resolvers file
- **THEN** the emitted import is `import { PERMISSION_LIST_CONFIG } from '../../permission';` and no `data-access/` segment appears in any cross-module specifier

#### Scenario: cross-BC target resolves to the cross-BC barrel

- **WHEN** a module in BC `iam` has a relational property targeting `o-auth/client`
- **THEN** the emitted import specifier is `../../../o-auth/client`

#### Scenario: detail component imports target columns and list-config via the module barrel

- **WHEN** a detail component emits a grid widget for a relational property targeting `iam/permission`
- **THEN** the emitted imports for `getPermissionStandaloneColumns` and `PERMISSION_LIST_CONFIG` use the specifier `../../permission`

#### Scenario: two relational properties targeting the same module share one import

- **WHEN** a module has two relational properties both targeting `iam/permission`
- **THEN** the resolvers file emits a single import statement from `../../permission` carrying both named symbols

### Requirement: Module barrel exports the list-config

The generated module barrel (`index.ts`) SHALL export the module's list-config alongside the existing graphql, resolvers, and columns exports, so sibling modules can consume it without deep paths.

#### Scenario: barrel content after generation

- **WHEN** a module generates its `index.ts`
- **THEN** it contains `export * from './data-access/<mod>.list-config';` in addition to the graphql, resolvers, and columns exports

### Requirement: Every module emits a `features/index.ts` embeddable-surface barrel

The generator SHALL emit `features/index.ts` for every module, in every `detailMode` cell, exporting ONLY the list component (`export * from './<mod>-list.component';`). Form and detail components MUST NOT be exported there: they are consumed exclusively by the route writer's deliberate lazy deep `import()`, and exposing them on a barrel would invite static imports that merge route chunks. The file is generated and fully rewritten per regen (no preservation regions).

#### Scenario: features barrel content

- **WHEN** a module generates in either `detailMode`
- **THEN** `features/index.ts` exists and exports the list component and nothing else

#### Scenario: detail component embeds a child list via the features sub-barrel

- **WHEN** a detail component embeds the child list of a one-to-many relation targeting `iam/permission`
- **THEN** the emitted import is `import { PermissionListComponent } from '../../permission/features';`

#### Scenario: lazy route imports are unaffected

- **WHEN** the route writer generates `<bc>.routes.ts`
- **THEN** `loadComponent` keeps its deep lazy `import('./<mod>/features/<mod>-list.component')` form (deliberate per-screen chunking; out of this requirement's scope)
