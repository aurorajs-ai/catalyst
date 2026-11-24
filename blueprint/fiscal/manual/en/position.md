---
route: /fiscal/position
---

# Fiscal positions

A fiscal position describes the tax relationship between your company and the other party of an operation: national company, intra-community company, extra-community company, professional with withholding, and so on. It decides which taxes can apply. People who administer the tax catalog use this screen.

The list and the forms work like the rest of the application: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

## Create a fiscal position

1. Press **New Fiscal Position**.
2. Type the **Code** (required, up to 64 characters, unique), for example `NATIONAL_COMPANY`.
3. Type the **Name** (required, up to 128 characters), for example "National company".
4. If you want, type a **Description** explaining when it applies and which tax treatment it implies. It is guidance only, for whoever picks it.
5. Leave **Active** on if it must be usable right away.
6. Press **Create**.

The position appears in the list. To decide which taxes it is used with, open each tax: see [Choose the fiscal positions of a tax](/manual/fiscal.tax#fiscal.tax.choose-the-fiscal-positions-of-a-tax). This screen does not show the taxes of a position.

| Field | What it is |
| --- | --- |
| **Code** | Stable, unique key of the position. |
| **Name** | Name shown when choosing it. |
| **Description** | Optional free text. |
| **Active** | Whether the position is available. Deactivate it instead of deleting it if it has been used. |

A new installation comes with nine default fiscal positions, from `NATIONAL_COMPANY` to `RETAILER_EQUIVALENCE_SURCHARGE`.
