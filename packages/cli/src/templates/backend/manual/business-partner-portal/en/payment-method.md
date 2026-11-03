---
route: /business-partner-portal/payment-method
---

# Payment methods

The payment method catalog lists the ways of collecting from or paying partners (bank transfer, direct debit, cheque, card...). Each method states whether it is used to pay or to collect, and which data it requires. It is used when assigning a payment method to a partner or to an invoice.

## Browse the catalog

Open **Payment methods** in the **Master** group of the **Business Partner Portal** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows one row per payment method, with its **External ID**, **Code**, **Name**, **Description**, **Type**, **Direction**, **Requires Account Number**, **Requires Routing Info**, **Supports Recurring Payments**, **Sort Order** and **Active**. When there are none, it shows "No payment methods found.".

### Payment methods the application ships with

On a new installation, the catalog fills itself the first time the application starts, with 17 methods designed for Spain, Portugal and Italy. After that, the catalog is yours: you can change them, deactivate them or add others, and a future extension of the default list does not reach installations that already have payment methods.

| Direction | Methods (Type) |
| --- | --- |
| Outgoing | SEPA credit transfer (Electronic), International wire transfer (Wire), Confirming (Electronic), SEPA direct debit (charged by supplier) (Direct Debit), Cheque / promissory note (Check), Corporate card (Card), Cash (Cash), PayPal (Digital Wallet) |
| Incoming | SEPA direct debit (Direct Debit), SEPA credit transfer (Electronic), International wire transfer (Wire), Ricevuta bancaria (RiBa) (Other), Multibanco reference (Electronic), Cheque / promissory note (Check), Cash (Cash), PayPal (Digital Wallet), Stripe (Other) |

The ones that use an IBAN or bank account, such as transfers and direct debits, come marked as **Requires Account Number**; the international transfer also marks **Requires Routing Info**. Direct debits, and PayPal and Stripe as collection methods, support **recurring payments** as appropriate.

## Create a payment method

1. Press **New Payment method**.
2. Type the **Name**.
3. Choose the **Type**: Electronic, Cash, Check, Card, Wire, Direct Debit, Digital Wallet or Other.
4. Choose the **Direction**: **Outgoing** if it is used to pay partners, **Incoming** if it is used to collect from them. It is required and has no default value.
5. If needed, type a **Code** (it must be unique), a **Description** and an **External ID** to match it with the ERP.
6. Turn on **Requires Account Number**, **Requires Routing Info** and **Supports Recurring Payments** as appropriate. They state which data is advisable to ask for when the method is assigned to a partner.
7. Type in **Sort Order** the position where you want to see it, and leave **Active** on if it must be selectable.
8. Press **Create**.

**Name**, **Type** and **Direction** are required. See [Forms](/manual/general.03-formularios) for how forms work in general. To edit or delete a payment method, use **Open menu** on its row.

## Where the catalog is used

- When you assign a payment method to a partner, you choose among those in this catalog. See [Partner payment methods](/manual/business-partner-portal.partner-payment-method).
- When reviewing a purchase invoice, the payment method is offered only among those with **Outgoing** direction. See [Purchase invoices](/manual/business-partner-portal.purchase-invoice-header).
