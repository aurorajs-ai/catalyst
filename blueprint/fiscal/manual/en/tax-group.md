---
route: /fiscal/tax-group
---

# Tax groups

A tax group says which family a tax belongs to: VAT, equivalence surcharge, IGIC, withholdings, other. Every tax in the catalog belongs to one group. People who administer the tax catalog use this screen.

The list and the forms work like the rest of the application: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

## Create a tax group

Before creating a new tax, check that its group exists. If it does not, create it here.

1. Press **New Tax Group**.
2. Type the group **Code** (required, up to 32 characters, unique). Uppercase is recommended, for example `IVA` or `IGIC`.
3. Type the group **Name** (required, up to 128 characters), for example "VAT".
4. Leave **Active** on if the group must be usable right away.
5. Press **Create**.

The group appears in the list. You can now pick it when you [add a tax](/manual/fiscal.tax#fiscal.tax.add-a-tax-to-the-catalog).

| Field | What it is |
| --- | --- |
| **Code** | Stable, unique key of the group. |
| **Name** | Name shown when choosing the group. |
| **Active** | Whether the group is available. Deactivate it instead of deleting it if it already has taxes. |

The list also shows the **Row ID**, a sequential number assigned by the application.

A new installation already comes with the groups `VAT`, `VAT_RE`, `IGIC`, `WITHHOLDING` and `OTHER`.
