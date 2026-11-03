---
route: /hub/app
---

# Applications

This screen maintains the catalog of satellite applications: the other applications of the ecosystem that sign in through this one. Registering an application here makes it visible in the [Launchpad](/manual/hub.launchpad) and gives it the credentials to sign in. It is used by whoever administers the applications of the ecosystem.

The satellite application must already exist: here it is only registered and given its credentials; nothing is installed or deployed.

## View the applications

Open **Applications** in the **HUB** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each application, its **Row ID**, **Code**, **Name**, **Description**, **URL**, **Icon**, **Color** and whether it is **Active**. If there are no results, the screen shows "No applications found".

## Register an application

<!-- process: register-app -->

1. Click **New Application**.
2. Type the **Code**: the identifier of the application, up to 64 characters. It only accepts lowercase letters, numbers and hyphens (for example, `billing`). It cannot be changed afterwards.
3. Type the **Name** people will see in the Launchpad (up to 128 characters).
4. If you wish, type a **Description**.
5. Type the application's **URL**, starting with `https://` or `http://` (for example, `https://billing.example.com`).
6. If you wish, type the **Icon** (the address of an image, for example `https://example.com/logo.svg`) and choose a **Color** for its card.
7. Type the **Redirect URI**: the address where the application receives the person after signing in (for example, `https://your-app.example.com/auth/callback`). It must be an absolute URL with no fragment.
8. Leave **Active** on so the application is shown in the Launchpad.
9. Click **Create**.

"Created successfully" appears and the **Application Registered** window opens, with the application's credentials ready to paste into its `.env` file.

1. Click **Copy .env block** and paste the content into the satellite application's configuration.
2. Click **I have copied the credentials**.

The secret is shown only once and cannot be recovered afterwards: if you close the window without copying it, you will have to delete the application and register it again. If the **Code** is already in use, the screen warns you and nothing is registered.

When the application is registered, the administrator role receives access to it. For other people to see it in the Launchpad, their role must include access to that application (see [Roles](/manual/iam.role)); someone who already had a session open may need to sign in again. Then [open the application from the Launchpad](/manual/hub.launchpad#hub.launchpad.open-an-application).

## Edit an application

1. In the application's row, click **Open menu** and **Edit**.
2. Change the **Name**, the **Description**, the **URL**, the **Icon**, the **Color** or **Active**. The **Code** is locked and cannot be modified.
3. Click **Save**.

"Updated successfully" appears. A deactivated application stops being shown in the Launchpad and its users can no longer sign in to it until you reactivate it, but it stays in this list. The **Redirect URI** is only asked for when registering.

## Delete an application

1. In the application's row, click **Open menu** and **Delete**.
2. Read the warning: deleting it immediately and irreversibly revokes its credentials and sign-in access from that application; no active session of the application will be able to renew.
3. Confirm with **Delete**.

"Deleted successfully" appears and the application disappears from the list and from the Launchpad. Its **Code** becomes free to register another application with the same code.
