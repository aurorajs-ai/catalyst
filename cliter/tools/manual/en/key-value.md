---
route: /tools/key-value
---

# Key-values

This screen stores the application's configuration values (a switch, a limit, the password of an external service) so you can change them without waiting for a new release. It is used by whoever administers the application.

## View the configuration values

Open **Key-values** in the **Tools** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each value, its **Row ID**, **Key**, **Type**, **Value**, whether **Cache enabled**, whether it is **Active**, and its **Description**. When nothing matches, it shows "No key-values found."

Two things about the **Value** column:

- Values of type **Secret** always appear as dots.
- You cannot search, sort or export by **Value**; you can filter by that column.

## Create a key-value

1. Click **New Key-value**.
2. Type the **Key**. It must be unique and no longer than 64 characters. To keep keys tidy, use dots and camelCase in the format `area.section.name` (for example, `email.smtp.host`).
3. Choose the **Type**. It decides which control appears in **Value** (see the next section).
4. Enter the **Value**.
5. Turn on **Cache enabled** if the application reads this value very often and you want it to respond faster.
6. Leave **Active** on so the application uses the value. If you turn it off, the application ignores it, but it stays in the list.
7. Optionally, explain what it is for in **Description**.
8. Click **Create**.

The key-value appears in the list. If the key already exists, the screen warns you and nothing is saved. The rest of the form behavior is in [Forms](/manual/general.03-formularios).

## Choose the type and enter the value

| Type | How to enter the value |
| --- | --- |
| **Text** | A free text field. |
| **Number** | A numeric field. |
| **Boolean** | A switch: on is true, off is false. |
| **Date** | A date picker. |
| **Time** | A time picker. |
| **Date and time** | A date and time picker. |
| **Object (JSON)** | A text box where you enter valid JSON, for example `{"active": true}`. |
| **Array (JSON)** | A text box where you enter a JSON list, for example `["a", "b"]`. |
| **Secret** | A field with hidden content (see the next section). |

For **Object (JSON)** and **Array (JSON)**, if the content is not valid JSON the message "Invalid JSON — fix before saving" appears and you cannot save until you fix it.

## Save a secret value

Use the **Secret** type for passwords, access keys and other sensitive data.

1. Choose **Secret** in **Type**.
2. Enter the **Value**. It stays hidden while you type.
3. Click **Show value** (the eye icon) to check what you typed, and **Hide value** to cover it again.
4. Click **Create**.

In the list, the value always appears as dots.

## Edit a key-value

1. On the row, open the three-dot menu and choose **Edit**.
2. Change **Key**, **Type**, **Value** or any other field.
3. Click **Save**.

Changes take effect in the application on save, even if the value had **Cache enabled**.

For a **Secret** value, the screen never shows the stored value. If you leave **Value** empty, the hint "Leave empty to keep the current secret." appears and the secret is kept. If you change the **Type** to **Secret**, or from **Secret** to another type, you must enter a new value.

## Delete a key-value

Delete it from its row menu, as explained in [Lists](/manual/general.02-listados). Before you do, consider whether another part of the application uses that key. If you only want it to stop being used, turn off **Active** instead of deleting it.
