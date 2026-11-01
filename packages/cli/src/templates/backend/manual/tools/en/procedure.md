---
route: /tools/procedure
---

# Procedures

This screen shows the database procedures, functions and triggers that the application ships with, and lets you install them, uninstall them and check whether they are still as installed. Procedures are not created, edited or deleted here: their scripts come with the application and are managed in git.

## Review the procedures

Open **Procedures** in the tool menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each procedure:

| Column | What it tells you |
| --- | --- |
| **Name** | Name of the object in the database. |
| **Type** | **Function**, **Procedure** or **Trigger**. |
| **Version** | Revision number (1, 2, 3...). The highest version of each name is the desired one. |
| **Active** | Whether it takes part in **Install all** (see the matching section). |
| **Installed** | Whether the install script has already run. |
| **Drift** | **Clean** if the object is still as installed; **Drift** if it has changed since. |
| **Installed at** | Date and time of the last installation. |
| **Checked at** | Date and time of the last drift check. |
| **Row ID** | Sequential number of the record. |

If there are no results, the message "No procedures found." appears.

*Drift* is the difference between what was installed and what is now in the database: someone has modified the object outside this screen.

## View the details of a procedure

1. On the row, click the three-dot menu (**Open menu**).
2. Choose **View**.

The detail shows the **Active** switch, the **Installed** and **Drift** status, the **Type**, the **Version**, **Installed at** and **Checked at**. Below them, the **Up script** and the **Down script** appear as read-only text. Click **Back** to return to the list.

## Check for drift

You can check a procedure from the list or from its detail.

1. In the list, open the row's three-dot menu and choose **Check drift**. In the detail, click **Check drift**.
2. Wait for the check to finish.

**Checked at** is always updated. **Drift** changes to **Drift** (**Detected** in the detail) if the object no longer matches what was installed, or to **Clean** if it matches. The check changes nothing in the database.

## Install a procedure

1. Open the procedure detail (see [View the details of a procedure](/manual/tools.procedure#tools.procedure.view-the-details-of-a-procedure)).
2. Click **Install**.
3. Confirm in the **Install procedure** dialog by clicking **Install**. Click **Cancel** to do nothing.

The procedure becomes **Installed**, with **Installed at** updated and no **Drift**. If the installation fails, the screen shows an error notice and nothing is applied. Installing does not change the **Active** switch.

## Uninstall a procedure

1. Open the procedure detail.
2. Click **Uninstall**.
3. Confirm in the **Uninstall procedure** dialog by clicking **Uninstall**.

The procedure is no longer **Installed**, and **Installed at** and **Checked at** are cleared. The **Active** switch does not change. If the uninstall fails, the screen shows an error notice and nothing is applied.

## Install all pending procedures

Use this option to install everything that is missing in one go.

1. Review which procedures are **Active** in the list. To turn one on or off, open its detail and use the **Active** switch; the change is saved immediately.
2. Click **Install all**, above the table.
3. Confirm in the **Install all pending scripts** dialog by clicking **Install all**.

Only the **Active** procedures that are not yet **Installed** or that have **Drift** are installed, and for each name only its highest version. The installation is all or nothing: if one fails, none is installed. When it finishes, the list refreshes.
