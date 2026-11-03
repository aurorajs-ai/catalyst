---
route: /tools/mailbox
---

# Mailboxes

This screen gathers the mailboxes the platform logs into: to read the mail that arrives (inbound), to send mail from them (outbound), or both. Each direction is configured separately, with its own provider, its own secret and its own status.

## View the mailboxes

Open **Mailboxes** in the tool menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each mailbox, its **Name**, its **Status**, its e-mail **Address**, the **Sender name**, the **Inbound provider**, the **Outbound provider** and its **RowId**. If there are no results, the message "No mailboxes found." appears.

The **Status** column summarizes the two directions of the mailbox: it shows the worse of the two. That column cannot be sorted, filtered or exported. To see the status of each direction separately, open the mailbox. See [Understand the statuses](/manual/tools.mailbox#tools.mailbox.understand-the-statuses).

## Create a mailbox

To open the form and save it, see [Forms](/manual/general.03-formularios). These are the fields of this screen:

1. Press **New Mailbox**.
2. Fill in **Name**: tell other administrators what the mailbox is for (for example, "Supplier invoices"). Maximum 128 characters.
3. Fill in **Address**: the e-mail address of the mailbox. It must be unique, so you cannot register two mailboxes with the same address. It is the address mail is sent from and the user the platform identifies itself as with the provider.
4. Optionally, fill in **Sender name**: the name recipients see next to the address. If you leave it empty, they only see the address.
5. To read mail, choose an **Inbound provider**: **Google**, **IMAP** or **Microsoft 365**.
6. To send mail, choose an **Outbound provider**: **Google**, **Microsoft 365** or **SMTP**.
7. When you choose a provider, the secret field of that direction is filled with a template. Replace its values with those of your account in **Inbound secret (JSON)** or **Outbound secret (JSON)**. If you change your mind and want the template back, press **Reload template**.
8. Press **Create**.

The mailbox appears in the list. You can leave one of the two directions without a provider if the mailbox is only used to read or only to send.

Keep in mind:

- Each provider requires its secret in its own format. If the secret is not valid, the screen tells you which field fails and nothing is saved.
- If you choose a provider, you must provide its secret. A secret without a provider is not saved either.
- The secret is stored encrypted and is never shown again.
- When saved, each direction with a provider is left as **Configured**: it has not been tested yet. Test the connection to check that it works (see [Test the connection](/manual/tools.mailbox#tools.mailbox.test-the-connection)).

## Edit a mailbox and change a secret

To open the form of an existing mailbox, see [Forms](/manual/general.03-formularios). When editing, next to each provider you see the current status of that direction.

The **Inbound secret (JSON)** and **Outbound secret (JSON)** fields appear empty, with the hint "The stored secret is never shown. Leave empty to keep it, or paste a new one."

1. To keep a secret, leave it empty.
2. To change it, paste the new secret into its field.
3. Press **Save**.

These situations require pasting a new secret:

| You change | What you must do |
| --- | --- |
| The provider of a direction | Paste a new secret in the format of the new provider. Otherwise it is not saved. |
| The **Address** of a mailbox whose provider is **Google** or **Microsoft 365** | Paste a new secret in that direction. Otherwise the screen warns you and nothing is saved, not even what you changed in the other direction. |
| The **Address** of a mailbox whose provider is **IMAP** or **SMTP** | No new secret is needed, but the direction goes back to **Configured** and you must test it again. |

## Understand the statuses

Each direction of the mailbox shows a status. The platform maintains it; it cannot be edited.

| Status | Meaning |
| --- | --- |
| **Configured** | A secret is stored, but it has not been tested yet. |
| **Verified** | The last connection test worked. |
| **Connection error** | The last test failed, or mail reading detected that the provider rejects the credentials. |

A direction without a provider shows no status.

When mail reading detects rejected credentials, the inbound direction changes to **Connection error** and the platform stops reading that mailbox. It reads it again when you save a new secret or when **Test inbound** gives a successful result.

## Test the connection

You can check each direction separately. The tests use what is stored, not what you are typing, so save your changes first.

1. In the list, open the three-dot menu of the mailbox. You can also open the mailbox: its toolbar has the same buttons.
2. Choose **Test inbound** to check that the platform can reach the mailbox.
3. Choose **Test outbound** to check sending. A dialog opens: type in **Recipient** the address that will receive the e-mail and press **Send test**.

The outbound test sends a real test e-mail from the mailbox to the address you enter; use your own address or a colleague's.

Each option is disabled if that direction has no provider. Inside the mailbox, they are also disabled while there are unsaved changes.

A notice shows the result and the status of the direction is updated:

- If it works, you see "The inbox was reached successfully." or "The test e-mail was accepted by the provider.", and the direction becomes **Verified**.
- If it fails, you see "The test failed:" followed by the reason (for example, "the credentials were rejected" or "the provider is not available"), and the direction becomes **Connection error**.
- If the platform mailer is disabled, the outbound test fails with the reason "the platform mailer is disabled" and the status does not change. It is an installation setting, not a mailbox one: tell whoever administers the application.

All mail sent through a mailbox goes out with the mailbox **Address** as the sender, and with its **Sender name** if it has one.

To delete a mailbox, see [Lists](/manual/general.02-listados).
