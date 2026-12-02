# data-table-views-manager Specification

## Purpose
Lets the user of a route-owning list save, share, choose, update and delete named views of that
list (filter, sort and column layout), kept on the server, and marks which view is active and
whether the list still matches it.

## Requirements

### Requirement: The views manager is shown beside the search of a route-owning list when views are available

A route-owning list SHALL show the views manager next to its search box. The manager SHALL NOT be shown on an embedded list, an m2m manager or a selection dialog, nor when the application binds no views store (an application without `tools`), which is a valid configuration and not an error.

#### Scenario: Standalone list with tools

- **GIVEN** an application with the `tools` package
- **WHEN** the user opens `iam.tag.list` from its route
- **THEN** the views manager is shown next to the search box

#### Scenario: Embedded list

- **WHEN** a list is rendered with `mode="embed"` inside a detail view
- **THEN** no views manager is shown

#### Scenario: Application without tools

- **GIVEN** an application without the `tools` package
- **WHEN** the user opens a route-owning list
- **THEN** no views manager is shown and the list works as before

### Requirement: The selector groups the views and marks the active one

The selector SHALL list the views visible to the account for the list's `tableId` (BR-TOOLS-TABLE-VIEW-001) in two groups: «Mis vistas» (i18n key `TableViews.MyViews`) holds «Vista predeterminada» (`TableViews.DefaultView`) first and then the account's personal views; «Del equipo» (`TableViews.TeamViews`) holds the shared views. The active view SHALL be marked. The account's stored default row is never listed.

#### Scenario: Groups and default entry

- **GIVEN** the account has personal views `A` and `B` and sees a shared view `T`
- **WHEN** it opens the selector
- **THEN** «Mis vistas» shows «Vista predeterminada», `A` and `B`, and «Del equipo» shows `T`

#### Scenario: The stored default row is hidden

- **GIVEN** the account has a stored default row for the list (its active view pointer)
- **WHEN** it opens the selector
- **THEN** that row appears in neither group

#### Scenario: Active view is marked

- **WHEN** view `A` is the active view
- **THEN** the selector marks `A` as active and no other entry

#### Scenario: No view chosen

- **WHEN** no view has been chosen
- **THEN** «Vista predeterminada» is the active entry

### Requirement: «Vista predeterminada» is virtual and immutable

«Vista predeterminada» SHALL be the list's declared columns, no filter and the default sort. It SHALL NOT be stored, renamed, shared, updated or deleted. Choosing it SHALL clear the filter and the sort, reset the column state to the declared defaults and make it the active view.

#### Scenario: Choosing the default view

- **GIVEN** the list shows a filter, a sort and a customised column layout
- **WHEN** the user chooses «Vista predeterminada»
- **THEN** the filter and the sort are cleared, the columns return to the declared defaults, the search and the page are kept, and «Vista predeterminada» is marked active

#### Scenario: No edit or delete on the default view

- **WHEN** the user looks at «Vista predeterminada» in the selector
- **THEN** no edit or delete action is offered for it

### Requirement: Choosing a view applies its filter, sort and columns without touching search or page

Choosing a stored view SHALL apply its filter and its sort to the list's working state through the strict parser and its column layout to the column state, SHALL keep the current search, page and page size, SHALL record it as the active view in the URL and on the server, and SHALL fetch the list once with the applied state.

#### Scenario: View with filter, sort and columns

- **GIVEN** the user is on page 2 with search `acme`
- **WHEN** it chooses a view whose state holds a filter, the sort `-createdAt` and a column layout
- **THEN** the list is filtered and sorted as the view says, its columns follow the view's layout, the search is still `acme`, the page is still 2, the URL carries `view=<id>`, and one fetch runs

#### Scenario: The applied columns become the column state

- **WHEN** the user chooses a view with a column layout
- **THEN** that layout becomes the column state of the list for the browser tab session, as any manual column change does; no column layout is saved on the server except inside a stored view

#### Scenario: The active view's columns apply in a new session

- **GIVEN** an account whose active view `A` holds a column layout
- **WHEN** the user opens the list with no params in a new session
- **THEN** the list's columns follow `A`'s column layout, through the same path as choosing `A`

#### Scenario: View without columns

- **WHEN** the user chooses a view whose state has no column layout
- **THEN** the filter and sort are applied and the column state is left as it was

#### Scenario: Relation filter in a view

- **WHEN** the chosen view's filter holds a relation leaf whose ids all exist
- **THEN** the list waits for the id lookup, shows the names in the filter chip and fetches once, already filtered

### Requirement: A view with invalid parts is applied without them and the user is warned

