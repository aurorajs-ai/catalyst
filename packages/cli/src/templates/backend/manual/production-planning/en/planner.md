---
route: /production-planning/planner
---

# Planner

The planner is used to decide which operators work on each batch. Operators are on the left and batch cards on the right: an operator is assigned by dragging them onto a batch card. It is used by the planning staff, usually at the start of the day.

## What the screen shows

- On the left, the list of **operators** (the people with the operator role), with a **Search operators...** box. If an operator is already assigned to some batch, a red counter over their initials shows how many. If there are none, «No operators available.» appears.
- On the right, one card per **batch** with its code, status, product and its reference, the **Batch** number, the weight registered at the initial weighing, the production center and the estimated end date of the campaign. The circle on the card shows the progress of the campaign: processed weight against target weight, up to 100 %.
- Above the cards, the **Search batches or products...** box (by code, by batch number, or by product name or reference) and the **Center** button, to see only the batches of the centers you tick. Click **Clear filter** to remove that selection. If no batch matches, «No batches match your search.» appears.

## Assign an operator to a batch

1. Find the batch, if needed.
2. Drag the operator from the list on the left to the **Drop operators here** area of the batch card.

The operator appears on the card and their counter goes up. They stay in the list on the left, because they can work on several batches. If they were already assigned to that batch, the notice «This operator is already assigned to this batch.» appears.

The change is immediate: the operator, even with the dashboard open, sees the batch appear without refreshing. To see it, the batch's campaign must also be provisioned: see [Provision a campaign](/manual/production-planning.production-order-header#production-planning.production-order-header.provision-a-campaign).

## Move an operator to another batch

Drag the operator from one batch card to another. They are removed from the first and assigned to the second.

## Remove an operator from a batch

Click the **X** next to the operator on the card, or drag them from the card to the list on the left. Their counter goes down and the batch disappears from their dashboard.

You can also choose the operators when creating or editing the batch in the campaign: see [Create a batch](/manual/production-planning.production-order-header#production-planning.production-order-header.create-a-batch).
