---
route: /sap-integration/sap-pull-record
---

# SAP pull records

Each row is a record read from SAP by a [pull source](/manual/sap-integration.sap-pull-source). This screen shows what has been extracted and whether it has been processed. It is used by whoever administers the SAP integration to check that the extraction arrives and to review the records that failed.

## View the extracted records

Open **SAP pull records** in the **SAP Integration** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each record, its **BusinessObjectCode** (the business object of its source), its **SapKey** (the record key in SAP), the **Payload** (the record as SAP returned it), its **Status**, the **Attempts**, the **ErrorMessage** and when it was processed (**ProcessedAt**). If there are none, the screen shows "No sap pull records found.".

| **Status** | What it means |
| --- | --- |
| **Pending** | Extracted and waiting to be processed. |
| **Processed** | Already processed. It is deleted automatically once the retention days of its source pass. |
| **Failed** | It could not be processed. **Attempts** counts the tries and **ErrorMessage** holds the reason for the last one. |

One SAP key can appear in several rows: each time it is extracted a new row is added, and the previous ones are not modified. This is normal, especially when a record changes several times. Whoever processes the records must take the most recent row.

## Review a failed record

1. Filter the list by **Status** equal to **Failed** (see [Lists](/manual/general.02-listados#general.02-listados.filtrar-por-columnas)).
2. Read the **ErrorMessage** and the **Attempts** of the row.
3. Fix the cause the message points to.

A **Failed** record is tried again while its **Attempts** stay below the **MaxAttempts** of its source; after that it stays as it is. If the data is corrected in SAP, the next extraction brings it as a new **Pending** row.

**Pending** and **Failed** records are never deleted automatically, however old they are.

## Delete a record

1. In the row, click **Open menu** and **Delete**.
2. Confirm with **Delete**.

The row is deleted permanently. Do not do it with **Pending** records: nobody will have processed them.