When a chosen view holds a filter the parser rejects (including a relation id that no longer exists), the WHOLE filter SHALL be discarded with a view-specific notice (`TableViews.InvalidFilterDiscarded`), never the link notice. An invalid sort SHALL be dropped with the usual notice. Column ids the list does not have SHALL be dropped with a notice (`TableViews.UnknownColumnsDropped`); declared columns missing from the view keep their declared visibility.

#### Scenario: Filter on a column that is no longer filterable

- **WHEN** the user chooses a view whose filter has a leaf on a column that is no longer filterable
- **THEN** no filter is applied, the view-specific notice is shown, and the sort and columns of the view are still applied

#### Scenario: Relation id that no longer exists

- **WHEN** the chosen view's filter holds a relation leaf with an id that no longer exists
- **THEN** the whole filter is discarded with the view-specific notice and the only fetch runs without it

#### Scenario: Unknown column ids

- **WHEN** the chosen view's column layout names a column the list no longer has
- **THEN** that id is ignored, the other columns follow the view, and a notice tells the user some columns were ignored

#### Scenario: Declared sticky columns stay pinned

- **WHEN** the chosen view's layout leaves a column declared `sticky` unpinned
- **THEN** that column stays pinned, because declared sticky columns are hard locks (`data-table-user-pinning`)

### Requirement: The selector marks the active view as modified when the list differs from it

The selector SHALL mark the active view as modified when the current filter, sort or column layout differs from the active view's state. Both sides SHALL be compared in the same normalized form. Search, page, page size and the `view` param SHALL NOT count. For «Vista predeterminada» the reference is no filter, the default sort and the declared columns.

#### Scenario: Changing the sort after choosing a view

- **GIVEN** view `A` is active and the list matches it
- **WHEN** the user sorts by another column
- **THEN** the selector marks `A` as modified

#### Scenario: Search and page do not count

- **GIVEN** view `A` is active and the list matches it
- **WHEN** the user types a search and moves to page 3
- **THEN** `A` is not marked as modified

#### Scenario: Back to the view's state

- **GIVEN** view `A` is marked as modified because the user hid a column
- **WHEN** the user shows that column again
- **THEN** the modified mark disappears

#### Scenario: Default view modified

- **GIVEN** «Vista predeterminada» is active
- **WHEN** the user adds a filter
- **THEN** «Vista predeterminada» is marked as modified

### Requirement: «Guardar vista actual…» saves the current state as a new view

«Guardar vista actual…» (`TableViews.SaveCurrent`) SHALL open a dialog that asks the name and shows a summary of what will be saved: the filter, the sort (with its direction) and the number of visible columns. The new view SHALL store the current filter, sort and column layout, never the search, page or page size, and SHALL become the active view.

#### Scenario: Save a personal view

- **WHEN** the user opens «Guardar vista actual…», types `Open invoices` and confirms
- **THEN** a personal view named `Open invoices` is stored with the current filter, sort and columns, it appears in «Mis vistas» and it is the active view

#### Scenario: The summary shows the content

- **WHEN** the dialog opens over a list filtered by status and sorted by date descending
- **THEN** the dialog describes that filter, that sort with its direction and the number of visible columns

#### Scenario: Name is required

- **WHEN** the user tries to confirm with an empty name
- **THEN** nothing is saved and the dialog stays open

### Requirement: Sharing is offered only to an account with the share permission and a direct tenant

The dialog SHALL offer «Compartir con el equipo» (`TableViews.ShareWithTeam`) only when the account holds `tools.tableView.share` and has at least one direct tenant (BR-TOOLS-TABLE-VIEW-002). It SHALL show a tenant selector only when the account has more than one direct tenant; with one, that tenant is used. Direct tenants never include descendants.

#### Scenario: No share permission

- **GIVEN** an account without `tools.tableView.share`
- **WHEN** it opens the save dialog
- **THEN** no share switch is shown and the view is saved as personal

#### Scenario: One direct tenant

- **GIVEN** an account with `tools.tableView.share` and one direct tenant `T`
- **WHEN** it saves a view with «Compartir con el equipo» on
- **THEN** no tenant selector is shown and the view is shared in `T`

#### Scenario: Several direct tenants

- **GIVEN** an account with `tools.tableView.share` and direct tenants `T1` and `T2`
- **WHEN** it turns «Compartir con el equipo» on
- **THEN** a tenant selector offering `T1` and `T2` is shown and the view is shared in the chosen one

#### Scenario: No direct tenant

- **GIVEN** an account with `tools.tableView.share` and no direct tenant
- **WHEN** it opens the save dialog
- **THEN** no share switch is shown

