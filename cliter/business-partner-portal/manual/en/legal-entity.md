---
route: /business-partner-portal/legal-entity
---

# Legal Entities

A legal entity is a company of the group that receives supplier invoices. This screen holds its tax identity, its address, the mailbox through which invoices arrive, the rounding tolerances of its checks the company's own extraction profile, its partners and the contacts that receive its notices. The people who administer the portal use it.

## View the legal entities

Open **Master > Legal Entities** in the portal menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

Besides the company data, the list shows the linked **Mailbox** and the **Configuration complete** column, which tells whether the company has everything it needs to receive invoices by e-mail. That column cannot be sorted or filtered. When there are no results, the message "No legal entities found." appears.

## Create and edit a legal entity

To open the form and save it, see [Forms](/manual/general.03-formularios).

The form of an existing company has four tabs, in this order: **Legal entity details**, **Contacts**, **Partners** and **Legal entity extraction fields**. When you create a company only **Legal entity details** appears; the other three open when you edit a company that already exists.

**Legal entity details** groups the fields in three sections. Those marked with an asterisk are required.

### Identification

| Field | What to type |
| --- | --- |
| **Code** * | The company's own code. Up to 64 characters. It cannot be repeated. |
| **SAP Company Code** | The company code in the ERP. Up to 64 characters. Without it, the company does not receive invoices by e-mail. |
| **Tax ID (TIN)** * | Tax identification. Up to 64 characters. |
| **Name** * | Short name. Up to 128 characters. |
| **Registration Number** | Commercial registry number. Up to 64 characters. |
| **Legal Name** | Full legal name. Up to 255 characters. |

### Address

| Field | What to type |
| --- | --- |
| **Address Line 1**, **Address Line 2**, **City**, **Postal Code** | Legal address. |
| **Country** * | Chosen from the list. |
| **State / Province**, **County / District**, **Municipality** | Administrative divisions, optional. |

### Configuration

| Field | What to type |
| --- | --- |
| **Mailbox** | The mailbox that receives invoices. See [Link a reception mailbox](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.link-a-reception-mailbox). |
| **Send with unmatched taxes** | Switch. By default an invoice with a tax row that matches no tax of the catalog of the supplier's country goes to manual review. Turn it on if the target ERP works out the tax indicator itself and does not need that match: the invoices of this company are then sent anyway. It is meant for suppliers whose data is not precise enough to place them fiscally (for example, a billing address without country or without region), so their taxes find no match in the catalog. It covers only the rows with no candidate; the rows that match several taxes are governed by the next option. The "i" icon next to the name summarizes what it covers. A difference in the tax amounts or in the document sums always sends the invoice to review. |
| **Send with ambiguous taxes** | Switch. By default an invoice with a tax row that matches two or more taxes of the catalog of the supplier's country goes to manual review. Turn it on if the target ERP works out the tax indicator itself: the invoices of this company are then sent anyway, and the row reaches the ERP without a tax code. It is independent of the previous option: neither covers the case of the other. The "i" icon next to the name summarizes what it covers. A difference in the tax amounts or in the document sums always sends the invoice to review. |
| **Row amount tolerance** * | Rounding difference, in the invoice currency, accepted when each tax row is checked (tax amount = base times rate). Initial value: `0.02`. |
| **Total amount tolerance** * | Rounding difference, in the invoice currency, accepted when the document sums are checked. It is larger than the previous one because rounding accumulates across lines. Initial value: `0.10`. |
| **Active** | An inactive company does not receive invoices by e-mail. |

If your installation defines custom fields for legal entities, they appear in the same form, sometimes in separate tabs. See [Custom field definitions](/manual/tools.custom-field-definition).

When you save, the company appears in the list.

## Link a reception mailbox

The **Mailbox** field picks, from the platform's mailbox catalog, the one that receives this company's invoices. Only mailboxes with an inbound connection configured are offered. Each mailbox serves a single company: the platform files all the mail of the Inbox under the company that reads it, and sharing one would mix up invoices. The company stores no passwords or connection data: they are set in the mailbox. See [Mailboxes](/manual/tools.mailbox).

A company with no mailbox does not receive invoices by e-mail.

## Understand whether the configuration is complete

The platform reads a company's mail only if the company is **Active**, has a **SAP Company Code** and has a linked mailbox whose inbound connection is configured and not in connection error.

When something is missing, the **Configuration incomplete** alert appears while you edit the company, with one line per problem:

| Message | What to do |
| --- | --- |
| The SAP company code is missing. | Fill in **SAP Company Code**. |
| No reception mailbox is linked. | Choose a **Mailbox**. |
| The linked mailbox has a connection error: its provider rejected the credentials or its last test failed. | Fix the mailbox in the mailbox catalog and test it again. |
| The linked mailbox has no inbound connection configured. | Configure the mailbox inbound connection in the mailbox catalog. |

When the mail provider rejects the mailbox credentials, the platform stops reading it and sends an e-mail to the [company contacts](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.manage-the-company-contacts) subscribed to the **Incomplete Legal Entity Configuration** notice.

The alert does not appear on a new company, and it disappears when you save the changes that fix the problem or when the mailbox is fixed.

## Test the mailbox connection

While editing a company, the **Test mailbox connection** button checks that the platform can sign in to the linked mailbox.

1. Save any pending changes first: the test uses what is saved, and the button is disabled while there are unsaved changes.
2. Press **Test mailbox connection**.

The result appears as a message:

