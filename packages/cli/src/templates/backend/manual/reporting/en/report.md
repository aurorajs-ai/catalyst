---
route: /reporting/report
---

# Report definitions

Every report that appears in the [Reports catalog](/manual/reporting.report-catalog) has its definition here: name, description, owner, update frequency and who can see it. People who administer the catalog use this screen; it opens from **Report definitions**, inside **Report manager** in the side menu. It does not run reports: to see the result of a report, open **Reports**.

The list and the edit dialog work like the rest of the application: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios). The category of each report is administered in [Report categories](/manual/reporting.report-category).

The list shows, among others, the columns **DefinitionKey**, **Name**, **Description**, **Owner**, **UpdateFrequency**, **IsSystem**, **Visibility**, **LastRunAt** and **LastRowCount**. When there are no definitions, it shows **No reports found.**

## Change a report definition

1. In the row of the report, open the actions menu and choose **Edit**.
2. In the **Edit Report** dialog, change the fields you need (next table).
3. Click **Save**.

The message **Saved successfully** appears, the dialog closes and the list refreshes. **Save** only becomes active once you have changed something and the required fields are filled in.

| Field | What it is |
| --- | --- |
| **DefinitionKey** | Required, up to 128 characters. Identifies the data query the report is based on. |
| **Name** | Required, up to 256 characters. It is the name on the card of the report in the catalog. |
| **Description** | Free text describing what the report shows; it appears in the popover of the card. |
| **Owner** | Up to 128 characters. Team or person responsible for the report; informational only. |
| **UpdateFrequency** | Up to 64 characters, for example `daily` or `weekly`. It is an informational label: it does not schedule any update. |
| **IsSystem** | Marks the reports that come with the application. Everyone with access to reports can see a system report. |
| **Visibility** | Required, up to 16 characters. Decides who sees the report in the catalog: `public` is seen by anyone with access to reports and `account` only by its owner. System reports are always visible. |
| **LastRunAt** and **LastRowCount** | Date of the last run and the rows it returned; the catalog shows them in the popover of the report. The application fills them in when the report runs, and reports shared by everyone do not store them. |

The changes show in the [catalog](/manual/reporting.report-catalog) the next time it is opened.

If you change **DefinitionKey** to a value that matches no data query of the application, the definition is deleted, together with its favorites, the next time the application starts.

For a system report (**IsSystem** checked), the application creates again at every start the reports it ships, and finds them by **DefinitionKey** and **Name**:

- If you change its **Name**, at the next start the report comes back with its original name and the renamed one is deleted, together with its favorites.
- If you clear **IsSystem**, at the next start the system report appears again and the edited one stays as a copy.

For a system report, change only **Description**, **Owner**, **UpdateFrequency** and **Visibility**.

## Delete a definition

1. In the row of the report, open the actions menu and choose **Delete**.
2. Confirm in the warning dialog: *Are you sure you want to delete "name"? This action cannot be undone.*

**Deleted successfully** appears and the report disappears from the list and from the catalog. [Dashboard](/manual/dashboard.layout) widgets that showed it warn that the report is no longer available. See [Delete a row](/manual/general.02-listados#general.02-listados.delete-a-row).
