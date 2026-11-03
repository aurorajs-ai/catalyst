---
route: /o-auth/scope
---

# Scopes

A scope is a name that identifies a kind of access an application can ask for when signing in (for example `EDIT`). This screen maintains the catalog of scopes; it is used by the people who administer OAuth access.

This screen follows the common behavior of lists and forms: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

## Create a scope

1. Click **New Scope**.
2. Type the **Code** (required, up to 64 characters). It is the short name that identifies the scope and it cannot be repeated. Uppercase with underscores is recommended, for example `READ_USERS`.
3. Type the **Name** (required, up to 128 characters), which explains the scope to whoever reads it.
4. Click **Create**.

The scope appears in the list. The **RoleIds** column shows the roles linked to the scope; this form does not let you change them.

## What changes when you create a scope

Creating, editing or deleting a scope only changes the catalog. It does not change what an account can do: that depends on the account's roles, which are managed in [Roles](/manual/iam.role).

## Edit or delete a scope

Use the three-dot menu of the row: see [Act on a row](/manual/general.02-listados#general.02-listados.actuar-sobre-una-fila) and [Delete a row](/manual/general.02-listados#general.02-listados.eliminar-una-fila).
