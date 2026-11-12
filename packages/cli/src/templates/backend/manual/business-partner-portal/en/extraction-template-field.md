---
route: /business-partner-portal/extraction-template-field
---

# Extraction template

The extraction template is the global level of the extraction profile: for each field of the [dictionary](/manual/business-partner-portal.extraction-field), it says whether the field is required, what additional instructions are given to read it and what values it is expected to take. It applies to all invoices, unless a company or a supplier defines its own configuration of the same field. The people who fine-tune the extraction use it.

## View the template

Open **Extraction > Extraction template** in the portal menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

For each row the list shows the **Extraction field**, whether it is **Required**, its **Context** and its **Admitted values**. When there are no results, the message "No extraction template fields found." appears.

## Understand the three levels of the profile

The extraction profile says, field by field, how an invoice is read. It is configured at three levels, each on its own screen:

| Level | Applies to | Where it is configured |
| --- | --- | --- |
| Global | All invoices | This screen, **Extraction template** |
| Company | Invoices addressed to that company | The **Legal entity extraction fields** block of [Legal Entities](/manual/business-partner-portal.legal-entity) |
| Supplier | Invoices from that supplier | The **Partner extraction fields** block of [Partners](/manual/business-partner-portal.business-partner) |

For each field, the most specific level that has a row wins: first the supplier, then the company and, failing that, the global one.

- The winning row applies as a whole: its **Required**, its **Context** and its **Admitted values**. Data from two levels is never mixed.
- Contexts of different levels are not added together. If the winning row has an empty context, the field is read with no context of its own, even if the global level has one written. The same goes for admitted values.
- Each field is resolved separately: one may come from the supplier configuration and another from the global one.
- The profile context complements the field context in the [dictionary](/manual/business-partner-portal.extraction-field): the dictionary explains what the field is and the profile says what changes in this case.
- A field with no row at any level is not part of the profile.
- While an invoice has no supplier or company assigned yet, only the levels that are known apply; if none is, only the global one.

Each level accepts a single row per field (and, at the company and supplier levels, per company or supplier). A row does not change field after it is created. If you delete a row at one level, the field goes back to being governed by the next level up.

When you add a row at the company or supplier level, the form is filled with the values of the level above, only as a starting point: the new row is not linked to it. If you later change the level above, the change reaches every company and supplier that has no row of its own for that field.

## Understand the second reading of the invoice

The extraction of an invoice has two steps. In the first, the platform reads the document and fills in the invoice. Step 2 is an automatic second reading, made in a single call: it goes back over the fields of the invoice's profile and, if the invoice is doubtful, reviews the doubt and proposes corrections.

Step 2 uses the profile of this screen, the company's and the supplier's, as explained above. That is why a good **Context** and good **Admitted values** improve what step 2 returns. This is what the reviewer sees:

- The step 2 value replaces the step 1 value only while nobody has corrected it by hand: a human correction is kept.
- If step 2 does not find the datum, it writes nothing.
- When both steps read a field and disagree, the field is noted as discrepant. A discrepancy does not send the invoice to review by itself: only the rules your organization has defined on them do.
- If step 2 fails, the invoice stays **In review** with the reason **Extending Failed**. You can repeat step 2, or correct by hand and continue. See [Purchase invoices](/manual/business-partner-portal.purchase-invoice-header).
- A field marked **Required** in the effective profile that stays empty on the invoice leaves it in review with the reason **Required Fields Missing**.

## Add a field to the template

To open the form and save it, see [Forms](/manual/general.03-formularios). The form opens in a window.

1. Press **New Extraction template field**.
2. Choose the **Extraction field** *. Each option shows its code and, in brackets, its scope and origin. There can only be one row per field.
3. Turn on **Required** if the invoice is not complete without this field.
4. Write the **Context**: additional instructions to help in the extraction. Use it for what is specific to this configuration; what is general about the field goes in the dictionary.
5. Add the **Admitted values**: the values the field usually takes, for example the codes of a closed list. Each value takes up to 128 characters. They are added one by one or in bulk.
6. Press **Create**.

The row appears in the list.

## Edit or delete a row

1. On the row, open the row menu and press **Edit** or **Delete**.
2. When editing, change **Required**, **Context** or **Admitted values** and press **Save**. The **Extraction field** can no longer be changed: if you got it wrong, delete the row and create another.

When you delete a row, the field no longer has a global configuration; if no company or supplier has one either, it stops being part of the profile.

## Configure the extraction profile from start to finish

<!-- process: configure-extraction-profile -->

This walk-through defines how each field of the invoices is read: in general, per company or per supplier.

1. If a field needs an explanation of its own, [write its context in the dictionary](/manual/business-partner-portal.extraction-field#business-partner-portal.extraction-field.write-the-context-of-a-field) (optional step).
2. [Add the field to the template](/manual/business-partner-portal.extraction-template-field#business-partner-portal.extraction-template-field.add-a-field-to-the-template): it is the general level, which applies to every invoice.
3. If a company needs a different configuration, [set the company profile](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.set-the-company-extraction-profile) (optional step).
4. If a supplier needs a different configuration, [configure the supplier profile](/manual/business-partner-portal.business-partner#business-partner-portal.business-partner.configure-a-partner-s-extraction-profile) (optional step).

For each field the most specific row wins; it is explained in [the three levels of the profile](/manual/business-partner-portal.extraction-template-field#business-partner-portal.extraction-template-field.understand-the-three-levels-of-the-profile).
