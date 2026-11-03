---
route: /o-auth/client
---

# Clients

A client describes how an application gets access: with which grant type, to which address the user returns after signing in, and which applications use it. It is used by the people who administer OAuth access.

This screen follows the common behavior of lists and forms: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

## Create a client

Before creating a client, create the application it will serve: see [Register an application with its client](/manual/o-auth.application#o-auth.application.register-an-application-with-its-client).

1. Click **New Client**.
2. Choose the **Grant Type** (required). See the table in the next section.
3. In **Applications**, choose the applications that will use this client.
4. Type the **Name** (required, up to 128 characters).
5. If the type is **Authorization Code**, type in **Redirect** the address the user returns to after signing in: a full address that starts with `http://` or `https://`, with no `#`, for example `https://myapp.example.com/callback`. It must match exactly the one the application uses; if it does not, the sign-in is rejected.
6. Leave **IsActive** on so the client can be used.
7. Click **Create**.

The client appears in the list, with its applications in the **Applications** column.

## Grant types

| Type | What it is for |
| --- | --- |
| **Authorization Code** | A person signs in to an application and the application receives access on their behalf. It is the one the panel itself uses. |
| **Client Credentials** | A service connects machine to machine, with no person involved. It acts as the client's service account; the client must have exactly one active service account, or the request is rejected (see [Accounts](/manual/iam.account)). |
| **Refresh Token** | Lets access be renewed without asking for the credentials again. |

## Activate or deactivate a client

A client with **IsActive** turned off is treated as if it did not exist: no application can use it to sign in or to ask for access. Deactivate it to suspend a connection without deleting it.

## Fields that have no effect today

- **AuthUrl**, **ScopeOptions**, **AccessTokenLifetimeSeconds** and **RefreshTokenLifetimeSeconds** are saved, but today they do not change how sign-in behaves. The real duration of access is set by the platform configuration, not by these fields. You can leave them empty.
- **IsMaster** marks the client as one of those shipped with the system and grants no extra permissions. Do not delete the master clients shipped with the system: the panel's own sign-in depends on them.

## See the clients by grant type on the dashboard

The **Clients by grant type** widget draws a bar chart with the number of clients of each type. It is added to the dashboard like any other widget, from the **Charts** tab, and it only appears in the catalog if your account can view clients. To add it, see [Add a widget](/manual/dashboard.layout#dashboard.layout.add-a-widget).

## Edit or delete a client

Use the three-dot menu of the row: see [Act on a row](/manual/general.02-listados#general.02-listados.actuar-sobre-una-fila) and [Delete a row](/manual/general.02-listados#general.02-listados.eliminar-una-fila).
