---
route: /auditing/data-change
---

# Data changes

This screen keeps the history of the changes made to the application's data: who changed which record, when, and what changed. It is a read-only screen: nobody can create, edit or delete an entry, and it offers none of those actions. It is used by anyone who needs to review or justify a change.

## View the data changes

To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each change, its **Sequence**, **Event**, **Model path**, **Entity**, **Record id**, **Actor kind**, **Actor**, **Tenants**, **Correlation id** and **Date**. If there are no results, it shows "No data changes found."

The **Event** says what happened to the record:

| Event | Meaning |
| --- | --- |
| Created | A record was created |
| Updated | A record was modified |
| Deleted | A record was deleted |
| Bulk created, Bulk updated, Bulk deleted | One operation affected several records; each record has its own entry |
| Upserted | A record was created or modified in a single operation |

The **Actor kind** says who made the change: an **Account** (a person with an open session), the **System** (an automatic process) or **Anonymous**.

## Find the history of a record

1. Filter by **Entity** to keep the changes of one kind of record.
2. Filter by **Record id** to keep the changes of one specific record.
3. Sort by **Date** to read them in the order they happened.

The list shows only the changes of that record. To narrow it down by who made them or when, also filter by **Actor** or **Date**.

## View the detail of a change

1. On the change's row, open the actions menu and press **View**.
2. Under **Change details**, review the **Event**, **Entity**, **Record id**, **Actor**, **Date** and the rest of the change's data.
3. Under **Changed values**, read the table with the columns **Column**, **Before** and **After**.
4. Press **Back** to return to the list.

How to read the values table:

- There is one row for each column of the record that changed. For an update, only the columns that changed appear.
- An empty cell means that side has no recorded value: for example, **Before** is empty on a creation and **After** on a deletion.
- A value that was recorded as empty appears as `null`.
- Protected values, such as passwords and keys, appear as `[masked]` in both **Before** and **After**: the screen never shows their content.
- Fields the system excludes from auditing never appear in any row.
- If the change recorded no values, the screen shows "No values were recorded."

When a person made the change on behalf of another (impersonation), the **Actor** is the impersonated person and the **Impersonated by** field shows who impersonated them. If there was no impersonation, **Impersonated by** is empty.

## How long changes are kept

Each entry is permanently deleted after a retention period that the application's administrator configures. A deleted entry cannot be recovered.
