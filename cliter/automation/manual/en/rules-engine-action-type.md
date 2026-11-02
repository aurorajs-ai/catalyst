---
route: /automation/rules-engine-action-type
---

# Rules engine action types

An action type is something a rule can do when its conditions hold (for example, notify someone or move the item to another state). Each entity offers its own. It is viewed and adjusted by whoever administers the rules.

Action types are not created or deleted on this screen: the application adds them together with their entity. Here you only change their label.

## View the action types

Open **Action types** in the **Rules engine** group of the **Automation** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows one row per action type, with its **Entity**, its **Code** and its **Label**. If there are none, the screen shows "No rules engine action types found.".

If an entity has a state machine and has enabled it, it also offers the **MOVE_TO_STATE** type, which moves the item to a state. It asks for one parameter, the code of the destination state, chosen among the states of the entity's machine. If the item is already in that state, the action does nothing.

## Change the label of an action type

1. In the action type's row, click **Open menu** and **Edit**.
2. Change **Label**. **Code** is shown but cannot be modified.
3. Click **Save**.

The label is the title of the action column when composing rules in [Rules](/manual/automation.rules-engine-definition) and the name you see in the **Action type** dropdown. The parameters of each type are set by the application; they are not edited here. See [Forms](/manual/general.03-formularios) for how the form works in general.
