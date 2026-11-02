---
route: /sap-integration/sap-event-log
---

# Event Logs

Records the events SAP sends to the application to say that something has changed, and what happened to each one. It is used by whoever administers the integration to check that SAP notices are received and processed.

## View the events

Open **SAP Event Logs** in the **SAP Integration** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

| Column | What it shows |
| --- | --- |
| **Event ID** | Identifier of the event. An event that SAP resends is not recorded twice. |
| **Type** | What SAP notifies (which object and which change). |
| **Time** | When SAP generated the event. |
| **Source** | SAP system that emitted it. |
| **Status** | State of the event (see below). |
| **Attempts** | How many times processing was tried. |
| **Last Attempt At** | When the last attempt finished. |
| **Connection Id** | Label of the SAP system. It can be empty. |

| **Status** | What it means |
| --- | --- |
| **Received** | Stored and waiting to be processed. No **Last Attempt At** until it finishes. |
| **Processed** | Processed successfully. **Attempts** shows on which attempt it succeeded. |
| **Dead Letter** | Retries were exhausted and it was not processed. |

If there are no events, the screen shows "No event logs found.".

## Review an event that was not processed

1. Filter by **Status** equal to **Dead Letter** (see [Lists](/manual/general.02-listados#general.02-listados.filtrar-por-columnas)).
2. Click **Open menu** and **View** in the row.
3. Review the event data. With **Copy payload** you copy the received content.
4. Look for the cause in [Errors](/manual/sap-integration.sap-sync-error), filtering by **Source** **Event Mesh**: the error carries the same **Event ID**.

An event in **Dead Letter** is not processed again by itself.

## Delete an event

1. In the row, click **Open menu** and **Delete**.
2. Confirm with **Delete**.

It deletes the event permanently. If SAP resent it later, it would be recorded again.
