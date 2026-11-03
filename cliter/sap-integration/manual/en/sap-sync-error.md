---
route: /sap-integration/sap-sync-error
---

# Errors

Gathers the synchronization failures with SAP, both from the periodic extraction and from events, with what is needed to understand what happened. It is used by whoever administers the integration to diagnose a failure without asking for technical help.

## Diagnose an error

Open **SAP Sync Errors** in the **SAP Integration** menu. To search, filter, sort and export, see [Lists](/manual/general.02-listados).

The list shows:

| Column | What it shows |
| --- | --- |
| **Source** | **Event Mesh** (events sent by SAP) or **Polling** (periodic extraction of a source). |
| **Entity Type** | Business object affected. |
| **Entity Key** | The specific record that failed. Empty if the failure was general, for example a connection failure. |
| **Stage** | Where it failed: **Fetch** or **Project** (see below). |
| **Error Message** | Cause of the failure. |
| **Occurred At** | When it happened. |

1. Filter by **Source** or by **Entity Type** to narrow the problem (see [Lists](/manual/general.02-listados#general.02-listados.filtrar-por-columnas)).
2. Look at the **Stage**:
   - **Fetch**: reading from SAP failed (connection, credentials, request limit). Check that SAP is reachable and that the settings of its [source](/manual/sap-integration.sap-pull-source) are correct.
   - **Project**: SAP answered, but the application could not store or interpret the data. Review the **Error Message**, and in an extraction the settings of the source (for example, a mark with only one of its two fields, or a key that is not text).
3. To see the detail, click **Open menu** and **View**. The screen also shows the **Event ID** (if the source is Event Mesh), the **Connection Id** and the **Payload**, the data that caused the failure, which you can copy with **Copy payload**. Click **Back** to return to the list.
4. If the source is **Polling**, also look at the failed records in [SAP pull records](/manual/sap-integration.sap-pull-record#sap-integration.sap-pull-record.review-a-failed-record). If it is **Event Mesh**, see [Event Logs](/manual/sap-integration.sap-event-log).

The **Payload** may contain business data: handle it with care when copying it.

If there are no errors, the screen shows "No sync errors found.".

## Delete an error

1. In the row, click **Open menu** and **Delete**.
2. Confirm with **Delete**.

It deletes the error permanently, not the counters of [Sync States](/manual/sap-integration.sap-sync-state).
