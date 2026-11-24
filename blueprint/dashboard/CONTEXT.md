# Dashboard

## Purpose

Persists the personal dashboard of each user: which widgets sit on it and where. The bounded context stores a layout and its placed widgets; it does not know what a widget shows. Widgets are declared in code by the bounded contexts that own the data (`iam`, `o-auth`, `reporting`, `queue-manager`) and registered in the frontend through the `AURORA_WIDGET` token.

## Modules

| Module | Responsibility |
|--------|----------------|
| layout | One dashboard layout per owner. Today the owner is always the authenticated account (`accountId`, taken from the JWT principal); `roleId` is reserved for role templates, whose resolution is not implemented. Owner invariant: BR-DASHBOARD-LAYOUT-001. Exposes only two custom operations, `my-layout` (read) and `save-my-layout` (replace); the generic CRUD transports are excluded in the YAML. |
| layout-item | One placed widget: `widgetId` (soft reference to a code-side widget declaration, no table) and its grid geometry (`x`, `y`, `cols`, `rows`, `sort`), plus the opaque per-instance `config` (BR-DASHBOARD-LAYOUT-002). Has no public transport at all: it is read and written only through the layout operations. |

## Dependencies

- **Uses**: `iam` only through the logical `accountId` / `roleId` columns (`avoidConstraint: true`, no physical foreign key, no cross-BC read). Frontend widgets from other bounded contexts are discovered at runtime through `AURORA_WIDGET`; the dashboard imports none of them.
- **Used by**: no bounded context calls it. The frontend screen is `/dashboard` (permission `dashboard.layout.access`), the single navigation item of the bounded context.

## Technical Notes

- **Operations**: `dashboardMyLayoutLayout` (query, `@Auth('dashboard.layout.get')`) and `dashboardSaveMyLayoutLayout` (mutation, `@Auth('dashboard.layout.update')`), each with a REST twin under `dashboard/layout/`. Both take the account from `@CurrentAccount()`; the payload never carries the owner.
- **Save is a wholesale replace (orchestration)**: `DashboardSaveMyLayoutLayoutHandler` resolves the principal's layout (creating it when missing), deletes every existing item through `DashboardDeleteLayoutItemByIdService` and re-creates the incoming ones through `DashboardCreateLayoutItemHandler`, so every item gets a new primary key on each save. The handler opens no transaction. Owner invariant: BR-DASHBOARD-LAYOUT-001; `config` pass-through: BR-DASHBOARD-LAYOUT-002.
- **Hand-maintained handlers**: `my-layout` and `save-my-layout` carry the `@aurora-catalyst-generated` header but are manually written; re-apply them after a regeneration (the header of each file lists what to restore).
- **Kept services**: the `layout-item` YAML excludes every handler and transport, but keeps `DashboardGetLayoutItemsService`, `DashboardDeleteLayoutItemByIdService`, `DashboardFindLayoutItemByIdService` and the create handler because `save-my-layout` reuses them.
- **Partial unique index**: `dashboard_layout_account_id_unique` on `account_id WHERE role_id IS NULL` lives in the Drizzle schema, not in the YAML (no `where` clause is expressible there). Do not drop it on a regeneration.
- **Frontend**: the screen is `features/dashboard.component.ts` (the `layout/` folder holds only `data-access`). Grid and tiles come from `@aurora/modules/dashboard`; the catalog dialog (`widget-catalog-dialog.component.ts`) is shared by "add" and "reconfigure". Saving does not re-fetch the layout, so item ids on screen stay client-side until the next load. Editing is offered only at desktop width (`canEditByWidth`).
- **Widget contracts**: a widget with a configuration contract (`AuroraWidgetDef.config`) receives `config` and `reconfigure` as inputs; one without it receives exactly `def.inputs`. The framework types the config as `unknown` (HR-PORTS-001).
- **Seed**: `dashboard.seed.ts` registers the bounded context and its permissions with `roleIds: []`; roles are assigned by hand through IAM.
