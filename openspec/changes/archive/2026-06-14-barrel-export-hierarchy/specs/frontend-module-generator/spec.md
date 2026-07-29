# frontend-module-generator Delta Specification

## MODIFIED Requirements

### Requirement: Cross-module references are emitted as barrel imports

Generated frontend code SHALL reference symbols of OTHER modules exclusively through the target module's barrel (`../../<targetMod>` same-BC, `../../../<targetBc>/<targetMod>` cross-BC) or through a public sub-barrel of the target module — never through a deep path to an implementation file. This applies to every cross-module emission site: the resolver's target list-config imports and the detail component's target columns, list-config, and embedded child list component imports. The embedded child list component SHALL be imported as a NAMED import (`import { <Mod>ListComponent } from '../../<childMod>/features'`), NOT as a default import — the target's `features` sub-barrel re-exports the component's default export under that named binding (see "Every module emits a `features/index.ts` embeddable-surface barrel"). Imports of the module's OWN files keep their current relative form (same-unit imports are not governed).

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

#### Scenario: detail component embeds a child list as a NAMED import

- **WHEN** a detail component embeds the child list of a `grid-elements-manager` relation targeting `iam/tag` (same BC)
- **THEN** the emitted import is `import { TagListComponent } from '../../tag/features';` (named, NOT `import TagListComponent from '../../tag/features';`)
- **AND** the cross-BC variant uses the specifier `../../../<childBc>/<childMod>/features`

### Requirement: Module barrel exports the list-config

The generated module barrel (`index.ts`) SHALL compose the module's leaf barrels rather than reaching into implementation files. It SHALL emit `export * from './data-access';`, `export * from './features';`, and `export * from './<mod>.columns';`, so every public symbol of the data-access layer (graphql, list-config, detail-config, resolvers), the feature layer (list/detail/form/embed/cell components), and the columns surfaces through the single module barrel. The barrel MUST NOT `export *` directly from a data-access implementation file (`./data-access/<mod>.graphql`, `./data-access/<mod>.list-config`, `./data-access/<mod>.resolvers`); those are composed by the `data-access` leaf barrel.

The generator SHALL emit a `data-access/index.ts` leaf barrel that `export *`s the data-access files the module emits (`<mod>.graphql`, `<mod>.list-config`, `<mod>.detail-config`, `<mod>.resolvers`). Pivot modules — which do not emit the module `index.ts` nor the `resolvers` file — MUST exclude `data-access/index.ts` from emission to avoid a dangling re-export (TS2307).

#### Scenario: module barrel composes the leaf barrels

- **WHEN** a module generates its `index.ts`
- **THEN** it contains `export * from './data-access';`, `export * from './features';`, and `export * from './<mod>.columns';`
- **AND** it does NOT contain a direct `export * from './data-access/<mod>.graphql'` (or `.list-config` / `.resolvers`)

#### Scenario: data-access leaf barrel content

- **WHEN** a (non-pivot) module generates its `data-access/index.ts`
- **THEN** it contains `export * from './<mod>.graphql';`, `export * from './<mod>.list-config';`, `export * from './<mod>.detail-config';`, and `export * from './<mod>.resolvers';`

#### Scenario: pivot modules exclude the data-access leaf barrel

- **WHEN** a pivot module is generated (which excludes the module `index.ts`, `<mod>.columns.ts`, and `<mod>.resolvers.ts`)
- **THEN** `data-access/index.ts` is NOT emitted (it would `export *` a non-emitted `resolvers` file and dangle)

### Requirement: Every module emits a `features/index.ts` embeddable-surface barrel

The generator SHALL emit `features/index.ts` for every module, in every `detailMode` cell. Because the list and detail components are `export default class` (route targets consumed by the route writer's lazy `import()`), and `export *` does NOT re-export a default binding, the barrel SHALL re-export those defaults AS NAMED so upstream `export *` aggregation (the module barrel) composes them: `export { default as <Mod>ListComponent } from './<mod>-list.component';`, and — only in `view` detailMode, where the detail component is emitted — `export { default as <Mod>DetailComponent } from './<mod>-detail.component';`. The barrel SHALL ALSO `export *` the genuinely named feature components that exist for the module (the form component always; the form-embed component when `embedSupport: true`; the list-actions-cell component). The components keep their own `export default` / `export class` at their files unchanged — the default lives at the file for lazy routing, the barrel re-exposes it under a named binding for composition. The file is generated and fully rewritten per regen (no preservation regions).

#### Scenario: features barrel re-exports route targets as named (view mode)

- **WHEN** a module generates in `view` detailMode
- **THEN** `features/index.ts` contains `export { default as <Mod>ListComponent } from './<mod>-list.component';` and `export { default as <Mod>DetailComponent } from './<mod>-detail.component';`
- **AND** it does NOT contain `export * from './<mod>-list.component';` (which would forward no binding)

#### Scenario: features barrel omits the detail re-export in dialog mode

- **WHEN** a module generates in `dialog` detailMode (the detail component is not emitted)
- **THEN** `features/index.ts` re-exports `<Mod>ListComponent` as named but does NOT export `<Mod>DetailComponent` (no dangling re-export)

#### Scenario: features barrel exports the named feature components

- **WHEN** a module with `embedSupport: true` generates its `features/index.ts`
- **THEN** it `export *`s the form, form-embed, and list-actions-cell components alongside the named-re-exported list (and detail in view mode)

#### Scenario: lazy route imports and component export style are unaffected

- **WHEN** the route writer generates `<bc>.routes.ts`
- **THEN** `loadComponent` keeps its deep lazy `import('./<mod>/features/<mod>-list.component')` form, resolving the component's `export default` (the file-level default export is unchanged; out of this requirement's scope)
