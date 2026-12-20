---
route: /iam/account
---

# Accounts

An account is what lets a person or a system sign in to the application. Administrators use this screen to create accounts, decide which roles and tenants each one has, and keep them up to date.

## View the accounts

To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each account, its **Tenants**, **Tags** and **Scopes** (with the number of items; hover to see their names), **Email**, **Name**, **Surname**, **Code**, **Username**, whether it is **Active**, its **Type** and **Managed by**. When nothing matches, the message "No accounts found." appears.

## Create an account

To open the form and save it, see [Forms](/manual/general.03-formularios). These are the steps specific to this screen:

1. Click **New Account**.
2. Choose the **Type**: **User** for a person, **Service** for an integration or an automated system. The type cannot be changed later: if you get it wrong, delete the account and create another one.
3. If the screen shows **Client**, choose the access client. It appears only when more than one is possible for that type; if there is only one, it is chosen for you.
4. Fill in **Email** and, if you want, **Code**. The email cannot match that of another account; the screen warns you when you leave the field.
5. Fill in **Username**. It cannot match that of another account either.
6. If the account is of type **User**, fill in **Name** and **Surname** in the **User** section, and choose its **Language** if needed.
7. For an account of type **User**, type the **Password** and repeat it in **Repeat password**. Click **Generate password** if you prefer the application to suggest one; it is also copied into the repeat field. The strength indicator shows which rules it meets: at least 8 characters, a digit, a special character, a lowercase letter and an uppercase letter.
8. Click **Create**.

The account appears in the list, active by default.

These fields appear only when they make sense:

| Field | When it appears |
| --- | --- |
| **Tenants** and **Add child tenants** | When more than one tenant exists. You must choose at least one; if only one exists, it is assigned for you. With **Add child tenants** on, the account also includes the tenants below the chosen ones, including those created later. |
| **Roles** | When any role exists. |
| **Tags** | When any tag exists. |
| **Scopes** | When the chosen client offers any. |
| **User** (name, surname, language, password) | Only for accounts of type **User**. |

## Give a person access to the application

<!-- process: grant-access -->

For a person to sign in and see what applies to them, you prepare a role, create an account and decide which tenants it belongs to.

1. Check whether a role with the permissions that person needs already exists. If not, create it and assign its permissions: see [Assign permissions to a role](/manual/iam.role#iam.role.assign-permissions-to-a-role).
2. Check that the tenant the person must belong to exists. If not, create it: see [Create a tenant](/manual/iam.tenant#iam.tenant.create-a-tenant).
3. On this screen, click **New Account** and choose the type **User**.
4. Fill in **Email**, **Username**, **Name** and **Surname**.
5. In **Roles**, choose the role or roles prepared in step 1.
6. In **Tenants**, choose the person's tenants (see the table in the previous section for when this field appears).
7. Type a **Password** and repeat it in **Repeat password**.
8. Leave **Active** on and click **Create**.
9. Give the person their email or username and their password. The application sends no notice when the account is created.

The person signs in with those credentials and sees the options their roles allow. To change their access later, see [Change the roles and tenants of an account](/manual/iam.account#iam.account.change-the-roles-and-tenants-of-an-account).

## Change the roles and tenants of an account

1. In the account row, open the three-dot menu and choose **Edit**.
2. Add or remove items in **Roles** and **Tenants**; turn **Add child tenants** on or off if needed.
3. Click **Save**.

Role changes reach the person's permissions the next time they sign in or renew their session. To save new roles, your own account must hold the permissions those roles grant; and to grant a tenant (or turn on **Add child tenants**), your account must hold that tenant and all the tenants below it. Otherwise the screen rejects the change and tells you so.

An account with full administration permissions can only be modified or deleted by another account with those same permissions.

## Deactivate an account

1. Open the account with **Edit**.
2. Turn off the **Active** switch.
3. Click **Save**.

The account can no longer sign in and its open sessions are closed. The same happens when you change an account's password: the person has to sign in again.

## Change an account's password

1. Open the account of type **User** with **Edit**.
2. Type the new **Password** and repeat it in **Repeat password**. If you leave it empty, the password does not change.
3. Click **Save**.

All open sessions of that account are closed.

## Reset two-step verification

If a person loses access to their two-step verification, you can remove it so they set it up again. Only administration accounts with the right permission see this button.

1. Open the account of type **User** with **Edit**.
2. In the **2FA** section, check that **Two-step verification** shows **Active**.
3. Click **Reset 2FA**.
4. Read the notice and click **Reset**, or **Cancel** to leave it as it is.

The message "Two-step verification reset" appears and the state changes to **Not active**. The person will have to set it up again. Their open sessions are kept.

## Impersonate an account

Impersonating lets you use the application as if you were another account, for example to check what that person sees.

1. In the account row, open the three-dot menu and choose **Impersonate**.

You start working as that account. The option appears only if your account has permission to impersonate; it does not appear on your own row or while you are already impersonating.

## Accounts managed by another module

When the **Managed by** column shows a value, another module of the application maintains the account. Its row menu offers only **View** (instead of **Edit** and **Delete**), and the form opens read-only with the notice "Managed record". To modify or delete it, do it from the module that manages it. Click **Back** to return to the list.

## Delete an account

See [Delete a row](/manual/general.02-listados#general.02-listados.delete-a-row). Delete an account only when it is no longer needed; to stop a person from signing in without deleting their account, [deactivate it](/manual/iam.account#iam.account.deactivate-an-account).

An account that has a user cannot be deleted directly: the application refuses with the notice "The account still has a user. Delete the user first." and changes nothing. First [delete the user](/manual/iam.account#iam.account.delete-the-user-of-an-account) and then delete the account. An account without a user is deleted directly.

## Delete the user of an account

Delete the user when the person must no longer sign in with their password but the account must be kept.

1. In the accounts list, open the row menu and choose **Delete user**.
2. Confirm in the dialog.

The user's personal data and password are deleted, and every session of the account is closed. The account is kept as it was: still active or inactive, with its type, roles and tenants. An account without a user cannot sign in with a password.

The **Delete user** option appears only on rows that have a user, if your account has permission for it and if the account is not managed by another module. As when deleting an account, an account with full administration permissions can only be handled by another account with those same permissions.
