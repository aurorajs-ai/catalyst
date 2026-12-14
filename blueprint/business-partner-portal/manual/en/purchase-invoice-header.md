---
route: /business-partner-portal/purchase-invoice-header
---

# Purchase Invoices

This screen shows every invoice the legal entities receive, at any point of its journey: from the moment it is read from the document until it is sent to the ERP and archived. The list also works as a work queue: invoices that need a person are in a review or error state, and from the review screen you correct, reprocess or discard them. Invoices are not created by hand on this screen: they come from a [supplier document](/manual/business-partner-portal.supplier-document) that is read automatically.

## Browse the invoices and their states

To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows one row per invoice. These are the columns used most:

| Column | What it shows |
| --- | --- |
| **Invoice Number** | The internal number the application gives the invoice (year and sequence). It cannot be changed. |
| **State** | A dot in the color of the state, and its name. |
| **ERP status** | The accounting status SAP reports for a sent invoice, with its color, also shown as a tag in the invoice header; it does not change the **State**, and it is empty until SAP reports on the invoice. |
| **State category** | The group the state belongs to. |
| **Supplier Invoice Number** | The number printed on the document. |
| **Business Partner** and **Legal Entity** | The supplier and the legal entity being invoiced. |
| **Source document** | The number of the supplier document the invoice comes from. |

The other columns (dates, amounts, fiscal data, notes) are switched on from the column selector.

### States

The state tells you which phase the invoice is in. Names and colors are defined by whoever administers the workflow in [States](/manual/automation.state-machine-state), so in your application they may differ from the ones below, which are the initial ones.

| State | Initial color | What it means | What you can do |
| --- | --- | --- | --- |
| Received | Gray | The invoice has just come in and is being read. | Wait. |
| Extending | Turquoise | A second reading of the document is under way to complete data and, on a doubtful invoice, to review the doubt. | Wait. |
| Extracted | Light blue | Reading is finished and the invoice waits its turn to be checked. | Wait. |
| Processing | Indigo | The application is checking supplier, legal entity, required fields, duplicates and taxes. | Wait. |
| In review | Amber | Something needs a person. The issues say what. | Correct, **Reprocess** or **Accept duplicate**. |
| Blocked | Yellow | The invoice is deliberately held for a few days. | **Release hold**. |
| Approved | Green | The invoice passed the checks and will be sent to the ERP. | Wait. |
| Sent | Blue | The ERP confirmed reception. | View only. |
| Archived | Dark gray | Sent, and its document archived. | View only. |
| Error | Red | Something failed while reading, processing or sending the invoice. | Correct or **Reprocess**. |

The initial categories are **Entry**, **Review**, **Waiting**, **Ready to send**, **Sent**, **Error** and **Archived**. They group states: filtering **State category** equal to "Review" shows at once every invoice waiting for a person, whatever its state.

### See only the invoices that need attention

1. Click **Filters**.
2. Click **Add filter**, choose **State category** and type `Review`.

The list shrinks to the invoices waiting for a person. To see the ones that failed, change the value to `Error`: active filters are combined and all of them must be met, so two filters on the same column do not add up. To narrow by one specific state, use the **State** column.

## Open the review screen

1. On the invoice row, open the row menu (**Open menu**).
2. Click **Edit**.

The **Purchase Invoice** screen opens, always in read-only mode. At the top are the invoice number, its state and, on the right, the buttons for what you can do with it in that state. Below, the screen is split in two panels that you can widen or narrow by dragging the bar between them:

- On the left, the invoice: the **Issues** if there are any, the tax id checks, **Purchase Invoice details**, **Fiscal data on the invoice**, **Lines**, **Tax breakdown and totals**, the **Custom fields** if any, and the **Trace**.
- On the right, the original document, to compare what was read with what the paper says.

The information icons next to each section title explain its content when you hover over them.

With this screen open, you can ask the [assistant](/manual/general.04-asistente) about the invoice: why you cannot accept the review, which issues it has or which line shows a warning. It answers from what the screen shows, for this invoice only; it does not press any button for you.

## Understand the issues

