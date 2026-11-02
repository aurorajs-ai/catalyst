---
route: /automation/rules-engine-field
---

# Rules engine fields

A field is a piece of data of the item that a condition can compare (for example, a code, an amount or a state). Each entity offers its own. It is viewed and adjusted by whoever administers the rules.

Fields are not created or deleted on this screen: the application adds them together with their entity. Here you only change their label.

## View the fields

Open **Fields** in the **Rules engine** group of the **Automation** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows one row per field:

| Column | What it tells you |
| --- | --- |
| **Entity** | The entity the field belongs to. |
| **Code** | The identifier of the field. |
| **Label** | The name the field has when composing rules. |
| **Value type** | The kind of data: **Text**, **Number**, **Options**, **Reference** or **Boolean**. It determines the control used to type the value of a condition and the operators you can use. |
| **Line field** | Whether the item has several positions (for example, the lines of a document) and the condition is evaluated on each one. |

If there are none, the screen shows "No rules engine fields found.".

## Change the label of a field

1. In the field's row, click **Open menu** and **Edit**.
2. Change **Label**. **Code** is shown but cannot be modified.
3. Click **Save**.

The label is the one you see in the **Field** dropdown when adding a condition in [Rules](/manual/automation.rules-engine-definition). The value type and whether it is a line field are set by the application; they are not edited here. See [Forms](/manual/general.03-formularios) for how the form works in general.

## Conditions on a line field

A condition on a line field holds when at least one of its positions meets it, and each condition looks for its own position. If the item has no positions, the condition never holds, not even with a negative operator such as **NOT_EXISTS** or **NOT_IN**.
