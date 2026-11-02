---
route: /business-partner-portal/legal-entity-contact
---

# Legal Entity Contacts

A legal entity contact is a person who receives, by e-mail, the notices about invoice processing for a company. Each contact belongs to a single company and chooses which notice types to subscribe to. The people who administer the portal use it.

## View the contacts

Open **Legal Entity Contacts** in the portal menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

For each contact the list shows its **Legal Entity**, **Name**, **Email**, **Language**, **Notification Types** and whether it is **Active**. When there are no results, the message "No legal entity contacts found." appears.

## Edit a contact

To open a contact's form and save it, see [Forms](/manual/general.03-formularios). On this screen the form opens in a window. These are its fields; those marked with an asterisk are required.

1. Change the **Name** *. Up to 128 characters.
2. Change the **Email** *: the address where notices arrive. Up to 128 characters.
3. Choose the **Language** in which the contact receives notices. If you choose none, the platform default language is used.
4. Choose the **Notification Types** to subscribe to. You can choose several; the list shows the first one and how many more there are. With no type, the contact receives no notices.
5. Turn **Active** on or off.
6. Press **Save**.

A contact's company cannot be changed from the form.

## Choose the notice types

Each notice type is sent at a specific moment of the company's invoice processing. The labels appear as the screen shows them.

| Notice type | When it is sent |
| --- | --- |
| Duplicate Invoice | An invoice goes to review because it is a duplicate. |
| Blocked Without Supplier | An invoice goes to review because no supplier could be assigned. |
| Invoice In Review | An invoice goes to review for a reason that has no notice of its own. |
| Sap Send Error | Sending an invoice to the ERP fails. |
| Hold Released | An invoice hold is released. |
| Incomplete Legal Entity Configuration | The platform cannot read the company mailbox because its mail provider rejected the credentials, or cannot archive the company invoices because of an archive connection problem. It is not repeated for every invoice. See [Legal Entities](/manual/business-partner-portal.legal-entity). |
| Supplier Tin Mismatch | An invoice goes to review because the supplier tax ID read from it does not match the one of the assigned supplier. |

When one of these happens, the platform sends an e-mail to each **Active** contact of that company subscribed to that notice type, one per contact and in its **Language**. An inactive contact receives nothing but is kept. If an e-mail cannot be delivered, the invoice processing carries on without it.

## Deactivate a contact

1. Open the contact and turn **Active** off.
2. Press **Save**.

The contact stops receiving notices and stays in the list so you can reactivate it. To delete a contact, see [Lists](/manual/general.02-listados).