The state says where the invoice is and the **Issues** say why it is there. They appear as amber labels under the header. An invoice can have several at once, but always belonging to the same state: review issues never coexist with error issues. The screen shows each issue under the label below, exactly as it appears.

| Issue | What it means | What to do |
| --- | --- | --- |
| Supplier Tin Mismatch | The supplier tax id read on the document matches no known supplier, or differs from the one of the supplier that uploaded the invoice. The invoice stays without a supplier. | Look at the red tax id notice (see [Check the tax ids](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.check-the-tax-ids)). If the tax id on the document is wrong, fix it with **Modify**. If the supplier does not exist yet, register a business partner of type supplier in [Business Partners](/manual/business-partner-portal.business-partner): when it is saved with that tax id, the invoice goes back to the flow by itself. |
| Customer Tin Without Legal Entity | The customer tax id read on the document matches no legal entity. | In **Modify**, choose the right **Legal Entity**, save and click **Reprocess**. If the legal entity does not exist, check the [Legal Entities](/manual/business-partner-portal.legal-entity). |
| Several Suppliers | The tax id read matches more than one supplier and the application cannot tell which one it is. | In **Modify**, choose the right **Supplier**, save and click **Reprocess**. |
| Without Supplier | The supplier of the invoice could not be identified. | Choose the **Supplier** in **Modify**, save and click **Reprocess**. If the supplier is registered later with the same tax id, the invoice is released by itself. |
| Required Fields Missing | A field required by the extraction profile of the supplier is empty (see [Extraction template](/manual/business-partner-portal.extraction-template-field)). | Check the **Trace**, complete the data in **Modify**, save and click **Reprocess**. |
| Tax Error | A tax read is not in the catalog of the supplier's country (the country of its billing address), matches several taxes, or the amounts do not add up; the first two cases do not raise it when the legal entity has the matching send option turned on. If the supplier has no billing address, or its country has no taxes registered, every tax of the invoice is left unmatched. | Check the lines and the breakdown: choose the right taxes in **Select taxes**, save and click **Reprocess**. If the tax is missing, create or correct it in the fiscal catalog of the supplier's country; if the supplier has no billing address (or it lacks the country), complete it in the supplier's data. Then click **Reprocess**. |
| Duplicated | An earlier invoice already exists with the same supplier tax id and the same supplier invoice number. | If the number or the supplier is wrong, fix it, save and click **Reprocess**. If it really must go on, click **Accept duplicate**. |
| Doubtful Document | The application doubted the reading: a key piece of data (number, date or total amount) is missing, the figures do not add up or the reading asked for a review. A second reading proposes corrections and, if it resolves every reason, the invoice goes on by itself without this issue. | Look at the reasons and the values the second reading changed (see [Review the reasons for the doubt](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.review-the-reasons-for-the-doubt)) and at the document. If it is not an invoice, delete the invoice. If it is, fix what is needed and click **Reprocess**. If you have already checked the key data against the document and the invoice has a supplier, you can click **Accept review** (see [Accept the review of a doubtful document](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.accept-the-review-of-a-doubtful-document)). |
| Extraction Failed | Reading the invoice, or saving one of its values, failed. | Check the **Trace**, fix the data and click **Reprocess**. |
| Extending Failed | The second reading of the document could not be completed. | Click **Reprocess**: it repeats only that second reading. |
| Rule Review | A configured rule sent the invoice to review. | Review the invoice and click **Reprocess** when it is ready. If the rule makes no sense, whoever administers the [rules](/manual/automation.rules-engine-definition) can adjust it. |
| Held | A rule holds the invoice for a few days before approving it. | Wait for the hold to end or click **Release hold**. |
| Timeout | The invoice spent too long without moving forward and went to error. | Click **Reprocess**. |
| Send Erp Error | The ERP rejected the invoice or it could not be sent. | Check the **Trace** for the reason, fix if needed and click **Reprocess**: the invoice goes through all the checks again before it can be sent. |
| Archive Failed | The invoice was already sent, but its document could not be archived. It stays in the sent state. | Nothing to do on this screen: the issue disappears when the archiving completes. |

Fixing an invoice and saving does not remove issues or change the state: it is **Reprocess** that runs the checks again.

## Check the tax ids

Above the details, the screen compares the tax ids read on the document with the master data ones. It updates while you correct the invoice.

