---
route: /business-partner-portal/extraction-field
---

# Extraction dictionary

The extraction dictionary gathers the fields that the automatic reading of an invoice knows how to look for, at header and line level. For each field it keeps a context: a text that explains what the field is and where it usually appears in the document, so the reading finds it more reliably. The people who fine-tune the extraction use this screen.

Dictionary fields are not created or deleted by hand: the context is the only thing you edit.

## View the dictionary

Open **Extraction > Extraction dictionary** in the portal menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

For each field the list shows its **Scope**, **Code**, **Origin** and **Context**. When there are no results, the message "No extraction fields found." appears.

| Column | Values |
| --- | --- |
| **Scope** | **Header**: a datum of the whole invoice. **Line**: a datum of each invoice line. |
| **Origin** | **Fixed**: a field that comes with the portal. **Custom**: an invoice custom field that your installation has defined. |

## Understand where the fields come from

- **Fixed** fields come with the portal. They are loaded once, at installation; after that, the context you write is never overwritten.
- Each active custom field of the purchase invoice header or lines has its own **Custom** row, with the same code as the custom field. It is defined in [Custom field definitions](/manual/tools.custom-field-definition).
- A new custom field enters the dictionary with an empty context.
- When a custom field stops being active, its row leaves the dictionary. Its global, company and supplier configuration is deleted with it, so no orphan row is left. See [Extraction template](/manual/business-partner-portal.extraction-template-field).

## Write the context of a field

To open the form and save it, see [Forms](/manual/general.03-formularios). The form opens in a window.

1. On the field's row, open the row menu and press **Edit**.
2. Write the **Context**: the definition of the field content, that is, what it is and where it usually appears. An example: "Date on which the supplier issues the invoice; usually at the top, next to the number".
3. Press **Save**.

The **Scope**, **Code** and **Origin** fields are shown but cannot be changed.

The dictionary context describes the field in general. If a company or a supplier needs its own instructions for a field, they go in their profile, which is a separate text and does not replace this one. See [Extraction template](/manual/business-partner-portal.extraction-template-field).
