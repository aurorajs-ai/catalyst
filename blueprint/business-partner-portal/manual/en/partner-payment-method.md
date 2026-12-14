---
route: /business-partner-portal/partner-payment-method
---

# Partner payment methods

Here you record, for each partner, which payment methods from [Payment methods](/manual/business-partner-portal.payment-method) it works with and with which bank data: account, IBAN, holder, bank, currency. The account number, routing number, IBAN and SWIFT code are stored encrypted and are never shown again. A partner can have several, and one of them can be marked as primary.

## Browse the partners' payment methods

To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

When you filter by partner, each partner appears with its legal name followed by its tax ID in parentheses.

The list shows one row per assigned payment method, with the partner's **Tax ID (TIN)**, its **Payment method**, **Label**, **Account Holder Name**, **Bank Name**, **Currency**, **Expiration Date**, **Primary**, **Active**, **Notes** and **Last Used At**. The list does not show **Account Number**, **Routing Number**, **IBAN** or **SWIFT Code**. When there are none, it shows "No partner payment methods found.".

## Assign a payment method to a partner

1. Press **New Partner payment method**.
2. In **Business Partner**, choose the partner. Each partner appears with its legal name followed by its tax ID in parentheses, so the partner should have its tax ID filled in.
3. In **Payment method**, choose one from the catalog.
4. Fill in the data that method asks for. Check in [Payment methods](/manual/business-partner-portal.payment-method) whether it has **Requires Account Number** or **Requires Routing Info**, and then fill in **Account Number**, **Routing Number**, **IBAN** and **SWIFT Code** as appropriate. Also complete **Account Holder Name** and **Bank Name**.
5. Optionally, type a **Label** that identifies it (for example, "Main account in euros"), the **Currency** with its three-letter code, the **Expiration Date** and **Notes**.
6. Turn on **Primary** if it is the partner's preferred payment method, and leave **Active** on if it is in use.
7. Press **Create**.

**Business Partner** and **Payment method** are required. The **IBAN** accepts up to 34 characters and the **SWIFT Code** up to 11. See [Forms](/manual/general.03-formularios) for how forms work in general.

**Account Number**, **Routing Number**, **IBAN** and **SWIFT Code** are write-only: you type them in the form and they are stored encrypted when you save. The fields are empty when you edit, because the stored value cannot be viewed.

The form also shows **Last Used At**, the date and time this payment method was last used.

## Change or delete a partner's payment method

1. On the row, press **Open menu**.
2. Choose **Edit** to change its data and press **Save**, or **Delete** and confirm.

When editing, leave **Account Number**, **Routing Number**, **IBAN** or **SWIFT Code** empty to keep the stored value; type a new one to replace it. A stored bank detail cannot be cleared from the form.

Deleting removes only that assignment: the payment method stays in the catalog.