- If the supplier tax id matches, a gray line appears: "Supplier tax id: read …, master …".
- If it does not match, a red notice appears: "The supplier tax id read on the document (…) differs from the tax id of the selected supplier (…)." Check which of the two is right.
- The same applies to the customer: a gray line "Legal entity tax id: read …, master …" if it matches, and a red notice if the tax id read differs from the one of the legal entity or matches none: "… matches no legal entity. Select the legal entity of the invoice."

Two tax ids count as the same even if one carries the country prefix and the other does not.

## Review the lines and the tax breakdown

The **Lines** section shows, for each line of the document, its **Description**, its **Quantity**, its **Unit price**, its discount (**Disc. %** and **Disc. amount**), its **Taxes** and its **Amount**. Under the description, in gray, appears the product code when the document had one. If the invoice has no lines, "This invoice has no lines." appears.

The quantity and price columns appear when any line has a quantity other than 1 or a discount, and the discount columns when any line has a discount. The **Column options** icon in the table header shows or hides the **Quantity and price columns** and the **Discount column**; the choice is not saved. While any line has a discount, neither can be hidden, and the quantity and price columns cannot be hidden either while any line has a quantity other than 1; the control itself states the reason.

The warnings of the line taxes are not repeated on every line: they are gathered in a red box above the table, with one row per cause (the tax, the reason and how many lines it affects, for example "135 lines"). On each line, the badge of the affected tax is red with a warning icon; hovering it or focusing it with the keyboard shows the reason. The row of the box states the cause in general terms (for example "The tax amount does not match its base and rate."), because it stands for many lines; the figures of each line appear in its badge: a tax whose amount differs from the one that results from the base and the percentage shows "Expected …, read …".

A tax read from the document that is not in the tax catalog of the supplier's country appears as a red label with the reason "This tax was read from the document and is not in the tax catalog.", which the warnings box gathers in a single row with the number of lines affected. That invoice has the **Tax Error** issue until a catalog tax is chosen.

The **Tax breakdown and totals** section shows one row per tax, with its **Taxable base** and its **Tax amount**, and below it the **Subtotal**, the **Tax Amount** and the **Total Amount**. The application calculates the amounts from the lines: they are not typed, except in manual amounts mode (see [Correct an invoice](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.correct-an-invoice)). A text shows the mode in use: **Automatic amounts** or **Manual amounts**. The lines are calculated with 4 decimals and rounding to cents happens once, in each breakdown row; the **Subtotal** adds up the bases of those rows. So the sum of the line amounts you see on screen can differ by a cent or so from the base of their tax, as on the supplier's invoice.

Breakdown warnings do not prevent saving:

- "Expected …, read …" under a tax: the tax amount on the document is not the one that results from the base and the percentage.
- "The calculated total (…) differs from the total read on the document (…). You can still save.": the sum of the invoice does not match the printed total. Check the lines and the taxes.

## Browse the source document

The right panel shows the supplier document the invoice came from, with its **Document Number** in the header. A PDF opens in a viewer with page thumbnails; a JPG or PNG is shown as an image. Click **Open document** to see it in another tab. The data of that document is consulted in [Supplier Documents](/manual/business-partner-portal.supplier-document).

If the file cannot be previewed, the panel says "This file cannot be previewed. Use the button to open it." If no document is linked, "No linked document" appears, and if the document has no file, "The linked document has no file." The file link expires after a few minutes and the screen renews it by itself while you keep it open.

## Browse the trace of an invoice

The **Trace** section tells everything that happened to the invoice, newest first. If nothing has happened yet, "Nothing has happened to this invoice yet." appears.

Each entry starts with the date and time and with who caused it: the name and user of the person, **System** when nobody acted, or **User** when the person's account no longer exists. There are three kinds of entry:

- **State changes.** They show the origin state, an arrow and the destination state, with the text **Automatic** if the application did it or **Manual** if a person did. The first entry of an invoice shows **Entered** instead of the origin state.
- **Rule decisions.** Each time the rules are evaluated on the invoice, one entry tells what they decided. Its title says which rules were evaluated (**Invoice rules** or **Supplier identification rules**). Below it comes each action the rules ran: the rule, the action, its result (**Succeeded**, **Failed** or **Excluded**), its parameters and the error message if there was one. If no rule matched, the entry says "No rule matched." and lists no action.
- **Events.** They show the name of the event.

