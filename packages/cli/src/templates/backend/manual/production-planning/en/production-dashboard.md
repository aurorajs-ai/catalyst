---
route: /production-planning/production-dashboard
---

# Production Dashboard

The production dashboard is the operator's work screen: it shows the batches assigned to them and the production events, and lets them start and finish each activity. It is designed to be used on a tablet as well. It is used by operators; the planning staff can open it to follow production.

## See your batches

On the left, the **Batches** list shows the batches assigned to you whose campaign is provisioned, in progress or on hold. Each batch shows its target weight in kilograms, its code, the product, the **Batch** number and its status. To find one, type in **Search batch...** (by code, batch number or campaign code). If you have none, «No batches» appears. The arrow in the list header collapses it to give more room to the events; on a small screen, the batch name opens the list in a side panel.

In the top right corner, **Live** means the dashboard receives changes in real time: when the planning staff assigns or removes a batch, or its status changes, the dashboard updates without refreshing the page. **Offline** means it does not; reload the page.

Click a batch to open **Batch detail**, with its code, the product and its reference, the rooms, the target weight and the status. Selecting a batch does not filter the events: it fixes on which batch the next event will be created.

In the center, the events of **all** your batches are shown: those in progress and those you finished in the last three days. If there are none, «No events» appears. Each event shows the process, the product and the batch, the room and the equipment. An event in progress shows a timer that counts in seconds; a finished one shows its duration, its weight, the end time and the stop reason.

## Start an event

1. Click the batch you are going to work on.
2. In **Batch detail**, click **New event**.
3. In **Process**, choose the process you are going to do. Only those the batch accepts at this moment are offered (see below).
4. In **Room**, choose one of the batch's rooms, or leave **-- No room --**.
5. If the batch has equipment that can do that process, **Equipment** appears: choose it. If there is only one, it comes already chosen.
6. Click **Create event**.

«Event created» appears and the event starts counting time. The batch becomes **In Progress**, and so does the campaign.

The processes offered depend on the history of the batch:

- While the batch has no event, only **Pesada inicial** (initial weighing), **Montaje** (setup) and **Limpieza** (cleaning) are offered.
- Once it has events, the processes that do not require equipment (such as **Acondicionamiento primario** and **Acondicionamiento secundario**) are offered too, and so are those that the equipment assigned to the batch can do.

## Finish an event

1. On the event in progress, click **Finish**.
2. If the process requires weight, type the **Produced weight** in kilograms, not grams (for example, `12.5`), and click **Continue**. The weight must be greater than zero.
3. In **Finish event**, choose the reason:

   | Reason | When to use it |
   | --- | --- |
   | **Process completed** | The process has finished. |
   | **Work stop** | Work is interrupted, for end of shift, lunch or another reason. |
   | **Issue** | It stops because of a problem: choose the issue type, or **Other (describe below)** and describe it in the text. |
   | **Other** | Any other reason: describing it in the text is required. |

4. Click **Confirm**.

«Event finished» appears. The event becomes **Done** with its duration, and the batch becomes **On Hold**; so does the campaign, if no other batch has an event running. For an issue, the application requires an issue type or a description.

When finishing, the duration is added to the batch and to the campaign. The weight is added to the batch's **Total Weight** and to the campaign's **Total initial weight** if the process is **Pesada inicial**, and to the **Total Processed Weight** if it is **Acondicionamiento primario**; with other processes the weight stays on the event and is not added to those totals.

The available issue types are maintained in [Issue Types](/manual/production-planning.issue-type).

## Delete an event

If an event was created by mistake, you can delete it while it is still in progress.

1. On the event in progress, click **Delete**.
2. Confirm in the notice «This will permanently delete the event. Continue?» by clicking **Delete**.

«Event deleted» appears. If it was the only event of the batch, the batch goes back to **Pending**. Finished events cannot be deleted from here; if they need correcting, see [Edit an event](/manual/production-planning.production-order-position-event#production-planning.production-order-position-event.edit-an-event).

## Record the production of a batch

<!-- process: record-production -->

A batch is manufactured by recording, event by event, everything done on it. First, the batch must be planned: see [Plan a campaign](/manual/production-planning.production-order-header#production-planning.production-order-header.plan-a-campaign).

1. On the dashboard, the operator starts each activity: see [Start an event](/manual/production-planning.production-dashboard#production-planning.production-dashboard.start-an-event). Usually they begin with the initial weighing.
2. When the activity ends or stops, they finish it: see [Finish an event](/manual/production-planning.production-dashboard#production-planning.production-dashboard.finish-an-event).
3. Steps 1 and 2 are repeated for each activity of the batch.
4. If some data was recorded wrongly, the planning staff corrects it on the events screen: see [Edit an event](/manual/production-planning.production-order-position-event#production-planning.production-order-position-event.edit-an-event). This step is optional.
5. When the batch is done, the planning staff closes it in the campaign: see [Close a batch](/manual/production-planning.production-order-header#production-planning.production-order-header.close-a-batch). When the last batch is closed, the campaign becomes **Done**.

Throughout the process, the campaign accumulates the weights and duration of its batches: they are shown in its **Production results** block. The kilograms and hours of the finished events also feed the [performance reports](/manual/production-planning.production-order-position-event#production-planning.production-order-position-event.performance-reports).
