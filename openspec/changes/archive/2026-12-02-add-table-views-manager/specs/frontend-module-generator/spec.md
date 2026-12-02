# Spec Delta

## ADDED Requirements

### Requirement: The list template mounts the views manager in standalone mode

The `<mod>-list.component.ts` template SHALL emit the views manager next to the search box of the toolbar, bound to the list's `tableId`, its working-state binding, its column toggle and its filterable columns. A list that supports embedding SHALL render it only while `mode() === 'standalone'`. The template SHALL NOT decide whether views exist: the manager shows nothing when the application binds no views store.

#### Scenario: Standalone list

- **WHEN** the codegen processes module `tag` of bounded context `iam`
- **THEN** the emitted `tag-list.component.ts` renders the views manager beside `<au-table-search>`, bound to `iam.tag.list`

#### Scenario: Embed-capable list in embed mode

- **WHEN** the emitted list of an embed-capable module runs with `mode() === 'embed'`
- **THEN** no views manager is rendered

### Requirement: The list template shows the loading state while the working state is pending

The `<mod>-list.component.ts` template SHALL bind the table's loading state to the paginated table's loading OR the working-state binding's pending flag, for every module, so a first fetch that waits for the active view, a deferred filter or a deferred search shows the loading state instead of an empty table.

#### Scenario: Module without custom fields

- **WHEN** the codegen processes a module with no custom fields
- **THEN** the emitted `<au-data-table>` receives `[loading]` from both the paginated table and the binding's pending flag

#### Scenario: First fetch waits for the active view

- **WHEN** an emitted list is entered with no params in a new session of an application with `tools`
- **THEN** the table shows its loading state until the active view is applied and fetched
