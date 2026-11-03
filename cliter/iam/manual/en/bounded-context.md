---
route: /iam/bounded-context
---

# Bounded Contexts

A bounded context is a functional area of the application (for example, access management) that groups its modules and the permissions that protect them. This screen creates and maintains those areas and the permissions of each one. It is used by whoever administers access to the application.

## View the bounded contexts

Open **Bounded contexts** in the **IAM** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each one, its **RowId**, **Name**, **Root**, **Sort** and whether it is **IsActive**. If there are no results, the message "No bounded contexts found." appears.

## Create a bounded context

1. Press **New Bounded Context**.
2. Type the **Name**. It is required and cannot exceed 128 characters.
3. Type the **Root**, the short folder name of the area in the application (for example, `catalog`). It is required, cannot exceed 64 characters and cannot repeat in another bounded context.
4. If you want, type a whole number in **Sort** to set the position of the bounded context.
5. Turn on **IsActive** if the bounded context must be available. It is off by default.
6. Press **Create**.

The bounded context appears in the list. If the **Root** already exists, the screen warns you and nothing is saved. The rest of the form behavior is in [Forms](/manual/general.03-formularios).

<!-- video: bounded-context-create -->

Permissions are added after creating it: the **Permissions** section only appears when editing (see [Manage the permissions of a bounded context](/manual/iam.bounded-context#iam.bounded-context.manage-the-permissions-of-a-bounded-context)).

## Manage the permissions of a bounded context

When you edit a bounded context, the **Permissions** section appears below the form with the list of that bounded context's permissions. It shows their **Row Id**, **Name**, **Bounded Context** and **Roles**, and works like any [list](/manual/general.02-listados). Permissions are explained in detail in [Permissions](/manual/iam.permission).

To add a permission:

1. Press **New Permission**.
2. In the **Create Permission** window, type the **Name**. It is required and cannot exceed 128 characters.
3. Press **Create**.

The permission appears in the list and belongs to this bounded context.

To change or remove a permission, open the three-dot menu of its row and choose **Edit** or **Delete**.
