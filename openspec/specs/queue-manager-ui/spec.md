# queue-manager-ui Specification

## Purpose
TBD - created by syncing change add-queue-manager-bc. Update Purpose after archive.

## Requirements

### Requirement: The UI is built exclusively from Spartan UI components

The panel SHALL be built only from Spartan UI components (discovered through the spartan MCP) and Aurora's existing data-table composables, and MUST NOT reinvent any primitive that Spartan already provides; bespoke markup/CSS is limited to layout and composition.

#### Scenario: A needed primitive maps to a Spartan component

- **WHEN** the UI needs a table, tabs, dialog, drawer, badge, dropdown menu, confirmation, input, progress, or empty/loading state
- **THEN** the corresponding Spartan component (table/tabs/dialog/sheet/badge/dropdown-menu/alert-dialog/input/progress/empty/skeleton) is used rather than a hand-built equivalent

### Requirement: Queue list with Redis KPIs

The queue list SHALL present Redis KPI tiles (memory usage with percentage, peak memory, fragmentation ratio, connected and blocked clients, plus version/mode/OS/uptime) above a filterable table with one row per queue, per-status count columns, a paused badge, and a borderless per-row actions control on the left.

#### Scenario: An operator scans queue health and filters

- **WHEN** the operator opens the panel and types in the filter
- **THEN** the Redis KPIs are shown and the queue table narrows to queues matching the filter

### Requirement: Queue detail with status tabs and job drawer

The queue detail SHALL show status tabs with per-status counts and a paginated job table, and opening a job MUST reveal a drawer containing a lifecycle timeline (added → started by worker → finished), the Datos/Opciones/Registros/Error sub-tabs, and per-job actions.

#### Scenario: An operator inspects a job

- **WHEN** the operator selects a job row
- **THEN** a drawer opens with the job's lifecycle timeline, its data/options/logs/error tabs, and retry/promote/delete actions

### Requirement: Duplicate and edit-data dialog

The panel SHALL provide a dialog to duplicate a job (editable name, data and options) and to edit a job's data (data only), and it MUST warn that a manually injected job bypasses the originating BC's inbox (e.g. it will have no `SapEventLog` row for the SAP queue).

#### Scenario: The dialog warns about inbox bypass

- **WHEN** the operator opens the duplicate or edit-data dialog for a SAP-queue job
- **THEN** the dialog shows the editable JSON fields and a warning that the job is injected below the inbox (no audit row, no dedupe)

### Requirement: Live updates via polling

The panel SHALL refresh live data by polling (around every 3–5 seconds) the Redis KPIs, the queue list and the active status tab, and MUST pause polling while the browser tab is hidden.

#### Scenario: Polling pauses on a hidden tab

- **WHEN** the browser tab loses visibility
- **THEN** the panel stops polling until the tab is visible again

### Requirement: Controls are permission-gated

Navigation entry and every action control SHALL be gated by the user's `queue-manager.*` permissions, so that controls a user cannot perform are hidden or disabled.

#### Scenario: A read-only user sees no mutating controls

- **WHEN** a user holds only `queue-manager.read`
- **THEN** the panel renders read-only, with retry/pause/clean/obliterate/add/duplicate/edit controls hidden or disabled