If the result of an action is **Excluded**, the action did not run because another action of the same evaluation excludes it: an approval does not run if a hold or a review is gathered in the same evaluation. If the hold fails, the invoice stays pending and the entry shows the hold as **Failed** and the approval as **Excluded**.

Every rule decision has a **Why** link, closed at first. Click it, or reach it with the keyboard and press Enter, to see every rule that was evaluated, whether it matched or not. For each rule you see its conditions: the field, the comparison, the value it was compared with, the value the invoice had (or "could not be read" if it could not be obtained) and the outcome of the condition (**Held**, **Not held** or **Error**, with the error message). The decision stays as it was when the rules ran: if the rules or the invoice change later, past entries do not change.

| Event | What it tells |
| --- | --- |
| Extraction handler error | Something failed while finishing reading the invoice. The invoice stays in review. |
| Supplier Data Copied / Legal Entity Data Copied | When the supplier or legal entity was assigned, its fiscal data was copied to the invoice. |
| Supplier Tin Mismatch / Customer Tin Without Legal Entity | The tax ids read do not agree with the master data (see [Check the tax ids](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.check-the-tax-ids)). |
| Tax Unmatched / Tax Ambiguous | A tax read is not in the catalog of the supplier's country (or the supplier has no billing address) or matches several. |
| Tax Amount Mismatch / Total Amount Mismatch | A tax amount or a total does not match the calculation, beyond what is allowed. |
| Line Amounts Tax Inclusive Converted | The supplier printed the amounts with the tax included and they were converted to amounts without tax. |
| Tax Rate Deduced | The document only had the tax amount and the application deduced the percentage. |
| Extraction step two requested / Extraction step two fields read | A second reading of the document was made, and which fields it read. |
| Required extraction fields missing | A data the supplier's profile requires is missing. |
| PDF Forward Failed | The original document could not be forwarded to the mailboxes a rule indicated. |
| Sent to ERP / ERP send failed | The ERP confirmed reception, or rejected or could not receive the invoice. |
| Archived / Archive failed | The document was stored in the legal entity's archive, or it could not be. |

The movement history of all the workflows can also be consulted in [State history](/manual/automation.state-machine-history).

## Correct an invoice

Only an invoice in a review or error state (or in another state of those categories) can be edited. In any other state the **Modify** button does not appear and the screen is read-only.

1. Open the invoice and click **Modify**. The whole invoice switches to edit mode at once and the **Reprocess** and similar buttons disappear.
2. Correct what is needed:
   - **Supplier Invoice Number** and **Original Invoice Number**, up to 64 characters each.
   - **Legal Entity**. When you change it, the list of suppliers is narrowed to that legal entity.
   - **Supplier**. Only the suppliers assigned to the chosen legal entity are offered; type to search by name or tax id. The available taxes are those of the country of the supplier's billing address; with no supplier, or a supplier without a billing address, no tax is offered.
   - **Operation type**, **Payment Method** (outgoing payment methods only), **Invoice Date**, **Registration Date**, **Due Date** and **Notes**.
   - The **Custom fields**, if the section exists (they are defined in [Custom field definitions](/manual/tools.custom-field-definition)).
   - The **Currency** is shown but cannot be edited.
3. In **Lines**, adjust each line:
   - Change the **Description** (required, up to 510 characters), the **Quantity** and the **Unit price** (required) and the discount, in **Disc. %** or in **Disc. amount**: the last one you type wins, and the application calculates the other.
   - The line **Amount** is not typed while the quantity and price columns are shown: it is the quantity times the price minus the discount, and it is recalculated when you stop typing. It is shown in cents, but the application calculates and stores it with 4 decimals. If you hide those columns (only possible when every quantity is 1 and no line has a discount), the **Amount** is typed: it is the price of the line with quantity 1 and no discount. If you then type a discount, the quantity and price columns are shown again and the **Amount** is calculated again. A line you do not change keeps the amounts read from the document. A new line starts with quantity 1, price 0 and no discount.
   - Click **Select taxes** and tick the taxes of the line. To remove a tax read that is not in the catalog, click its ✕.
   - Click **Add line** to add one, **Delete line** to remove it, or drag the handle on the left (or use the up and down arrows) to reorder them.
   - If there are line custom fields, click the **Custom fields** icon of the row to open them.