- "The mailbox connection works." The connection is correct.
- "The mailbox connection works. The test created the missing folder: ..." The test created the folder for processed invoices inside the Inbox, which the flow needs.
- "The mailbox connection failed: ...", followed by the reason: the company has no linked mailbox, the mailbox has no inbound connection or is in connection error (fix it in the mailbox catalog), the provider rejected the credentials, the mailbox could not be reached, the Inbox is missing or the processed folder could not be created, or the provider is unavailable or returned an unexpected response.

This test does not change the mailbox status in the catalog; the mailbox's own test does that. See [Mailboxes](/manual/tools.mailbox).

## Test the archive connection

The **Test archive connection** button only appears while editing a company, and only if your installation archives sent invoices. Use it like the previous one: save pending changes first and press the button. The message says "The archive connection works." or "The archive connection failed: ..." with its reason (archiving not enabled, configuration not saved yet, credentials rejected, server unreachable, server key different from the saved one, or the test file could not be stored).

If the test works, the company's invoices that stayed unarchived while the connection was failing are archived again.

## Manage the company contacts

A contact is a person who receives, by e-mail, the notices about the company's invoice processing. Each contact belongs to a single company. Contacts are managed from the **Contacts** tab of the company: there is no separate screen in the menu.

The tab shows the company's contacts with their **Name**, **Email**, **Language**, **Notification Types** and whether each is **Active**. To search, filter and choose columns, see [Lists](/manual/general.02-listados). When there are no results, the message "No legal entity contacts found." appears.

### Create or edit a contact

To open a contact's form and save it, see [Forms](/manual/general.03-formularios). The form opens in a window; the contact stays in the company you are editing, and its company cannot be changed from the form. Fields marked with an asterisk are required.

1. In the **Contacts** tab, press **New Legal Entity Contact**, or open an existing one from its row menu with **Edit**.
2. Type the **Name** *. Up to 128 characters.
3. Type the **Email** *: the address where notices arrive. Up to 128 characters.
4. Choose the **Language** in which the contact receives notices. If you choose none, the platform default language is used.
5. Choose the **Notification Types** to subscribe to. You can choose several; the list shows the first one and how many more there are. With no type, the contact receives no notices.
6. Turn **Active** on or off.
7. Press **Save**.

The contact appears in the tab.

## Choose the notice types

Each notice type is sent at a specific moment of the company's invoice processing. The labels appear as the screen shows them.

| Notice type | When it is sent |
| --- | --- |
| Duplicate Invoice | An invoice goes to review because it is a duplicate. |
| Blocked Without Supplier | An invoice goes to review because no supplier could be assigned. |
| Invoice In Review | An invoice goes to review for a reason that has no notice of its own. |
| Sap Send Error | Sending an invoice to the ERP fails. |
| Hold Released | An invoice hold is released. |
| Incomplete Legal Entity Configuration | The platform cannot read the company mailbox because its mail provider rejected the credentials, or cannot archive the company invoices because of an archive connection problem. It is not repeated for every invoice. See [Test the mailbox connection](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.test-the-mailbox-connection). |
| Supplier Tin Mismatch | An invoice goes to review because the supplier tax ID read from it does not match the one of the assigned supplier. |

When one of these happens, the platform sends an e-mail to each **Active** contact of that company subscribed to that notice type, one per contact and in its **Language**. An inactive contact receives nothing but is kept. If an e-mail cannot be delivered, the invoice processing carries on without it.

## Deactivate a contact

1. In the **Contacts** tab, open the contact and turn **Active** off.
2. Press **Save**.

The contact stops receiving notices and stays in the tab so you can reactivate it. To delete a contact, see [Lists](/manual/general.02-listados).

## Set the company extraction profile

The **Legal entity extraction fields** tab is the company level of the extraction profile: for each dictionary field, the company can decide whether it is required, add a context and set its admitted values. A company row replaces the global row of the same field as a whole. To understand which level wins, see [Extraction template](/manual/business-partner-portal.extraction-template-field).

The table shows **Extraction field**, **Required**, **Context** and **Admitted values**. To search, filter and choose columns, see [Lists](/manual/general.02-listados).

1. Press **New Legal entity extraction field**.
2. Choose the **Extraction field** *. Each option shows its code and, in brackets, its scope and origin. A company can only have one row per field.
3. The form is filled with the values of the global configuration of that field, as a starting point. It is not linked to it: change whatever you need.
4. Turn on **Required** if the invoice is not complete without this field.
5. Write the **Context**: additional instructions to help extract this field in this company's invoices.
6. Add the **Admitted values**: the values the field usually takes. Each value takes up to 128 characters.
7. Press **Create**.

The row appears in the table. To change it, open it from its row menu with **Edit**: the **Extraction field** can no longer be changed; if you got it wrong, delete the row and create another. **Delete** returns the field to the global configuration.

## Link partners to the company

The **Partners** tab shows the partners linked to the company. **Link** lets you choose the ones to add, and **Unlink** or **Unlink selected** removes them. See [Partners](/manual/business-partner-portal.business-partner).

## Prepare a company to receive invoices

<!-- process: set-up-legal-entity -->

This walk-through leaves a company ready to receive invoices by e-mail and to notify its contacts.

1. [Create the company](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.create-and-edit-a-legal-entity) with its tax identity and its **SAP company code**.
2. [Link a mailbox](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.link-a-reception-mailbox). The mailbox is configured beforehand in [Mailboxes](/manual/tools.mailbox).
3. [Check that the configuration is complete](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.understand-whether-the-configuration-is-complete) and [test the mailbox connection](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.test-the-mailbox-connection).
4. Add the contacts in the **Contacts** tab of the company and [choose which notices each one receives](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.choose-the-notice-types) (optional step).

From then on, documents that reach the mailbox become invoices; the walk-through continues in [Purchase invoices](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.review-an-invoice-received-from-a-supplier).
