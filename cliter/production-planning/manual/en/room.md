---
route: /production-planning/room
---

# Rooms

A room is a place within a production center where the work is done. Fixed equipment is tied to a room, and each batch states in which rooms it is manufactured. It is maintained by the people who manage the master data.

This screen follows the common behavior of lists and forms: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

## Create a room

First, create the center it belongs to: see [Create a production center](/manual/production-planning.production-center#production-planning.production-center.create-a-production-center).

1. Click **New Room**.
2. Type the **Name** (required, up to 255 characters).
3. Choose the **Production Center** (required).
4. Click **Create**.

The room appears in the list, with the columns **RowId**, **Name** and **Production Center**.

## Where a room is used

- On a [fixed equipment](/manual/production-planning.equipment#production-planning.equipment.create-an-equipment), to state where it is installed. Only the rooms of the equipment's center are offered.
- On a [batch](/manual/production-planning.production-order-header#production-planning.production-order-header.create-a-batch), to state in which rooms it is manufactured. Only the rooms of the campaign's center are offered.
- On the [production dashboard](/manual/production-planning.production-dashboard#production-planning.production-dashboard.start-an-event), to choose the room of a new event among those of the batch.
