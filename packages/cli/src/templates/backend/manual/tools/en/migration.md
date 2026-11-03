---
route: /tools/migration
---

# Migrations

This screen shows the database changes the application knows about (the migrations) and lets you install or uninstall them. The scripts of each migration are not written here: they are managed outside the application and this screen only displays them.

## Browse the migrations

Open **Migrations** in the **Tools** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each migration, its **Row ID**, its **Name**, whether it is **Active** and whether it is **Installed**, its **Up script**, its **Down script**, its **Order** and the date it was installed (**Installed at**). If there are no results, the message "No migrations found." appears.

You cannot create or delete migrations on this screen. The three-dot menu of each row only offers **View**.

## Activate or deactivate a migration

**Active** tells whether the migration can be installed when you press **Install pending**. A new migration is deactivated.

1. In the list, open the row menu and choose **View**.
2. Change the **Active** switch.

The change is saved immediately. Deactivating a migration does not uninstall it and does not affect what is already installed: it only leaves the migration out of **Install pending**.

## View the details of a migration

1. In the list, open the row menu and choose **View**.
2. Review the **Migration details** card, which is read-only: the **Active** switch, the **Installed** indicator, the **Order**, **Installed at** and the content of the **Up script** and the **Down script**.
3. Press **Back** to return to the list.

## Install the pending migrations

A migration is pending when it is **Active** and not yet **Installed**.

1. Press **Install pending**, above the list.
2. Read the **Install all pending migrations** notice: they are all installed together, in a single all-or-nothing operation, and applied in order.
3. Press **Install pending** in the notice to confirm, or **Cancel** to leave things as they are.

If all of them install correctly, the migrations show as **Installed** in the list. If one fails, the screen reports the error and none of them is installed. If there are no pending migrations, nothing happens.

## Install a migration

Use this to install a single migration without waiting for the others.

1. In the list, open the row menu and choose **View**.
2. Press **Install**.
3. Read the **Install migration** notice and press **Install** to confirm, or **Cancel** to leave.

The migration becomes **Installed** and **Installed at** is filled in. Its **Active** state does not change. If the migration has no up script or the script fails, the screen shows the error and nothing is installed.

## Uninstall a migration

Use this to undo an installed migration with its down script.

1. In the list, open the row menu and choose **View**.
2. Press **Uninstall**.
3. Read the **Uninstall migration** notice and press **Uninstall** to confirm, or **Cancel** to leave.

The migration is no longer **Installed**, **Installed at** is cleared and it can be installed again. Its **Active** state does not change, so if it is still active, **Install pending** will install it again. If the migration has no down script or the script fails, the screen shows the error and nothing is uninstalled.
