---
route: /production-planning/production-order-position-event
---

# Production Order Position Events

An event is each production activity recorded on a batch: which process was done, in which room and with which equipment, when it started and ended, how much it weighed and why it stopped. All the events make up the manufacturing journal. This screen lists the events of all the batches and is used to review and correct them; it is used by planning and supervision staff. Operators record their events on the [production dashboard](/manual/production-planning.production-dashboard), and the events of a single batch can also be seen from the **Events** column of the [campaign](/manual/production-planning.production-order-header#production-planning.production-order-header.see-the-events-of-a-batch).

This screen follows the common behavior of lists and forms: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

## What the list shows

| Column | What it shows |
| --- | --- |
| **RowId** | Sequential number of the event. |
| **Batch** | Batch number assigned to the production lot of the event. |
| **Code** | Code of the production lot it belongs to. |
| **Equipment** | The equipment it was done with. |
| **Operator** | Account of the person who recorded the event. |
| **Total Weight** | Kilograms weighed in the event. |
| **Total Duration** | Time of the event, in hours, minutes and seconds. |
| **Kilograms/hour** | Throughput of the event: **Total Weight** divided by **Total Duration**. |
| **Status** | **In Progress** if the event is still open, **Done** if it has finished. |
| **Process**, **Room** | What was done and where. |
| **Start At**, **End At** | When it started and ended. |
| **Stop Type** | Why it ended: **Process Completed**, **Work Stop**, **Issue** or **Other**. |
| **Issue Type** | The cause chosen when the stop type is **Issue**. |
| **Observations** | Free text that explains the stop. |

An **In Progress** event does not have an **End At** or a **Total Duration** yet. **Kilograms/hour** stays empty while the weight or the duration of the event is missing, and also when the duration is zero. This column cannot be sorted or filtered.

## Finish an event

1. In the row menu of an **In Progress** event, click **Finish**.
2. If the process requires weight, type the **Produced weight** in kilograms (greater than zero) and click **Continue**.
3. Choose the reason for finishing and click **Confirm**.

It is the same procedure as on the production dashboard: see [Finish an event](/manual/production-planning.production-dashboard#production-planning.production-dashboard.finish-an-event). «Event finished successfully» appears.

## Edit an event

An event is edited to correct data that was recorded wrongly.

1. In the row menu, choose **Edit**.
2. Change what you need:
   - **Process** (required), **Room** and **Equipment**.
   - **Start At** and **End At**. In an **In Progress** event the end cannot be entered; in a **Done** one both are required, and the end cannot be earlier than the start.
   - **Stop Type** (required) and **Issue Type**.
   - **Total Weight**, in kilograms.
   - **Observations**.
3. Click **Save**.

The **Total Duration** is shown but not typed: it is calculated from the start and the end. If the screen rejects the change, nothing is saved.

When you correct a **Done** event, the duration and weight of the batch and of the campaign are recalculated with the change, and if you change the process, the weight moves to the total that corresponds to the new process. See [Production results](/manual/production-planning.production-order-header#production-planning.production-order-header.edit-a-campaign).

## Delete an event

1. In the row menu, choose **Delete** and confirm.

Only **In Progress** events can be deleted: with a **Done** event the screen shows an error and does not delete it. If it was the only event of the batch, the batch goes back to **Pending**, and so does the campaign if it has no other batch with activity. See [Delete an event](/manual/production-planning.production-dashboard#production-planning.production-dashboard.delete-an-event).

## Performance reports

The performance reports are calculated from the finished events. They appear in **Reporting**, in the **Producción** category, and you can mark them as favorites or show them on your dashboard like any other report: see [Reports](/manual/reporting.report-catalog). You only see them if your account can view the production events.

| Report | Groups by |
| --- | --- |
| **Rendimiento por producto, lote, usuario, equipo y proceso** | Product, batch, user, equipment and process. |
| **Rendimiento por producto, equipo y proceso** | Product, equipment and process. |
| **Rendimiento por usuario, equipo y proceso** | User, equipment and process. |

All three show the same figures:

| Column | What it means |
| --- | --- |
| **Kilos** | Sum of the kilograms of the events in the group. |
| **Horas** | Sum of the hours of the events in the group. |
| **Kg/h (bruto)** | Kilograms divided by hours of the group (the sum of kilograms divided by the sum of hours, not an average of rates). It is gross because it counts every event, including cleaning and setup. |

The names of the reports and of their columns are shown in Spanish. An event with no operator or no equipment is grouped under an empty value.

The report offers the **Periodo** filter (the period): an event counts only if it started and ended within the chosen period. **In Progress** events do not count until they are finished. The table can be sorted and exported to **CSV** or **Excel** (see [Export a report](/manual/reporting.report-catalog#reporting.report-catalog.export-a-report)); the **Excel** file has the `.xls` extension but is a text file with separated values, like the CSV.
