---
route: /reporting/report-category
---

# Report categories

A category groups reports in the catalog and gives them their color: the name is the title of the group in the [Reports](/manual/reporting.report-catalog) list, and the color tints the icon and the dot of every report in the group. People who administer the report catalog use this screen; it opens from **Report manager** in the side menu.

The list and the forms work like the rest of the application: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

A new installation already comes with the categories Ventas, Finanzas, RRHH, Operaciones, Marketing, System, IAM and Producción, each with its color.

## Create a category

1. Open **Report categories** inside **Report manager**.
2. Click **New Report category**.
3. Type the **Name** (required, up to 128 characters), for example `Purchasing`.
4. Choose the **Color** (required): open the selector and click one of the swatches, drag over the palette, or type the code in `#rrggbb` format, for example `#f97316`.
5. Click **Create**.

The category appears in the list. A report only uses a category once it is assigned to it; creating one does not change the catalog.

| Field | What it is |
| --- | --- |
| **Name** | Title of the group in the catalog. It cannot be repeated between categories. |
| **Color** | Seven-character color code (`#` followed by six digits or letters from a to f). A category with a color that does not follow that format is not saved. |

The list also shows the **Row Id**, a sequential number assigned by the application, and the **Color** code.

## Change the name or the color

1. In the category row, open the actions menu and choose **Edit**.
2. Change the **Name** or the **Color**.
3. Click **Save**.

The report catalog uses the new name and color the next time it is opened.

The categories that a new installation brings are created only once: if you change the color or the name of one of them, it does not go back to its original value when the application restarts.

## Delete a category

1. In the category row, open the actions menu and choose **Delete**.
2. Confirm in the warning dialog.

Before deleting a category, check that no report uses it: the screen neither prevents it nor warns you. See [Delete a row](/manual/general.02-listados).
