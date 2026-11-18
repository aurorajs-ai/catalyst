---
route: /business-partner-portal/business-partner
---

# Business Partners

A business partner is a company you work with, usually a supplier. On this screen you register the partner, choose which legal entities of your group it works with, and manage, inside its record, its contacts (with or without portal access), its addresses and its invoice extraction profile. The partner's payment methods are managed in [Partner payment methods](/manual/business-partner-portal.partner-payment-method).

## Browse the business partners

Open **Business Partners** in the **Master** group of the **Business Partner Portal** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows one row per partner, with its **Name**, **External ID**, **Type**, **Tax ID (TIN)**, **Purchases fiscal position**, **Email**, **Website**, the phone data and its **Legal Entities**. When there are none, it shows "No business partners found.".

## Create a business partner

1. Press **New Business Partner**.
2. Under **Tenant Information**, type the partner's **Name**. Optionally enter its **Tenant Code**, and leave the **Tenant Active** switch on if the partner must be able to operate.
3. Choose one or more values in **Type**: Customer, Supplier, Vendor, Affiliate, Partner or Other. For a supplier, choose Supplier.
4. In **Legal Entities**, choose the legal entities of your group the partner works with. You must choose at least one. Legal entities are explained in [Legal entities](/manual/business-partner-portal.legal-entity).
5. If you know them, fill in **Tax ID (TIN)**, **External ID**, **Email**, **Website** and **Purchases fiscal position**.
6. Press **Create**.

**Name**, **Type** and **Legal Entities** are required. See [Forms](/manual/general.03-formularios) for how forms work in general.

When you create the partner, the portal automatically prepares its own access space, with the name and code you typed. Everything happens at once: if anything fails, neither the partner nor its space is saved. The contacts with access that you add later always belong to that space.

## Edit a business partner

1. On the partner's row, press **Open menu** and **Edit**.
2. Change what you need.
3. Press **Save**.

If you change **Name**, **Tenant Code** or the **Tenant Active** switch, the partner's access space is updated with them. The form of an existing partner has four tabs, in this order: **Partner details**, **Addresses**, **Contacts** and **Extraction fields**. When you create a partner only **Partner details** shows; the other three open when you edit an existing partner and are described below.

**External ID** holds the partner's identifier in the ERP system, so both records can be matched. **Purchases fiscal position** is the fiscal position proposed by default on this partner's purchase invoices; you choose it among those in [Fiscal positions](/manual/fiscal.position). If you leave it empty, the fiscal position is chosen invoice by invoice.

## Record a partner's tax ID

Type the tax identifier in **Tax ID (TIN)** as it appears on the partner's invoices. The portal neither validates its format nor prevents duplicates.

The portal uses it to recognize the supplier when an invoice arrives. In that comparison, upper or lower case, spaces, hyphens and dots do not matter, and a two-letter country prefix is ignored: `ES-B12345678`, `B 12345678` and `b12345678` are recognized as the same identifier. A misspelled or missing tax ID prevents the supplier's invoices from being assigned to this partner. See [Purchase invoices](/manual/business-partner-portal.purchase-invoice-header).

## Add a contact

In the **Contacts** tab of a partner you are editing:

1. Press **New Partner Contact**.
2. Fill in **First Name**, **Last Name** and **Email**, which are required.
3. Optionally fill in **Position**, **Department**, **Phone**, **Phone Country Prefix**, **Mobile**, **Mobile Country Prefix** and **Notes**.
4. Turn on **Active** if the contact is in force.
5. Press **Create**.

The contact appears in the table. To change or delete it, use **Open menu** on its row. See [Forms](/manual/general.03-formularios) for the general behavior.

## Give a contact portal access

A contact with access can sign in to the portal with their email.

1. Create the contact, or edit it from its row with **Open menu** and **Edit**.
2. Turn on **Has Portal Access**. The **Access Credentials** section appears.
3. Type a **Password** of at least 8 characters. You can show or hide it, or press **Generate password** to let the portal suggest one.
4. Press **Create** or **Save**.

The portal creates the contact's account inside the partner's space, with the contact's **Email** as the user name and its **First Name** and **Last Name**. The password is required the first time access is turned on. In the table, the **Account** column shows the email of the created account.