4. Look at the **Tax breakdown and totals**: it is recalculated when you stop typing. If you need to set the tax amounts by hand, switch on the **Automatic amounts** toggle (it changes to **Manual amounts**) and type the **Tax amount** of each row. Pass-through rows are not typed: their amount is their base.
5. Click **Save**. The screen goes back to read-only mode with what has been stored and shows "Saved successfully".

Click **Cancel** at any time to discard the unsaved changes. If a required value is missing, the form points it out and does not save; see [Forms](/manual/general.03-formularios).

When saving, the application only saves: it does not check the invoice again, does not remove issues and does not change its state, not even if you chose another supplier. For the invoice to carry on, click **Reprocess** afterwards.

When a supplier or a legal entity is assigned, its fiscal data (name, tax id and fiscal position of the supplier; legal name and tax id of the legal entity) is copied to **Fiscal data on the invoice**. That section is not edited: if the supplier or the legal entity later changes in the master data, the invoice keeps the data it copied.

## Reprocess an invoice

Reprocessing sends the invoice back into the flow: supplier and legal entity are identified again and the checks run again with the current data. It is only available in a review or error state. From the review screen:

1. Click **Reprocess**.
2. In the notice "Reprocess the invoice?", which reminds you that the extraction will run again and can overwrite what was read before, click **Reprocess** to confirm or **Cancel** to leave it.

"Invoice sent to be reprocessed" appears and the screen updates with the state the invoice ended up in. The rest of the process continues in the background: open the invoice again a while later to see the result. It can also be done from the list: open the row menu (**Open menu**), click **Reprocess** and confirm the same way.

If the invoice had **Extending Failed**, only the second reading of the document is repeated; otherwise identification and the checks are done again. To reprocess, your role must be authorized on that transition of the workflow (see [Transitions](/manual/automation.state-machine-transition)); if it is not, the screen reports the error and the invoice does not change.

## Accept a duplicated invoice

The **Accept duplicate** button only appears on an invoice in review with the **Duplicated** issue.

1. Check that the other invoice with the same supplier tax id and the same number is not the same one.
2. Click **Accept duplicate**.

"Duplicate accepted" appears: the invoice goes back into the flow and the next duplicate check does not flag it again. You need a role authorized on that transition, as with **Reprocess**.

## Review the reasons for the doubt

An invoice with the **Doubtful Document** issue shows, on the review screen, a panel with:

- **Reasons**: one per cause of the doubt. For example: the reading asked for a review, a key piece of data could not be read, the totals do not add up (with the tax base, the tax amount and the total that were read) or a proposed operation does not hold.
- **Changed values**: one line for each piece of data the second reading changed, with the field name, the previous and the new value (for example, "Total Amount: from 100 to 110"). What the second reading only confirmed, without changing it, is not shown, nor is a value the application rejected (its reason already explains it). An empty value shows as "—". If a reason could not be resolved, its card says so with the line "The second reading did not resolve it".

1. Read each reason and each changed value.
2. Check in the document that each new value is the right one. The application checks the arithmetic operations, but not that the document says what the second reading claims: that is up to you.
3. Fix in **Modify** whatever is not correct and save.

The panel is informative only: it changes nothing by itself and does not stop you from saving. The values the second reading proposed that passed the arithmetic check are already applied to the invoice, except those you had corrected earlier, which are kept; the panel shows the previous and the new value of each change so you can undo whatever you do not agree with. The second reading never creates or deletes lines and never creates tax breakdown rows; it can correct the tax of a line and its amount, and remove from the breakdown a row that is not a tax. Each invoice is reviewed only once. If the second reading resolves every reason, the issue goes away by itself (see [Understand when the doubt resolves itself](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.understand-when-the-doubt-resolves-itself)).

