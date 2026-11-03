---
route: /o-auth/application
---

# Applications

An application is a program or service that signs in or asks for access through OAuth: for example the panel itself, or a service that connects machine to machine. Each one is registered here, together with how it identifies itself. It is used by the people who administer OAuth access.

This screen follows the common behavior of lists and forms: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

## Create an application

1. Click **New Application**.
2. Type the **Code** (required, up to 64 characters). It is the public identifier of the application and it cannot be repeated. Lowercase with hyphens is recommended, for example `my-app`.
3. Type the **Name** (required, up to 128 characters).
4. Choose the **Token endpoint auth method** (required). See the table in the next section.
5. If you chose **Client secret (HTTP Basic)**, type a **Secret**, or click **Generate password** so the screen proposes one. Note it down right then: it is never shown again.
6. Turn on **IsMaster** only for a master record of the system (see below).
7. Click **Create**.

The application appears in the list. The **Clients** column shows the linked clients; a newly created application has none until it is linked from the [Clients](/manual/o-auth.client) screen.

If you choose **Client secret (HTTP Basic)** and there is no secret, the screen warns that a confidential application requires a secret: enter one or switch the method to **None (public client)**.

## Register an application with its client

<!-- process: register-application -->

For an application to sign in or ask for access, it has to be registered and linked to a client, which defines how it does so (the grant type and the return address).

1. On this screen, create the application: see [Create an application](/manual/o-auth.application#o-auth.application.create-an-application).
2. On the clients screen, create the client and choose the application in **Applications**: see [Create a client](/manual/o-auth.client#o-auth.client.create-a-client).
3. Check that the client is **IsActive**: an inactive client is treated as if it did not exist.
4. Come back to this list: the **Clients** column now shows the linked client.

From then on the application can be used with the client's return address and grant type.

## Authentication method

| Option | When to use it |
| --- | --- |
| **None (public client)** | The application cannot keep a secret, such as a web application that runs in the browser. It identifies itself only with its code and has no secret. |
| **Client secret (HTTP Basic)** | The application runs on a server and can keep a secret. It identifies itself with its code and its secret. |

The application can only identify itself with the method you declare here: if it presents the other one, or a wrong secret, it is rejected. The secret is never shown after it is saved, and when you edit an application the **Secret** field does not appear.

## What IsMaster means

**IsMaster** marks the record as one of those shipped with the system, such as the **Aurora** application. Turning it on does not grant extra permissions. Do not delete the master records shipped with the system: the panel's own sign-in depends on them.

## Edit or delete an application

Use the three-dot menu of the row: see [Act on a row](/manual/general.02-listados#general.02-listados.actuar-sobre-una-fila) and [Delete a row](/manual/general.02-listados#general.02-listados.eliminar-una-fila). Delete an application only when it is no longer used.