While access stays on, later changes to **First Name**, **Last Name** or **Email** are carried to the account. Type a **Password** only if you want to change the current one; if you leave it empty, it is not touched. In the opposite direction, if the person changes their email, first name or last name from their own profile, the contact is updated with those values.

## Remove a contact's portal access

1. On the contact's row, press **Open menu** and **Edit**.
2. Turn off **Has Portal Access**.
3. Press **Save**.

The contact's account is deleted and can no longer sign in; the contact itself stays as a point of contact. If you **delete** the contact instead, its account is deleted too.

## Mark the primary contact

In the contact form, turn on **Primary Contact**. Each partner can have only one primary contact: if you try to mark a second one, the screen rejects the change and warns that the partner already has one. To change it, first unmark the current one.

## Add an address

In the **Addresses** tab of a partner you are editing:

1. Press **New Address**.
2. Choose the **Type**: Billing, Shipping, Office, Warehouse, Headquarters or Other.
3. Type **Address line 1** and **City**, and choose the **Country**. These three are required, as is the **Type**.
4. Optionally fill in **Label**, **Address line 2**, **Postal code**, **Region**, **Province**, **Municipality**, **Latitude**, **Longitude**, **SAP address ID** and **Notes**.
5. Turn on **Primary address** if it is the partner's usual address, and leave **Active** on if it is in use.
6. Press **Create**.

The address appears in the table. To change or delete it, use **Open menu** on its row.

## Configure a partner's extraction profile

The **Extraction fields** tab defines, for this supplier, which data the portal must read from its invoices and under which conditions. What you set here takes precedence over what is defined for its legal entities and over the general template. How the three levels combine is explained in [Extraction template](/manual/business-partner-portal.extraction-template-field).

The table shows, for each configured field, its **Extraction field**, whether it is **Required**, its **Context** and its **Admitted values**.

1. Press **New Partner extraction field**.
2. Choose the **Extraction field**. Each option shows its code, scope and origin.
3. When you choose it, the form is filled as a starting point with the values the field already has in one of the partner's legal entities or, if there is none, in the general template. You can change them.
4. Adjust **Required**, type in **Context** any additional instructions that help the extraction (the information icon reminds you of this) and add **Admitted values** if the field accepts only some.
5. Press **Create**.

Each partner has at most one row per extraction field. Once saved, the **Extraction field** cannot be changed: to use another one, delete the row and create a new one. The values copied on creation stay unlinked: if the legal entity or the template changes later, the partner's row keeps its own.

## Delete a business partner

1. On the partner's row, press **Open menu** and **Delete**.
2. Confirm in the dialog. The action cannot be undone.

Deleting a partner deletes, at the same time, the access accounts of its contacts and its access space in the portal. If anything fails, nothing is deleted. Before deleting, check that nobody from the partner still needs to sign in to the portal.

## Register a supplier from start to finish

<!-- process: onboard-supplier -->

This walk-through leaves a supplier registered with its contacts, its portal access and its payment methods.

1. Check that the companies it will work with exist: [create a legal entity](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.create-and-edit-a-legal-entity) (optional step). The partner needs at least one.
2. If it will use a payment method that is not in the catalog, [create it](/manual/business-partner-portal.payment-method#business-partner-portal.payment-method.create-a-payment-method) (optional step).
3. [Create the partner](/manual/business-partner-portal.business-partner#business-partner-portal.business-partner.create-a-business-partner) with the type **Supplier** and [record its tax ID](/manual/business-partner-portal.business-partner#business-partner-portal.business-partner.record-a-partner-s-tax-id): it is how its invoices are recognized.
4. [Add its contacts](/manual/business-partner-portal.business-partner#business-partner-portal.business-partner.add-a-contact) and [give portal access](/manual/business-partner-portal.business-partner#business-partner-portal.business-partner.give-a-contact-portal-access) to whoever must sign in. [Mark the primary contact](/manual/business-partner-portal.business-partner#business-partner-portal.business-partner.mark-the-primary-contact) if needed.
5. [Assign its payment methods](/manual/business-partner-portal.partner-payment-method#business-partner-portal.partner-payment-method.assign-a-payment-method-to-a-partner) with their bank details (optional step).

When the supplier is registered, invoices that were waiting for a supplier with that tax ID return to the flow by themselves; this is explained in [Purchase invoices](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.understand-the-issues).