### Requirement: «Guardar cambios en la vista» updates the active view through the same dialog

When the active view is a stored view the account may edit and the list differs from it, the manager SHALL offer «Guardar cambios en la vista» (`TableViews.SaveChanges`). It SHALL open the save dialog filled with the view's name, sharing and tenant, and confirming SHALL replace the view's state with the current filter, sort and columns. The share switch and tenant selector SHALL only be offered to the owner.

#### Scenario: Owner saves changes

- **GIVEN** the owner's view `A` is active and marked as modified
- **WHEN** the owner chooses «Guardar cambios en la vista» and confirms
- **THEN** `A` stores the current filter, sort and columns and is no longer marked as modified

#### Scenario: Rename while saving changes

- **WHEN** the owner changes the name in the dialog and confirms
- **THEN** `A` is stored with the new name

#### Scenario: Sudo saves changes of another account's shared view

- **GIVEN** an account holding `iam.sudo` with another account's shared view active
- **WHEN** it chooses «Guardar cambios en la vista»
- **THEN** the dialog offers the name and shows the content, but no share switch or tenant selector

#### Scenario: Not offered on the default view

- **WHEN** «Vista predeterminada» is active and modified
- **THEN** only «Guardar vista actual…» is offered

### Requirement: Edit and delete are offered only to whoever may change the view

Edit and delete actions SHALL be shown for a view only when the account owns it, or when the account holds `iam.sudo` and the view is a shared view of another account or without owner (BR-TOOLS-TABLE-VIEW-003). The server keeps enforcing the rule.

#### Scenario: Shared view of another account

- **GIVEN** an account without `iam.sudo`
- **WHEN** it sees a shared view owned by another account
- **THEN** no edit or delete action is shown for it

#### Scenario: Sudo on a shared view of another account

- **GIVEN** an account holding `iam.sudo`
- **WHEN** it sees a shared view owned by another account
- **THEN** edit and delete actions are shown for it

#### Scenario: Owner

- **WHEN** an account sees one of its own views
- **THEN** edit and delete actions are shown for it

### Requirement: Deleting a view asks for confirmation and warns about shared views

Deleting a view SHALL ask for confirmation. For a shared view the confirmation SHALL warn that other users will stop seeing it. Deleting the active view SHALL make «Vista predeterminada» the active view without changing the list's filter, sort or columns.

#### Scenario: Delete a personal view

- **WHEN** the owner asks to delete its personal view `A` and confirms
- **THEN** `A` is deleted and disappears from the selector

#### Scenario: Delete a shared view

- **WHEN** the owner asks to delete its shared view `T`
- **THEN** the confirmation warns that other users will stop seeing it, and `T` is deleted only after confirming

#### Scenario: Cancel

- **WHEN** the user cancels the confirmation
- **THEN** nothing is deleted

#### Scenario: Delete the active view

- **GIVEN** view `A` is active
- **WHEN** the owner deletes `A`
- **THEN** «Vista predeterminada» becomes the active view and the list keeps its current filter, sort and columns

### Requirement: An active view that is no longer available falls back to «Vista predeterminada» with a notice

When the account's own active view is not among the views visible to the account, the list SHALL clear its filter and sort, make «Vista predeterminada» the active view on the server and in the URL, and show a notice (`TableViews.ActiveViewUnavailable`). Columns are kept. A `view` is the account's own when it equals its active view on the server (e.g. after a reload) or the view chosen in this session; any other is a link's: see «A shared link names a view the recipient cannot see».

#### Scenario: Active view deleted by another account

- **GIVEN** the user's active view is a shared view that another account deleted
- **WHEN** the user opens the list
- **THEN** a notice says the view is no longer available, the filter and sort are cleared, the columns are kept, and «Vista predeterminada» is active

#### Scenario: Active view deleted, then the page is reloaded

- **GIVEN** the user chose a shared view `A` (the server holds it as active and the URL carries `view=A`) and its owner then deleted it
- **WHEN** the user reloads the page
- **THEN** the list falls back as in «Active view deleted by another account»: a notice, filter and sort cleared, and «Vista predeterminada» recorded as active on the server

#### Scenario: Saved views fail to load

- **GIVEN** the saved views of the list cannot be loaded
- **WHEN** the list opens
- **THEN** the notice `TableViews.ViewsUnavailable` («No se pudieron cargar las vistas guardadas.») is shown, the list stops waiting for the views and fetches with its current state

#### Scenario: Active view no longer shared with the account

- **GIVEN** the user's active view was unshared by its owner
- **WHEN** the user opens the list
- **THEN** the same fallback and notice apply
