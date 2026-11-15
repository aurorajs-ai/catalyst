---
route: /reporting/report
---

# Report definitions

Every report that appears in the [Reports catalog](/manual/reporting.report-catalog) has its definition here: name, description, owner, update frequency and the data it shows. The reports come with the application: this screen does not create new reports. People who administer the catalog use this screen; it opens from **Report definitions**, inside **Report manager** in the side menu. It does not run reports: to see the result of a report, open **Reports**.

The list and the edit dialog work like the rest of the application: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios). The category of each report is administered in [Report categories](/manual/reporting.report-category).

The list shows, among others, the columns **DefinitionKey**, **Name**, **Description**, **Owner**, **UpdateFrequency**, **IsSystem**, **Visibility**, **LastRunAt** and **LastRowCount**. When there are no definitions, it shows **No reports found.**

## Change a report definition

1. In the row of the report, open the actions menu and choose **Edit**.
2. In the **Edit Report** dialog, change **Description**, **Owner** or **UpdateFrequency** (next table).
3. Click **Save**.

The message **Saved successfully** appears, the dialog closes and the list refreshes. **Save** only becomes active once you have changed something and the required fields are filled in.

| Field | What it is |
| --- | --- |
| **DefinitionKey** | Identifies the data query the report is based on. It shows disabled: you cannot change it. |
| **Name** | It is the name on the card of the report in the catalog. It shows disabled: you cannot change it. |
| **Description** | Free text describing what the report shows; it appears in the popover of the card. |
| **Owner** | Up to 128 characters. Team or person responsible for the report; informational only. |
| **UpdateFrequency** | Up to 64 characters, for example `daily` or `weekly`. It is an informational label: it does not schedule any update. |
| **IsSystem** | Marks the reports that come with the application. It shows disabled: you cannot change it. |
| **Selection** | The columns, measures, filters and order the report shows. It shows as read-only text. |

The changes show in the [catalog](/manual/reporting.report-catalog) the next time it is opened.

The list also shows **Visibility**, **LastRunAt** and **LastRowCount**. The application fills them in and they do not appear in the edit dialog: **LastRunAt** and **LastRowCount** are the date of the last run and the rows it returned, and the catalog shows them in the popover of the report.

## Delete a definition

1. In the row of the report, open the actions menu and choose **Delete**.
2. Confirm in the warning dialog: *Are you sure you want to delete "name"? This action cannot be undone.*

**Deleted successfully** appears and the report disappears from the list and from the catalog. [Dashboard](/manual/dashboard.layout) widgets that showed it warn that the report is no longer available. See [Delete a row](/manual/general.02-listados#general.02-listados.delete-a-row).
