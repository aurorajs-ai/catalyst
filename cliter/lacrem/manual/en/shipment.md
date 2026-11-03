---
route: /lacrem/shipment
---

# Shipments

This screen is the history of the daily stock synchronization with Lacrem: each time the application tries to send the stock, a row with its outcome is left here. It is used by whoever follows the integration. It is read-only: the application creates the rows itself, and they cannot be created, edited or deleted from the screen.

## Review the shipment history

Open **Shipments** in the **Lacrem** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each send attempt:

| Column | What it means |
| --- | --- |
| **ID** | Sequential number of the record. |
| **Executed at** | Date and time of the attempt. |
| **Status** | **Success** (green) if Lacrem accepted the stock, or **Fail** (red) if the attempt did not complete. |
| **Attempt number** | Number of the attempt within the day's run: 1, 2, 3... |
| **Response** | What Lacrem answered or, on a failure, the reason it failed. |

When there are no results, «No shipments found.» appears. Text search works on **Response**; the other columns can be filtered and sorted.

## Understand a failure

When an attempt fails, the application does not give up: it waits a while and tries again, up to a maximum number of attempts. Each attempt leaves its own row, so a run with problems shows up as several consecutive rows.

- A **Fail** on the first attempt followed by a **Success** on the next one is a transient failure that is already solved: the stock reached Lacrem.
- Several **Fail** rows in a row, with no **Success** at the end, mean the stock did not reach Lacrem that day. Read the **Response** of each row to learn the reason and tell whoever administers the integration.

To find them, filter the list by **Status**.

## View the detail of a shipment

1. On the row you want, open the menu in the first column (**Open menu**).
2. Click **View**.

**Shipment detail** opens with **Executed at**, **Status**, **Attempt number**, **Response** and **Payload**, which is the exact stock content sent to Lacrem. A field with no value shows «—».

On a **Fail** that happened before anything was sent, **Payload** is empty (**—**): no data was sent.

Click **Close** to go back to the list.

## Copy the payload

1. Open the detail of a shipment (see the previous section).
2. Click **Copy payload**.

The button changes to **Copied** for a few seconds and the content is on the clipboard. The button does not appear when the shipment has no payload.
