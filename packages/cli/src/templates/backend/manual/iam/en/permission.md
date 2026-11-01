---
route: /iam/permission
---

# Permissions

A permission is a specific capability of the system that can be granted to roles. This screen lists the existing permissions, shows which Bounded Context each belongs to and which roles hold it. To grant permissions to a role, see [roles](/manual/iam.role).

## View the permissions

The list shows, for each permission, the columns **Row Id**, **Name**, **Bounded Context** and **Roles** (the roles that hold the permission, separated by commas).

To search, filter, sort, choose columns or export, see [Lists](/manual/general.02-listados). You can search by **Name**, **Bounded Context** and **Roles**.

## Create a permission

1. Press **New Permission**.
2. Type the permission **Name**: it is required, must be unique and allows up to 128 characters.
3. Choose the **Bounded Context** it belongs to. It is required.
4. Press **Create**.

The permission appears in the list with no roles assigned. To grant it to a role, open that role in [roles](/manual/iam.role).

If your account does not already hold the permission you are trying to create, the screen rejects the operation with an insufficient-permissions message. The general form steps are in [Forms](/manual/general.03-formularios).

## Edit a permission

Edit a permission like any record: see [Forms](/manual/general.03-formularios). You can change the **Name** or the **Bounded Context**. Renaming affects everyone who already holds the permission, so do it only when necessary. If your account does not hold the permission under the new name, the screen rejects the change with an insufficient-permissions message.

## Delete a permission

Delete a permission like any row: see [Delete a row](/manual/general.02-listados#general.02-listados.eliminar-una-fila). The permission disappears from the list and is no longer granted to the roles that held it.
