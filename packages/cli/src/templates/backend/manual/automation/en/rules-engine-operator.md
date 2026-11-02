---
route: /automation/rules-engine-operator
---

# Rules engine operators

An operator is the way a condition compares a field with a value ("exists", "equals", "is one of"...). Operators are shared by all entities. It is viewed and adjusted by whoever administers the rules.

Operators are not created or deleted on this screen. Here you only change their label.

## View the operators

Open **Operators** in the **Rules engine** group of the **Automation** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows one row per operator:

| Column | What it tells you |
| --- | --- |
| **Code** | The identifier of the operator. |
| **Label** | The name it has when composing rules. |
| **Value kind** | The value the operator asks for: **No value**, **Single value** or **List of values**. |
| **Value types** | The field types it can be used with. |

If there are none, the screen shows "No rules engine operators found.".

## Available operators

| Code | Asks for | Holds when |
| --- | --- | --- |
| **EXISTS** | No value | The data has content: it is not empty and not a list without elements. |
| **NOT_EXISTS** | No value | The data is empty or a list without elements. |
| **EQUALS** | Single value | The data is exactly equal to the value. |
| **NOT_EQUALS** | Single value | The data is not exactly equal to the value. |
| **IN** | List of values | The data is exactly equal to one of the values in the list. |
| **NOT_IN** | List of values | The data is equal to none of the values in the list. |

The comparison is exact: it is case-sensitive, it does not ignore spaces and `5.0` is not equal to `5`. A field of type **Boolean** only accepts **EQUALS** and **NOT_EQUALS**; the other types accept all six. When you compose a rule, the **Operator** dropdown offers only the operators that accept the type of the chosen field.

## Change the label of an operator

1. In the operator's row, click **Open menu** and **Edit**.
2. Change **Label**. **Code** is shown but cannot be modified.
3. Click **Save**.

It is the label you see in the **Operator** dropdown of [Rules](/manual/automation.rules-engine-definition). See [Forms](/manual/general.03-formularios) for how the form works in general.
