## ADDED Requirements

### Requirement: Catalog preselects the report named in the URL

The reporting catalog screen SHALL read an optional `reportId` query parameter on load and, once
the catalog has loaded, select the report with that id exactly as if the user had clicked its card
(the viewer renders it in the right panel and executes it with its stored defaults). The parameter
MUST carry only the report id: no period, filter or sort travels in the URL. An id that is not in
the account's catalog MUST select nothing, leaving the viewer in its initial state.

#### Scenario: Link opens the catalog with the report selected

- **WHEN** the user navigates to `/reporting?reportId=R` and R is in the account's catalog
- **THEN** the catalog loads with R selected and its viewer rendered and executed with R's stored defaults

#### Scenario: Report not in the catalog

- **WHEN** the user navigates to `/reporting?reportId=X` and X is not in the account's catalog
- **THEN** no report is selected and the viewer shows its initial state

#### Scenario: No parameter

- **WHEN** the user navigates to `/reporting` with no `reportId`
- **THEN** the catalog behaves exactly as before this change
