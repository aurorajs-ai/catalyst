---
route: /sap-integration/sap-sync-state
---

# Sync States

Summarizes the health of each synchronization channel with SAP: how many synchronizations went well, how many failed and when the last successful one was. There is one row per SAP system and business object. It is used by whoever administers the integration to see at a glance whether data is arriving.

## Check the health of a synchronization

Open **SAP Sync States** in the **SAP Integration** menu. To search, filter, sort and export, see [Lists](/manual/general.02-listados).

| Column | What it shows |
| --- | --- |
| **Connection Id** | Label of the SAP system. It can be empty. |
| **Entity Type** | Business object. In a periodic extraction it is the **BusinessObjectCode** of its [source](/manual/sap-integration.sap-pull-source). |
| **Last Sync** | When the last successful synchronization finished. |
| **Processed** | Accumulated successful synchronizations. In a periodic extraction it counts complete extractions, not records. |
| **Failed** | Synchronizations that ended in failure. |

How to read it:

- If **Last Sync** moves forward at the pace of the source, the extraction works.
- If it falls behind, or **Failed** grows, something is failing: [review the errors](/manual/sap-integration.sap-sync-error#sap-integration.sap-sync-error.diagnose-an-error).

To see a row in detail, click **Open menu** and **View**: a read-only window opens. If there are no rows, the screen shows "No sync states found.".

## Delete a row

1. In the row, click **Open menu** and **Delete**.
2. Confirm with **Delete**.

The counters of that channel are lost. If there is activity again, the application creates the row again, with the counters at zero.
