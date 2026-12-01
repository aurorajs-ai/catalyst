---
route: /tools/table-view
---

# Table views

This screen shows the views that accounts have saved from the lists of the application: a named combination of filter, sort and columns applied to a list. It serves to check which views exist and which ones are shared. It is a read-only screen.

## View the saved views

To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows one row per view, with its **Row ID**, the **Table** it belongs to, the **Name**, whether it is **Shared**, whether it is the **Default view** and its **State**. If there are none, the message "No table views found." appears.

| Column | What it means |
| --- | --- |
| **Table** | The identifier of the list the view belongs to, in the form `area.screen.list` (for example, `iam.tag.list`). |
| **Name** | The name its owner gave to the view. |
| **Shared** | Shows whether the owner shares the view with a tenant, or it is personal. |
| **Default view** | Shows whether it is the automatic view of an account for that list. This view saves only the layout of the columns (which ones are shown, their order and the pinned ones) and is named `default`. |
| **State** | What the view stores: the filter, the sort and the columns. |

Keep in mind:

- On this screen views are not created, edited or deleted: each account manages its own.
- A personal view is seen only by its owner. A shared view is seen by the accounts of the tenant it is shared in, and by those of the tenants that depend on it, as long as they have permission to see that list.
- Deleting an account deletes its personal views; its shared views are kept.