A discount or commission that applies to the whole invoice, or an advance already invoiced that the invoice deducts, is read as one more line, with a negative amount and its own tax; the invoice has no separate discount field. A payment or deposit already collected that the tax base of the document does not deduct, and that only reduces the amount still to pay (for example, a "Total payments" or a "Credit" entry with the balance due), is informative instead and does not appear as a line.

A discount or commission printed on a single line stays on that line: its unit price and subtotal are the ones before the discount, the discount amount appears on the line (and its percentage, only when the invoice prints one) and the line total is what remains after the discount.

## Understand when the doubt resolves itself

The second reading does not only propose: it reviews each reason for the doubt and can propose correcting the tax of a line when the document makes it clear. For example, a cancellation charge or a penalty that the document prints in the exempt base does not carry the VAT of the accommodation. Before applying anything, the application checks the proposal against the figures printed on the document and the taxes of the supplier's country: it is applied as a whole or not at all. It can also remove from the **Tax breakdown and totals** a row that the first reading took for a tax and is not one, for example a printed line that only repeats discounts already included in the bases. The row is removed only if, without it, the remaining bases add up to the subtotal and the subtotal plus the remaining tax amounts gives the total of the document; otherwise no row is removed.

If every reason is resolved, the invoice loses the **Doubtful Document** issue, moves to **Extracted** and goes on by itself towards the checks: there is no need to click **Accept review**. This only happens when the invoice has a supplier with a billing address and the second reading settles every reason; in any other case the invoice stays in review with **Doubtful Document**, as before.

When it stays in review, the reasons panel may show:

- On the card of a reason for the doubt, the line "The second reading did not resolve it": the second reading could not settle that reason with what the document says. Look that reason up in the document and correct it yourself if needed. The explanation of the model is kept on the invoice but not shown on screen.
- A new reason saying that the correction of the tax of a line was not applied, with its cause (the detail is kept on the invoice for diagnosis but not shown). No correction was applied, not even those that did add up:

| Cause | What it means | What to do |
| --- | --- | --- |
| The invoice has no located supplier | Without a supplier, or with a supplier that has no billing address, there is no tax catalog to compare against. | Choose the **Supplier** in **Modify** (or complete its billing address in [Partners](/manual/business-partner-portal.business-partner)), save and check the taxes of the lines. |
| The printed figures are missing | The document could not be read with the same number of lines as the invoice has. | Compare the lines with the document and fix them in **Modify**. |
| The line does not exist | The correction pointed at a line the invoice does not have. | Check the lines in **Modify**. |
| Tax not in the catalog | The proposed percentage (for example, 13.52 %) is not among the purchase taxes of the supplier's country. | Choose the right tax for each line in **Select taxes**; if it is missing from the catalog, create or correct it in the fiscal catalog of the supplier's country. |
| The lines do not add up with the proposed taxes | With those taxes, the lines give neither the subtotal nor the total of the document. | Compare the lines with the document and fix the amounts or the taxes in **Modify**. |
| The base of a tax does not match the summary | The sum of the lines of a tax differs from the row of the tax summary of the document. | Compare the **Tax breakdown and totals** with the summary of the document and fix the taxes of the lines. |
| The base plus the tax amounts do not give the total | The printed amounts and tax amounts do not add up to the total of the document. A withholding (for example, IRPF) is subtracted from the total, whatever sign it is printed with. | Check the amounts of the lines and the tax amounts in **Modify**. |
| You already corrected the line | The correction would change a line you had modified earlier. Your correction is kept. | If your value is the right one, do nothing else; if not, change it in **Modify**. |

- A new reason saying that the tax breakdown rows the second reading proposed to remove were not removed, with its cause. No row was removed:

| Cause | What it means | What to do |
| --- | --- | --- |
| The row does not exist | The second reading proposed to remove a row the breakdown does not have. | Compare the **Tax breakdown and totals** with the document and correct it in **Modify**. |
| You corrected a row | The breakdown is no longer the one the first reading read: you changed, added or removed a row. Your correction is kept. | Compare the **Tax breakdown and totals** with the document and correct it in **Modify**. |
| Without those rows the totals do not add up | Without the proposed rows, the remaining bases do not add up to the subtotal or the subtotal plus the tax amounts does not give the total. It also happens when a withholding (for example, IRPF), an equivalence surcharge or a pass-through expense remains, because they repeat the base or sit outside it. | Compare the **Tax breakdown and totals** with the document and correct it in **Modify**. |

