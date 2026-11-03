---
route: /production-planning/production-order-header
---

# Production Order Headers

A campaign is the production order of one product in one production center. It is divided into batches, which are what the operators manufacture, and it accumulates their weights and duration. It is created and managed by the planning staff. On screen, the application calls the campaign a **Production Order Header** and the batch a **Production Order Position**.

This screen follows the common behavior of lists and forms: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

## What the list shows

The list shows one row per campaign, with these columns:

| Column | What it shows |
| --- | --- |
| **RowId** | Sequential number of the campaign. |
| **Status** | State of the campaign (see the next section). |
| **Production Center** | Center where it runs. |
| **Code** | Identifier of the campaign. |
| **Product** | Product being manufactured. |
| **Estimated Start Date**, **Estimated End Date** | The planned dates, entered by the planner. |
| **Start Date**, **End Date** | The actual dates. |
| **Total Estimated Weight** | The kilograms expected to be manufactured. |
| **Total initial weight** | Kilograms registered at the initial weighing. |
| **Total Processed Weight** | Kilograms registered at the primary conditioning. |
| **Total Duration** | Accumulated production time, in hours, minutes and seconds. |

Weights are shown in kilograms.

## Campaign statuses

| Status | What it means |
| --- | --- |
| **Pending** | The campaign can be planned, but it does not go into production yet. Its batches do not appear on the operators' dashboard. |
| **Provisioned** | The campaign is ready to produce and has no event yet. |
| **In Progress** | Production has been recorded and some batch has an event running. |
| **On Hold** | Production has happened, but no batch has an event running. |
| **Done** | All the batches are closed. |
| **Cancelled** | The campaign is cancelled: batches cannot be created or deleted in it. |

The campaign changes status by itself when events are created or finished, and when batches are closed or deleted. If you add a batch to a **Done** campaign, it goes back to **Pending**, keeping its start dates and totals.

## Create a campaign

1. Click **New Production Order Header**. A form opens on its own page.
2. Choose the **Production Center** (required).
3. Choose the **Product** (required). It is shown with its reference.
4. If you want, enter the **Estimated Start Date**, the **Estimated End Date** and the **Total Estimated Weight**, in kilograms and with up to three decimals.
5. Click **Create**.

The campaign appears in the list with the status **Pending**. Its **Code** is assigned automatically: it carries the year and a sequential number that starts over every year (for example, `2026/0001`).

## Edit a campaign

1. In the row menu, choose **Edit**.
2. Change what you need. When editing you can also correct the **Start Date** and the **End Date**.
3. Click **Save**.

Next to the actions you see the code and the status of the campaign. The **Production results** block shows, read-only, the **Total initial weight** (weight registered at the initial weighing), the **Total Processed Weight** (weight registered at the primary conditioning) and the **Total Duration**. All three are calculated as operators finish events.

The **Start Date** is filled in automatically when the first event of the campaign is recorded, and the **End Date** when the last batch is closed.

Below the campaign you see the **Production Order Positions** card, where the batches are managed. While the campaign has unsaved changes, the actions on batches (create, edit, close and delete) are disabled: save the campaign first.

## Provision a campaign

Provisioning a campaign puts it into production: from then on its batches can appear on the operators' dashboard. Only a **Pending** campaign can be provisioned.

1. In the campaign's row menu, or on its edit screen, click **Provision**.
2. Confirm in the notice «Do you want to provision the campaign…?» by clicking **Provision**.

«Production order provisioned» appears and the campaign becomes **Provisioned**. If the campaign had already produced before (it was reopened when a new batch was added), it becomes **In Progress** instead of **Provisioned**.

## Plan a campaign

<!-- process: plan-campaign -->

For operators to produce, the campaign needs batches, has to be provisioned and has to have operators assigned. First, the product and the production center must exist: see [Prepare the plant master data](/manual/production-planning.production-center#production-planning.production-center.prepare-the-plant-master-data).

1. Create the campaign: see [Create a campaign](/manual/production-planning.production-order-header#production-planning.production-order-header.create-a-campaign).
2. Add its batches, with their rooms and equipment: see [Create a batch](/manual/production-planning.production-order-header#production-planning.production-order-header.create-a-batch).
3. Provision the campaign: see [Provision a campaign](/manual/production-planning.production-order-header#production-planning.production-order-header.provision-a-campaign).
4. Assign the operators to each batch, in the planner: see [Assign an operator to a batch](/manual/production-planning.planner#production-planning.planner.assign-an-operator-to-a-batch). You can also choose the operators when creating or editing the batch.

Operators see the batch on their [production dashboard](/manual/production-planning.production-dashboard) when the campaign is provisioned and the batch has an operator assigned. Once production starts, follow it in [Record the production of a batch](/manual/production-planning.production-dashboard#production-planning.production-dashboard.record-the-production-of-a-batch).

## Create a batch

1. Edit the campaign and, in the **Production Order Positions** card, click **New Production Order Position**.
2. Type the **Batch** number, if you already know it (up to 64 characters).
3. If you want, enter the **Start Date**, the **End Date** and the **Total Estimated Weight**, in kilograms.
4. In **Rooms**, choose the rooms where the batch will be manufactured. Only the rooms of the campaign's center are offered.
5. In **Equipment**, choose the equipment to be used. This field appears when rooms are chosen.
6. In **Operators**, choose the people who will work the batch. This field appears when operators are available.
7. Click **Create**.

The batch appears in the card with the status **Pending** and a **Code** derived from the campaign's. If the campaign is **Cancelled**, the screen refuses to create the batch.

**Equipment** is offered as combinations of equipment and format:

- the **Stationary** equipment installed in the chosen rooms;
- plus the **Mobile** equipment of the center.

With no rooms chosen no equipment is offered, and if you remove a room the equipment that is no longer offered is removed. The equipment of the batch is saved as it was when assigned: if the processes of an equipment change later, the batch keeps the previous ones. To update them, remove the combination from the batch and add it again.

The **Operators** offered are the people with the operator role. If there are none, the field does not appear and operators are assigned from the [planner](/manual/production-planning.planner).

## Edit or delete a batch

1. In the **Production Order Positions** card, open the row menu of the batch.
2. Choose **Edit** (change the data with the same rules as when creating it) or **Delete** (confirm in the notice).

When editing a batch, the **Production results** block shows, read-only, its **Total Weight** (weight registered at the initial weighing), its **Total Processed Weight** and its **Total Duration**. When a batch is deleted, the campaign is evaluated again with the batches that remain, and keeps its totals. A **Cancelled** campaign does not allow deleting batches.

## Close a batch

When a batch has finished its production, it has to be closed. Only an **On Hold** batch can be closed, that is, one with no event running.

1. In the batch's row menu, click **Close batch**.
2. Confirm in the notice «Close this batch? The batch will transition to DONE and cannot be reopened.»

«Batch closed successfully» appears and the batch becomes **Done**. If it was the last unclosed batch of the campaign, the campaign becomes **Done** and its **End Date** is set to today's date.

## See the events of a batch

In each batch row, the **Events** column shows how many events it has (for example, «Events: 3», or «Events: 3 (in progress)»).

1. Click the button of the **Events** column.
2. The **Events - batch code** dialog lists the batch's events.

From that dialog you can finish a running event: see [Finish an event](/manual/production-planning.production-dashboard#production-planning.production-dashboard.finish-an-event). Other changes to events are made in [Production Order Position Events](/manual/production-planning.production-order-position-event).
