## ADDED Requirements

### Requirement: Generated resolvers and routes follow the frontend exclusion of the reads
The frontend module resolvers and the routes the generator inserts SHALL reference only the artifacts the same YAML emits. When `paginate` is excluded for the `ui` layer (plain string or a layer-qualified entry whose `layers` include `ui`), the module SHALL emit no list resolver and the generator SHALL insert no list route, and the module SHALL emit no list component. When `findById` is excluded for the `ui` layer, the module SHALL emit no detail resolver and no detail component, and the generator SHALL insert no detail route at all (`/new`, `/edit/:id` and their i18n variants), because every detail route loads the detail component; an i18n new resolver that would read the row by id falls back to the plain new resolver. The list component SHALL offer no New or Edit affordance when `findById` is excluded for `ui`, and in dialog mode it SHALL then use the plain list composable instead of the aggregate shell and the module SHALL emit no form component. The generator SHALL remove, on regeneration, a list route it owns (one that loads this module's list component) when `paginate` becomes excluded for `ui`, and every detail route it owns when `findById` becomes excluded; a hand-written route at the same path SHALL stay. When the module's columns file is excluded through `excludedFiles`, the resolvers SHALL neither import it nor reference what it exports. The new resolver and the `/new` route keep following `create` as well, as before.

#### Scenario: paginate excluded from the frontend
- **WHEN** a module declares `{ operation: paginate, layers: [rest, graphql, ui] }` in view mode with `create` allowed
- **THEN** its resolvers file exports no list resolver, the module emits no list component and its features barrel exports none, the routes contain no list route for the module and no import of a list resolver, and the `/new` route is still inserted

#### Scenario: findById excluded from the frontend
- **WHEN** a module in view mode declares `findById` excluded for the `ui` layer
- **THEN** its resolvers file exports no detail resolver, the module emits no detail component, and the routes contain none of `/new`, `/new/:id/:langId`, `/edit/:id` and `/edit/:id/:langId` for the module
- **AND** its list component renders no New button and no edit action

#### Scenario: findById excluded in dialog mode
- **WHEN** a module in dialog mode declares `findById` excluded for the `ui` layer and keeps `paginate`
- **THEN** its list component is emitted over the plain list composable, with no aggregate shell, no detail config, no New button and no edit action
- **AND** the module emits no form component and its features barrel exports none

#### Scenario: findById excluded from rest only
- **WHEN** a module declares `{ operation: findById, layers: [rest] }`
- **THEN** the detail component, its routes and the dialog aggregate shell are emitted as before

#### Scenario: paginate becomes excluded on an already generated module
- **GIVEN** a routes file from an earlier generation that holds this module's list route, loading its list component, and its list resolver import
- **WHEN** the module is regenerated with `paginate` excluded for `ui`
- **THEN** that list route and the list resolver import are removed and the detail routes stay

#### Scenario: A hand-written route at the list path stays
- **GIVEN** a routes file holding a route at the module's list path whose `loadComponent` is not this module's list component
- **WHEN** the module is regenerated with `paginate` excluded for `ui`
- **THEN** that route is untouched

#### Scenario: findById becomes excluded on an already generated module
- **GIVEN** a routes file from an earlier generation that holds this module's `/new` and `/edit/:id` routes
- **WHEN** the module is regenerated with `findById` excluded for `ui`
- **THEN** both routes and the detail resolver import are removed

#### Scenario: Columns file excluded
- **WHEN** a module with a many-to-one relationship lists its `<module>.columns.ts` in `excludedFiles`
- **THEN** the generated resolvers import nothing from that file and contain no reference to its exports

#### Scenario: Every read excluded from the frontend
- **WHEN** a module excludes `paginate` and `findById` from `[rest, graphql, ui]` and keeps `create`
- **THEN** the resolvers file exports only the new resolver, with no dangling import