In every case, fix what is needed in **Modify**, save and, when the data matches the document, click [**Accept review**](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.accept-the-review-of-a-doubtful-document). The doubt of an invoice is reviewed only once: **Reprocess** does not repeat that second reading.

## Accept the review of a doubtful document

The **Accept review** button only appears on an invoice in review with the **Doubtful Document** issue, without **Extraction Failed** and with a **Supplier** assigned. If the invoice was left without a supplier (**Several Suppliers**, **Without Supplier** or **Supplier Tin Mismatch**), choose the supplier in **Modify** first and save.

1. Open the document and the invoice and compare the key data.
2. Click **Accept review**. The "Accept the review of this invoice?" dialog opens with the current **Supplier Invoice Number**, **Invoice Date** and **Total Amount**.
3. Tick the box of each of the three values when it matches the document. The dialog's **Accept review** button stays disabled until you tick all three.
4. Click **Accept review** to confirm or **Cancel** to leave it. If you fix something in **Modify**, open the dialog again: the boxes start empty every time.

"Review accepted" appears: the invoice goes back into the flow without the **Doubtful Document** issue and every check runs again, so it can return to review for another reason. The doubt is closed: even if you click **Reprocess** later, the invoice does not return to review for that reason. You need the permission of this action and a role authorized on that transition, as with **Reprocess**.

## Release a hold

A held invoice is in the **Blocked** state with the **Held** issue. It is released by itself when the days of the hold pass; if you do not want to wait:

1. Open the invoice.
2. Click **Release hold**.

"Hold released" appears and the invoice moves to **Approved**, ready to be sent to the ERP. Here too you need a role authorized on the transition.

## Delete an invoice

1. On the invoice row, open the row menu (**Open menu**).
2. Click **Delete**.
3. Confirm in the notice "Are you sure you want to delete "…"? This action cannot be undone." by clicking **Delete**.

"Deleted successfully" appears. Deletion is final and takes with it everything that depends on the invoice: its lines, the taxes of the lines, the tax breakdown, the trace and the linked supplier document, with its file. If you only want to correct the invoice, use [Correct an invoice](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.correct-an-invoice) and **Reprocess**.

## Review an invoice received from a supplier

<!-- process: review-supplier-invoice -->

This walk-through takes an invoice from arrival until it is ready to be sent. Each step is explained in the section that is linked.

1. An invoice is born from a document. Documents that arrive through a company's mailbox need no step from you. If you have a file at hand, [upload it](/manual/business-partner-portal.supplier-document#business-partner-portal.supplier-document.upload-documents) and [follow what happens to it](/manual/business-partner-portal.supplier-document#business-partner-portal.supplier-document.what-happens-to-an-uploaded-document). Documents the system has not read yet, or has discarded, are in [the document inbox](/manual/business-partner-portal.supplier-document#business-partner-portal.supplier-document.view-the-document-inbox) (optional step).
2. When the document is an invoice, it appears on this screen: [browse the invoices and their states](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.browse-the-invoices-and-their-states) and [open the review screen](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.open-the-review-screen) of those in review.
3. [Read the issues](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.understand-the-issues) of the invoice: each one says why it is waiting for a person.
4. If the supplier is missing, register a business partner of type supplier with the same tax ID in [Business partners](/manual/business-partner-portal.business-partner#business-partner-portal.business-partner.create-a-business-partner) (optional step): the invoice returns to the flow by itself. If you prefer to assign it by hand, do it in the next step.
5. [Correct the invoice](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.correct-an-invoice) and save. Saving does not change its state.
6. Press **Reprocess** ([reprocess an invoice](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.reprocess-an-invoice)) so the checks run again. If the issue is a duplicate, [accept it](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.accept-a-duplicated-invoice); if it is on hold, [release the hold](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.release-a-hold).

When the invoice passes every check, the configured rules decide whether it is approved, held or sent back to review: the screen has no button to approve by hand. An approved invoice is sent to the ERP and moves to **Sent**.
