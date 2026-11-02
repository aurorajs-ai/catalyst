---
route: /reporting
---

# Reports

The report catalog gathers the data queries your account can see. You pick a report from the list on the left and its result appears on the right, in a table you can sort, filter by date and export. Anyone with access to **Reporting** in the side menu uses it.

A report table shares sorting, pagination and column choice with the lists of the application: see [Lists](/manual/general.02-listados). This chapter covers what is specific to reports.

## View a report

1. Open **Reporting** in the side menu.
2. In **Report catalog**, click the card of the report you want to see.

While the result is being prepared, the area on the right shows a grey table. Then you see the report name, its description and a tag with its category. If the report states how often it is updated, or when it last ran, you see that too. The table with the result is below.

Before you pick any report, the area on the right shows **Select a report from the catalog to view it.**

Reports are grouped by category. Each group shows the color of its category and how many reports it holds; reports with no category appear together in a separate group. The counter next to the catalog title tells you how many reports are available to you.

Each card shows the report name and, when they are known, the number of rows of its last result and how long ago it ran. If you hover over the card icon, a sheet opens with the description, the category, the **Frequency**, the **Rows** and when it was **Updated**; a dash (—) means that value is not known. Reports shared by everybody do not keep that data, so you will see dashes on them.

To give the result more room, click the arrow in the catalog header (**Collapse catalog**): the catalog shrinks to a narrow bar showing the number of reports. Click the arrow on that bar (**Expand catalog**) to bring it back.

You only see the reports your account has access to. A report created by a specific person is visible only to that person. If none is available, the catalog shows **No reports available yet.** If it cannot be loaded, it shows **Could not load the report catalog. Please try again.**

The table shows first the columns that describe each row and then the calculated figures. Numbers are shown in the Spanish format, with their unit when they have one.

## Search for a report

1. Type in **Search by name or category...**, above the list.
2. The list narrows to the reports whose name or category contains that text, ignoring case.

Click **Clear search** (the **X** in the field) to see all the reports again. If nothing matches, **No results for «text»** appears.

## Mark a report as a favorite

Favorites are personal: nobody else sees yours.

1. Click the star on the report card (**Add to favorites**).

The star fills in and the report also moves to the **Favorites** section, which appears at the top of the list with the number of favorites. To remove it, click the star again (**Remove from favorites**). If the application cannot save the change, the star goes back to its previous state.

Favorites are kept between sessions.

## Filter and sort the result

Some reports offer filters on their dates. When the report has them, they appear above the table.

1. Fill in both dates of the filter, the start and the end of the period. The end day is included in the result.
2. Click **Apply**.

The result is calculated again for that period. If one of the two dates is missing, the filter is not applied. To remove the filter, clear the dates and click **Apply**.

A report may already come with some filters and a sort order applied: what you choose is combined with them. When you switch to another report, the filters you had applied are discarded.

Click a column title to sort by it; see [Lists](/manual/general.02-listados). The **Columns** button lets you choose which columns to show. At the bottom of the table, the rows-per-page selector offers 10, 25, 50 or 100.

## Export a report

1. Click **Export**, in the report header.
2. Choose **Download CSV** or **Download Excel**.

The file is named after the report. Numbers are saved as numbers, with a decimal comma, no thousands separator and at most three decimals, so a Spanish spreadsheet reads them as figures. The file contains the rows of the page you are looking at, not the whole result: to export more rows, increase the rows per page.

## Show a report on your dashboard

You can put a report on your [dashboard](/manual/dashboard.layout) as a value, a chart or a table. The dashboard chapter explains how to [add a widget](/manual/dashboard.layout#dashboard.layout.add-a-widget) and how to [reconfigure it](/manual/dashboard.layout#dashboard.layout.reconfigure-a-widget). This section covers what is specific to report widgets. You only see these widgets if your account has access to reports.

| Widget | Tab | What it shows |
| --- | --- | --- |
| **Report value** | **KPIs** | One row of the report, with an optional comparison against the previous period. |
| **Report series** | **Charts** | A line or bar chart built from the rows of the report. |
| **Report table** | **Tables** | The first rows of the report, with the columns you choose. |

1. On the dashboard, click **Edit layout** and then **Add widget**.
2. Click the card of the report widget you want.
3. In **Configure widget**, choose the **Report**. While its columns load, **Loading the report's columns…** appears; if they cannot be loaded, the step says so.
4. If the report has date filters, the **Periods** section lets you choose a period for each one (see below).
5. Fill in the configuration specific to the widget (next table).
6. Click **Confirm**; **Cancel** closes the step without changes.
7. Click **Save** on the dashboard.

| Widget | Configuration |
| --- | --- |
| Value | **Columns**: the columns to show, one figure per column. **Row**: which row of the result is shown, starting at 0. **Compare with the previous period**: shows the change as a percentage, green when it goes up and red when it goes down; it can only be turned on if you chose a period. |
| Series | **X axis (dimension)**: the column of the horizontal axis, which must be one of those that describe each row. **Y axis (measures)**: the columns with figures that are drawn. **Chart type**: **Line** or **Bar**. |
| Table | **Columns**: the ones to show. **Row limit**: how many rows are shown, from 1 to 50. |

In **Periods**, each date filter of the report offers these options:

| Option | What it does |
| --- | --- |
| **No period** | Does not limit by dates. |
| **Rolling period** | The last **Amount** days, weeks, months, quarters or years (**Unit**) up to now. |
| **Calendar period** | The period of the chosen **Unit**: **Current, to date** or **Previous, complete**. Weeks start on Monday and quarters in January, April, July and October. |

The period is not saved as fixed dates: it is calculated again every time the widget loads or refreshes, in your local time.

At the bottom of every report widget there is an **Open in Reporting** link that takes you to this screen with that report already selected, as long as your account can see it.

A widget can warn you that something has changed since you configured it:

| Notice | What to do |
| --- | --- |
| **Configuration out of date.** | The report has changed and no longer matches what you chose. Use **Reconfigure**, in the notice itself or at the bottom of the widget in edit mode, and choose the columns again. |
| **This report is no longer available.** | The report was withdrawn or your account can no longer see it. Ask for access or remove the widget. |
| **You do not have permission to view this report.** | Your account cannot run this report. |
| **The result is too large to display.** | Choose a shorter period in the configuration. |
| **Something went wrong while loading this widget.** | Reload the dashboard; if it persists, review the configuration. |
| **Comparison unavailable** | The Value widget shows the current value but could not calculate the previous period. |
| A dash (—) | The Value widget received no row from the report. |

## What the notices mean

When a report cannot be shown, the area on the right explains why.

| Notice | What happens |
| --- | --- |
| **Error loading report** | The result could not be calculated. An error code may appear. Click **Retry**. |
| **You do not have permission to view this report.** | Your account cannot run this report. |
| **Result too large** | The result exceeds the row limit and no partial data is shown. If the report offers date filters, narrow the period and click **Apply**. |
| **No results** | The report was calculated, but there are no rows to show. |
