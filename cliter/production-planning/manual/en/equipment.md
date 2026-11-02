---
route: /production-planning/equipment
---

# Equipment

An equipment is a machine or physical resource used in manufacturing (a mixer, a sieve...). Each equipment states which center it belongs to and which processes it can perform. It is maintained by the people who manage the master data.

This screen follows the common behavior of lists and forms: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

## What the list shows

The list shows the columns **RowId**, **Name**, **Type** (**Mobile** or **Stationary**), **Processes**, **Production Center** and **Room**.

## Create an equipment

First, create the center (and the room, if the equipment is stationary) and review the processes: see [Prepare the plant master data](/manual/production-planning.production-center#production-planning.production-center.prepare-the-plant-master-data).

1. Click **New Equipment**. A form opens on its own page.
2. Type the **Name** (required, up to 255 characters).
3. Choose the **Type** (required): **Mobile** if the equipment can be used in any room of the center, or **Stationary** if it is installed in a room.
4. In **Processes**, choose one or more (required): the processes this equipment can perform. Only the processes that require equipment appear.
5. Choose the **Production Center** (required).
6. If the equipment is **Stationary**, choose the **Room**. Only the rooms of the chosen center are offered, and if you change the center the room you had chosen is cleared. A **Mobile** equipment has no room.
7. Click **Create**.

An equipment always needs at least one process: if you leave it empty, the screen warns with «Equipment must have at least one process assigned.»

## Edit an equipment

1. In the row menu, choose **Edit**.
2. Change what you need, with the same rules as when creating it.
3. Click **Save**.

Changes to the processes of an equipment do not modify the batches that already have it assigned: see [Create a batch](/manual/production-planning.production-order-header#production-planning.production-order-header.create-a-batch).

## Equipment formats

A format is a variant or accessory of an equipment that the planner can choose when assigning it to a batch (for example, the 0.7 or the 0.8 mesh of a sieve). Formats are managed when editing the equipment, in the **Equipment Formats** card.

1. Edit the equipment.
2. In **Equipment Formats**, click **New Equipment Format**.
3. Type the **Name** (required, up to 255 characters) and click **Create**.

The format appears in the card. To change or delete it, use its row menu. When assigning equipment to a batch, each format is offered as a different option of the equipment.
