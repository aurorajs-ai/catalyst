---
route: /production-planning/process
---

# Processes

A process is a production activity that the operator records on a batch: initial weighing, compacting, granulating, sieving, mixing, milling, conditioning, cleaning or setup, for example. The application already includes the usual processes; this screen lets you review them and adjust their requirements. It is used by the people who manage the master data.

This screen follows the common behavior of lists and forms: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

## What requirements does a process have

For each process, the list shows the columns **RowId**, **Name**, **Requires Weight** and **Requires Equipment**.

| Requirement | What it means |
| --- | --- |
| **Requires Weight** | When finishing an event of this process, the operator must enter the weight in kilograms. |
| **Requires Equipment** | The process is only offered for a batch if one of the batch's equipment can perform it. Without this requirement, the process is always offered. |

Two processes feed the campaign totals: the weight of **Pesada inicial** (initial weighing) is added to the **Total initial weight**, and the weight of **Acondicionamiento primario** (primary conditioning) is added to the **Total Processed Weight**. The weight of the other processes stays on the event but is not added to the totals.

## Create or edit a process

1. Click **New Process**, or **Edit** in the row menu.
2. Type the **Name** (required, up to 255 characters).
3. Turn **Requires Weight** and **Requires Equipment** on or off as needed.
4. Click **Create** or **Save**.

You cannot turn **Requires Equipment** off for a process that is already assigned to some equipment: the screen warns with «Cannot uncheck "Equipment required": the process is assigned to one or more equipment. Remove it from that equipment first.» Remove the process from that equipment (see [Edit an equipment](/manual/production-planning.equipment#production-planning.equipment.edit-an-equipment)) and try again.

A process that does not require equipment is not offered when creating or editing an equipment, because it is performed without one.
