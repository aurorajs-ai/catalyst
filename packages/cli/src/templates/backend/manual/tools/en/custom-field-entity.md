---
route: /tools/custom-field-entity
---

# Field Entities

This screen lists the items of the application that can have custom fields attached (for example, tags). Use it to decide which ones are offered when you set up a [field group](/manual/tools.custom-field-group). Each module of the application that supports custom fields appears here by itself, with no one having to add it.

## View the registered entities

Open **Entities** in the **Tools** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each entity, its **Row ID**, its **Entity type**, its **Label** and whether it is **Active**. When there are no results, the message "No field entities found." appears.

## Activate or deactivate an entity

Only active entities are offered when you choose the entities of a [field group](/manual/tools.custom-field-group).

1. On the entity's row, open the three-dot menu and choose **Edit**.
2. Turn the **Active** switch on or off.
3. Press **Save**.

The list shows the change. Your decision is kept even when the application restarts: an entity you deactivate does not turn itself back on. For the remaining form steps, see [Forms](/manual/general.03-formularios).

## Change the label of an entity

The **Label** is the readable name shown when you choose entities in a field group. If it is empty, the **Entity type** is shown instead.

1. Open the entity's form with **Edit** in its row menu.
2. Type the new **Label** (up to 128 characters).
3. Press **Save**.

The application may set the label again when it restarts, so a manual change is not permanent.

## Create or delete an entity

This is normally not needed: entities register themselves. The create form asks for an **Entity type** (required, up to 128 characters, unique) that must match exactly the name used by the module that registers it; check first with whoever administers the application. For the remaining steps, see [Forms](/manual/general.03-formularios) and [Lists](/manual/general.02-listados).
