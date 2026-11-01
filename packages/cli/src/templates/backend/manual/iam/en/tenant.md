---
route: /iam/tenant
---

# Tenants

A tenant is an organization (a company, a department or a client) that has its own data space. Use this screen to create tenants, arrange them in hierarchies and see which accounts belong to each one. The common list tools are explained in [Lists](/manual/general.02-listados) and the form tools in [Forms](/manual/general.03-formularios).

## Create a tenant

1. Press **New Tenant**.
2. Type the **Name** (required, up to 128 characters).
3. Optionally, type a short, unique **Code**, for example `ACME` (up to 64 characters).
4. If the tenant belongs under another one, pick it in **Parent**. Leave it empty for a top-level tenant.
5. Turn on **Active** if the tenant must be enabled. A new tenant starts inactive.
6. Press **Create**.

The tenant appears in the list. If another tenant already uses the code, the screen warns you and nothing is saved.

## Arrange tenants in a hierarchy

Each tenant can have a **Parent**, so you can reflect divisions, subsidiaries or departments of one organization.

1. In the list, open the row menu (three dots) of the tenant and choose **Edit**.
2. In **Parent**, pick the tenant it belongs under, or leave it empty to make it top-level.
3. Press **Save**.

The **Tenant** column of the list shows the name of each row's parent.

## Activate or deactivate a tenant

1. Open the tenant with **Edit**.
2. Change the **Active** switch.
3. Press **Save**.

The **Active** column of the list reflects the change.

## See the accounts of a tenant

The **Accounts** column of the list shows the emails of the accounts that belong to each tenant. You can search and filter by it like any other column.

This screen does not assign accounts to tenants. To give a person access, see [accounts](/manual/iam.account).

## Tenants managed by another module

Some tenants are created and maintained by another module of the application. The **Managed by** column says which one; it is empty for tenants managed from this screen.

For a managed tenant the row menu offers **View** instead of **Edit** and **Delete**. When you open it, the **Managed record** notice explains that you must edit or delete it from the module that manages it; the fields are locked and you can only press **Back**.

## Edit or delete a tenant

They work as in any list: see [Act on a row](/manual/general.02-listados#general.02-listados.actuar-sobre-una-fila) and [Delete a row](/manual/general.02-listados#general.02-listados.eliminar-una-fila). Tenants managed by another module cannot be edited or deleted from here.
