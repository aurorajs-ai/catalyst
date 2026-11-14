---
route: /tools/file-storage
---

# File storages

This screen gathers the remote places the platform writes files to. Each file storage has its own provider, its own secret and its own connection status. Other parts of the platform pick one by name when they need to save a file: the platform only writes to it and never reads from it.

## View the file storages

Open **File storages** in the **Tools** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each file storage, its **RowId**, its **Name**, its **Provider** and its **Status**. When nothing matches, it shows "No file storages found."

## Create a file storage

To open the form and save it, see [Forms](/manual/general.03-formularios). These are the fields of this screen:

1. Click **New File storage**.
2. Fill in **Name**: tell the other administrators what it is for (for example, "Purchase invoice archive"). Maximum 128 characters.
3. Choose the **Provider**. Today the list offers **SFTP**.
4. When you choose the provider, the **Secret (JSON)** field fills with a template. Replace its values with those of your server. If you change your mind and want the template back, click **Reload template**.
5. Click **Create**.

The file storage appears in the list with the status **Configured**.

Keep in mind:

- The secret is checked against the format the provider requires. If it is not valid, the screen tells you what fails and nothing is saved.
- The secret is stored encrypted and is never shown again, neither here nor on any other screen.
- The credentials always go inside the secret: the platform uses no other credentials from its environment.

## Understand the statuses

The platform maintains the status; it cannot be edited.

| Status | Means |
| --- | --- |
| **Configured** | A valid secret is saved, but the connection has not been tested yet. |
| **Verified** | The last connection test worked. |
| **Connection error** | The last connection test failed. |

Only a connection test changes the status. If writing a real file fails later, the status does not change: test the connection again to check it. Saving a new secret sets the status back to **Configured**.

## Test the connection

The test writes a test file to the destination. You can run it in two ways:

1. In the list, open the three-dot menu of the file storage and choose **Test connection**.
2. Or open the file storage, or the form of a new one, and click **Test connection** in its toolbar.

In the form, the test uses the secret you typed if you changed it, and you do not need to save first. When creating a file storage it is only enabled once you have chosen a provider and typed the secret. On an existing file storage where you leave the secret alone, it tests the stored one.

A notice shows the result:

- If it works, you see "A test file was written successfully." and the saved file storage becomes **Verified**.
- If it fails, you see "The test failed:" followed by the reason, and the saved file storage becomes **Connection error**.

| Reason | Means |
| --- | --- |
| the stored secret is not valid | The secret does not have the provider's format. |
| the credentials were rejected | The server does not accept the user or key in the secret. |
| the server key does not match the saved fingerprint | The server presents a different key from the one the secret states. |
| the server could not be reached | There is no connection to the server. |
| the test file could not be written | The server answers, but does not allow writing. |

Testing a secret you have not saved yet creates and modifies no file storage and changes no status: it only tells you whether it would work.

## Edit a file storage and change the secret

To open the form of an existing file storage, see [Forms](/manual/general.03-formularios). Next to the **Provider** you see the current status.

The **Secret (JSON)** field appears empty, with the notice "The stored secret is never shown. Leave empty to keep it, or paste a new one."

1. To keep the secret, leave it empty.
2. To change it, paste the new secret into its field.
3. Click **Save**.

If you change the **Provider**, the secret fills with the new provider's template: replace its values before saving.

## Delete a file storage

To delete a file storage, see [Lists](/manual/general.02-listados). If another part of the platform is using it, the screen does not allow deleting it and tells you; stop using it there first.
