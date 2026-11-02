---
route: /production-planning/production-center
---

# Production Centers

A production center is a location of the plant (a building, for example) where manufacturing takes place. It is the root of the plant data: rooms and equipment belong to a center, and every campaign runs in one. It is maintained by the people who manage the master data.

This screen follows the common behavior of lists and forms: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

## Prepare the plant master data

<!-- process: prepare-master-data -->

Before planning the first campaign, the plant has to be described. Follow this order, because each step uses the data of the previous one:

1. On this screen, create the production centers: see [Create a production center](/manual/production-planning.production-center#production-planning.production-center.create-a-production-center).
2. If there is fixed equipment, create the rooms of each center: see [Create a room](/manual/production-planning.room#production-planning.room.create-a-room).
3. Review the processes and their weight and equipment requirements: see [Processes](/manual/production-planning.process#production-planning.process.what-requirements-does-a-process-have). The application already includes the usual processes, so this step is only needed if you have to change or add one.
4. Create the equipment, with the processes each one can perform: see [Create an equipment](/manual/production-planning.equipment#production-planning.equipment.create-an-equipment).
5. Create the products that will be manufactured: see [Create a product](/manual/production-planning.product#production-planning.product.create-a-product).

With this data you can already [plan a campaign](/manual/production-planning.production-order-header#production-planning.production-order-header.plan-a-campaign).

## Create a production center

1. Click **New Production Center**.
2. Type the **Name** (required, up to 255 characters).
3. Click **Create**.

The center appears in the list, which shows the **RowId** and the **Name**. To rename or delete a center, use the row menu: see [Act on a row](/manual/general.02-listados#general.02-listados.actuar-sobre-una-fila).
