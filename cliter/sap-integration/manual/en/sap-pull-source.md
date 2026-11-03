---
route: /sap-integration/sap-pull-source
---

# SAP pull sources

Each source describes how to read one business object from SAP (for example, business partners) and how often. The application asks SAP for what was created or modified since the last read and stores each record so another process can use it. It is used by whoever administers the SAP integration.

There is one source per business object: adding a new object means creating a source, not programming anything.

## View the sources

Open **SAP pull sources** in the **SAP Integration** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows one row per source, with its settings (among them **BusinessObjectCode**, **Service**, **EntitySet**, **IntervalMinutes** and **IsActive**). If there are none, the screen shows "No sap pull sources found.".

## Turn on the extraction of a business object
<!-- process: extract-business-object -->

1. Click **New SapPullSource**.
2. Identify the object: **BusinessObjectCode**, **Service**, **EntitySet** and **KeyField**. To bring related entities or limit the fields, fill in **Expand** and **Select**.
3. Type the names of the four SAP date and time fields: **CreationDateField**, **CreationTimeField**, **ChangeDateField** and **ChangeTimeField**.
4. Review the frequency and margins (**PageSize**, **IntervalMinutes**, **OverlapSeconds**, **MaxAttempts**, **RetentionDays**). The initial values suit most cases.
5. Turn on **IsActive**.
6. Click **Create**.

"Created successfully" appears. From then on the extraction runs by itself at the chosen frequency. The first time it reads every record of the object; later runs read only what is new or modified.

To check that it works:

1. [View the extracted records](/manual/sap-integration.sap-pull-record#sap-integration.sap-pull-record.view-the-extracted-records): **Pending** rows should appear.
2. [Check the synchronization state](/manual/sap-integration.sap-sync-state#sap-integration.sap-sync-state.check-the-health-of-a-synchronization): the last synchronization date moves forward.
3. If it does not move or the failed counter grows, [review the errors](/manual/sap-integration.sap-sync-error#sap-integration.sap-sync-error.diagnose-an-error). This step is only needed when something fails.

## Source fields

Names are those shown on the screen; hover over the information icon of each field to see its help.

| Field | What it is |
| --- | --- |
| **BusinessObjectCode** | Free, unique name of the source, for example `BusinessPartner`. Required, up to 64 characters. It is also the name used in [Sync States](/manual/sap-integration.sap-sync-state) and in the extracted records, and the name of the notice emitted at the end of each extraction for whoever processes the records. |
| **Service** | SAP OData service that publishes the object, for example `API_BUSINESS_PARTNER`. Required, up to 128 characters. |
| **EntitySet** | Collection of the service that is read, for example `A_BusinessPartner`. Required, up to 128 characters. |
| **KeyField** | Key field of the record, for example `BusinessPartner`. Required. It must be unique, not empty and of text type: with a numeric key the extraction fails. |
| **Expand** | Optional. Related entities that arrive inside each record, for example `to_BusinessPartnerAddress, to_BusinessPartnerRole`. Empty: header only. |
| **Select** | Optional. Fields that are requested, for example `BusinessPartner, BusinessPartnerFullName`. Empty: all. The extraction always adds the key and the four date and time fields. |
| **CreationDateField**, **CreationTimeField** | SAP fields with the creation date and time, for example `CreationDate` and `CreationTime`. Required. |
| **ChangeDateField**, **ChangeTimeField** | SAP fields with the last change date and time, for example `LastChangeDate` and `LastChangeTime`. Required. |
| **PageSize** | Records per request to SAP. Greater than 0. Initial value: 500. |
| **IntervalMinutes** | Minutes between two extractions. Greater than 0. Initial value: 15. |
| **OverlapSeconds** | Margin that is read again before the last mark so no change is lost. Initial value: 600. For this reason the same record can appear more than once. |
| **MaxAttempts** | Attempts that whoever processes the records makes on a failed one before leaving it. Initial value: 5. |
| **RetentionDays** | Days that processed records are kept before they are deleted automatically. Initial value: 30. |
| **IsActive** | Turns on the periodic extraction. A new source starts off. |
| **WatermarkDate**, **WatermarkTime** | Mark of the last extraction of modified records, in SAP time (for example `2026-10-08` and `10:30:00`). |
| **CreationWatermarkDate**, **CreationWatermarkTime** | Mark of the last extraction of never-modified records, by creation date. |

The four marks are maintained by the application: do not fill them in when creating a source.

## Edit a source

1. In the source row, click **Open menu** and **Edit**.
2. Change the settings you need.
3. Click **Save**.

A change to **IntervalMinutes** or **IsActive** applies on save. Open the form just before editing: if you leave it open while the extraction advances, saving writes the marks you were seeing and the application may read again records already extracted.

## Pause the extraction of a source

1. Open the source with **Edit**.
2. Turn off **IsActive**.
3. Click **Save**.

The periodic extraction stops; already extracted records and the marks are kept, so when you turn it on again it continues where it left off.

## Force a full extraction

1. Open the source with **Edit**.
2. Empty both fields of a mark (**WatermarkDate** and **WatermarkTime**, or **CreationWatermarkDate** and **CreationWatermarkTime**).
3. Click **Save**.

The next extraction reads all the records of that mark again. Records are added again, without replacing the previous ones. Always empty both fields of a mark: with only one filled in, the extraction fails and is recorded in [Errors](/manual/sap-integration.sap-sync-error).

## Delete a source

1. In the source row, click **Open menu** and **Delete**.
2. Confirm with **Delete**.

The source disappears and stops being extracted. Records already extracted are not deleted.
