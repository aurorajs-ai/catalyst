---
route: /fiscal/tax
---

# Taxes

The tax catalog holds the taxes your company posts in SAP, each with its percentage, country and SAP code. It is not a legal register of each country's rates: it mirrors the codes you already have configured in SAP. People who administer the tax catalog use this screen.

The list and the forms work like the rest of the application: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

## Browse the catalog

Open **Taxes** under **Fiscal**. The list shows the **SAP Tax Code**, the **Code**, the **Name**, the **Percentage**, the **Tax Group**, the **Category**, the **Scope**, the **Country**, the **Region**, the **Fiscal Positions** and whether the tax is **Active**. If there are no results, the message "No taxes found." appears.

A new installation comes with a default catalog for Spain, Portugal and Italy, for purchases and sales, with their territories (Canary Islands, Madeira and the Azores). The **SAP Tax Code** is empty: each installation fills in its own. If you need a tax that is not in the default catalog, create it as explained below.

## Add a tax to the catalog
<!-- process: configure-tax -->

For a tax to be usable it needs a group and, normally, the fiscal positions it is eligible for.

1. Check that its **group** exists. If not, [create a tax group](/manual/fiscal.tax-group#fiscal.tax-group.create-a-tax-group).
2. Check that the **fiscal positions** you need exist. If not, [create a fiscal position](/manual/fiscal.position#fiscal.position.create-a-fiscal-position).
3. On this screen, press **New Tax**.
4. Fill in the fields (explained in the table below) and press **Create**.
5. Open the tax with **Edit** and [choose its fiscal positions](/manual/fiscal.tax#fiscal.tax.choose-the-fiscal-positions-of-a-tax).

Steps 1 and 2 are optional: they are only needed when the group or the positions do not exist yet.

| Field | What it is |
| --- | --- |
| **SAP Tax Code** | The code this tax has in SAP (for example `S1`). Optional, up to 64 characters. While empty, the tax is not linked to SAP. |
| **Code** | Unique key of the tax in the catalog. Required, up to 64 characters. Uppercase is recommended, including country and side, for example `ES_VAT_21_P` (purchases) and `ES_VAT_21_S` (sales). |
| **Name** | Visible name, for example "VAT 21%". Required, up to 128 characters. |
| **Percentage** | Rate of the tax on the base, for example `21` or `5.2`. Required, always positive, up to two decimals. Whether the tax subtracts (a withholding) is set by the **Category**, not by the sign. |
| **Tax Group** | Family of the tax (VAT, IGIC, withholdings...). Required. |
| **Category** | How the tax works. Required. See the category table. |
| **Scope** | **Purchases** (input tax, supplier invoices) or **Sales** (output tax, customer invoices). Required. The same 21% VAT is two taxes, one per scope, each with its own SAP code. |
| **Country** | Country that levies the tax. Required. |
| **Region** | Territory of the country where it applies, only for taxes that do not cover the whole country (IGIC in the Canary Islands, Madeira or Azores VAT). Empty means the whole country. Pick a region of the selected country. |
| **Active** | Whether the tax is available. Active by default. |

The list also shows the **Row ID**, a sequential number assigned by the application.

### Categories

| Category | When it is used |
| --- | --- |
| **Standard VAT** | Standard, reduced or super-reduced VAT, IGIC or IPSI: added to the total. |
| **Exempt VAT** | Operation exempt from VAT. |
| **Intra-community** | Operation within the EU. |
| **Reverse charge** | The buyer settles the tax instead of the seller. |
| **Equivalence surcharge** | Surcharge for retailers: added to the total. |
| **Withholding** | Income tax withholding: subtracted from the total. |
| **Rental withholding** | Withholding on urban property rent: subtracted from the total. |
| **Pass-through** | Expenses paid on behalf of a third party, outside the taxable base. |
| **Export** | Sale to a country outside the EU (sales only). |
| **EU consumer VAT (OSS)** | Sale to EU final consumers with the destination country's VAT (sales only). |
| **Import through customs** | Import of goods cleared through customs (purchases only). |
| **Import of services** | Services bought from outside the EU (purchases only). |
| **Import pending customs** | Import not yet cleared through customs (purchases only). |
| **Agriculture special regime** | Compensation to farms (purchases only). |

The same 0% can be exempt, intra-community or reverse charge: the category tells them apart.

## Choose the fiscal positions of a tax

This can only be done with the tax already created: when you edit it, the form shows the **Fiscal Positions** section below. It says which kinds of operation the tax can be used with (for example, 21% VAT is valid for a national company but not for an intra-community one).

1. Open the tax with **Edit**.
2. In the **Fiscal Positions** section, press **Link**.
3. In the **Fiscal Positions** window, search for the positions and tick them.
4. Confirm with **Link**.

The positions appear in the section. To remove them, press **Unlink** on their row, or tick several and press **Unlink selected**. A tax with no linked positions is not eligible for any fiscal position.

## Deactivate a tax

1. Open the tax with **Edit**.
2. Untick **Active**.
3. Press **Save**.

The tax stays in the catalog, marked as inactive. Deactivate instead of deleting taxes that have already been used.
