---
route: /iam/role
---

# Roles

A role groups permissions into a reusable set that is later given to accounts. Here you create roles, choose their permissions and decide how the session starts for the people who hold them. To give a person access, see [Accounts](/manual/iam.account).

The list and the forms work like the rest of the application: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

## Create a role

1. Press **New Role**.
2. Type the role **Name** (required, up to 128 characters).
3. If you want, fill in **Code** with a short code for the role (up to 64 characters).
4. Press **Create**.

The role appears in the list with no permissions. To give it permissions, edit it: see [Assign permissions to a role](/manual/iam.role#iam.role.assign-permissions-to-a-role).

| Field | What it is |
| --- | --- |
| **Name** | The role name. Required. |
| **Code** | Optional, unique code of the role. |
| **DefaultRedirection** | Screen that people with the role reach when they sign in. |
| **HasHiddenVerticalNavigation** | Asks for the sidebar to start collapsed. |
| **IsMaster** | Marks the role as a master role (a role that belongs to the system). |

The list also shows the **RowId**, a sequential number the application assigns.

## Assign permissions to a role

This is only possible once the role exists: when you edit it, the form shows the **Permissions** section below.

1. Open the role with **Edit**.
2. In the **Permissions** section, press **Link**.
3. In the **Permissions** window, find the permissions you want and select them.
4. Confirm with **Link**.

The permissions appear in the role's **Permissions** section.

To remove permissions, press **Unlink** on a permission row, or select several and press **Unlink selected**.

- Permissions you link or unlink do not apply to the current session: anyone who holds the role must sign out and sign in again to see them.
- You can only give a role the permissions you have yourself. If you try to add one you do not have, the application rejects the change, unless you hold the full administration permission.

## Copy the permissions of one role to another

Use it to create a new role with the same permissions as another.

1. In the source role row, open the three-dot menu and choose **Copy permissions**.
2. A notice shows how many permissions were copied to the clipboard.
3. In the target role row, open the menu and choose **Import permissions**.
4. Read the confirmation: the target role's current permissions are replaced by the copied ones. Press **Import permissions** to continue or **Cancel** to leave it as it is.

The application reports how many permissions were added and how many removed. If some copied permissions do not exist in this environment, they are skipped and the notice counts them.

- A role with no permissions cannot be copied.
- If the clipboard does not hold permissions copied from a role, the application warns you and changes nothing.

## Choose how a role's session starts

Two fields of the role form change what the person sees when signing in.

1. Open the role form with **New Role** or **Edit**.
2. In **DefaultRedirection**, type the path of the screen they should land on, for example `/iam/account`.
3. Turn on **HasHiddenVerticalNavigation** if the sidebar should start collapsed.
4. Press **Create** or **Save**.

- The redirection applies only at sign-in. It must be a path inside the application, starting with `/`; any other value is ignored. If the person arrived asking for a specific screen, that screen wins. With several roles, the redirection of the first role that has one is used.
- With hidden navigation, the sidebar collapses once at sign-in. The person can expand it again whenever they want. With several roles, one is enough to ask for it.
