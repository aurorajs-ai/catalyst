---
route: /automation/rules-engine-definition
---

# Rules

Here the rules of an entity are composed as decision tables. Each table is a definition: it has condition columns ("if...") and action columns ("then...") and one row per rule. It is used by whoever administers the rules.

A rule holds when all its conditions hold; a rule with no conditions always holds. An evaluation has two phases. First the rules are checked one by one, in the order they appear (first all the rows of the first definition, then those of the second, and so on) and the ones that hold are gathered. Then the actions of those rules run, in that same order. So a rule never sees the effect of another rule's actions in the same evaluation: all of them decide on the same data. A row marked **Stops here** cuts the evaluation when it holds: no later rule is checked, but the actions of the rules already gathered, the marked one included, do run. Also, an action can be excluded by another action gathered in the same evaluation: it does not run and is recorded as **Excluded**.

## View the rules of an entity

1. Choose the entity in the **Entity** selector.
2. Review its definitions: each one is a card with its name, its description (when it has one) and its table.

In each table, the condition columns carry the name of the field and the operator; the action columns, the name of the action type. Each cell shows its value, or "Any value" (condition) or "No action" (action) when it is empty. The **Status** column marks the rows that are **Inactive** and those that **Stops here**.

If there are no entities with rules, the screen shows "There are no entities with rules to manage.". If the entity has no definitions, it shows "This entity has no definitions yet.".

## Compose the rules of an entity
<!-- process: author-decision-table -->

1. If needed, adjust the labels you will see while composing: those of the [entity](/manual/automation.rules-engine-entity#automation.rules-engine-entity.change-the-label-of-an-entity), its [fields](/manual/automation.rules-engine-field#automation.rules-engine-field.change-the-label-of-a-field), the [operators](/manual/automation.rules-engine-operator#automation.rules-engine-operator.change-the-label-of-an-operator) and its [action types](/manual/automation.rules-engine-action-type#automation.rules-engine-action-type.change-the-label-of-an-action-type).
2. [Create a definition](/manual/automation.rules-engine-definition#automation.rules-engine-definition.create-a-definition) with its condition and action columns.
3. [Fill in its rows](/manual/automation.rules-engine-definition#automation.rules-engine-definition.fill-in-the-rows): one row per rule.
4. Click **Save**.
5. [Adjust the order](/manual/automation.rules-engine-definition#automation.rules-engine-definition.change-the-execution-order) of the definitions and the rows.

When you save, the whole definition is written at once: if anything is not valid, nothing is saved.

## Create a definition

1. In **Rules**, choose the **Entity** and click **New definition**.
2. Type the **Name** of the definition. It is required and accepts up to 128 characters.
3. If you want, write a **Description** that explains what the table is for. It is optional, accepts several lines and is shown to everyone who sees the definition.
4. Under **Conditions (if…)**, click **Add condition**. Choose the **Field** and the **Operator**. The operator dropdown offers only those that accept the type of the field.
5. If the field is text or number and the operator takes a value, you can fill in **Allowed values**: the list of values to choose from in the rows.
6. Under **Actions (then…)**, click **Add action** and choose the **Action type**.
7. Repeat steps 4 to 6 for each column you need. With **Move ... earlier**, **Move ... later** and **Remove column ...** you change the order of the columns or remove them. The actions of a row run in the order of their columns.

The **New definition** button only appears if your account can change the structure of definitions.

## Fill in the rows

Each row of the **Rules** section is a rule of the definition. The **Add row** button appears as soon as there is at least one column.

1. Click **Add row**.
2. Type or choose the value of each condition cell. An empty cell means "Any value": the row does not impose that condition. The **Clear** button empties a cell.
3. In each action cell, fill in the parameters of the action. An empty cell means "No action".
4. Leave **Active** on if the rule must be evaluated; turn it off to keep it saved without applying it.
5. Turn on **Stops here** if, when the rule holds, the following rules must not be evaluated. The marked rule runs all its actions and no later rule is checked.

The control of each cell depends on the type of the field or the parameter: a text box, a number, a dropdown with search, a **Yes** or **No** selector, a list of values (with the **IN** or **NOT_IN** operator), a list of e-mail addresses, or a switch when the operator takes no value.

If a value is not valid (text where a number is expected, a value that is not among the **Allowed values**, a required parameter left empty...), clicking **Save** shows the message "Review these values before saving.", with the row and column of each problem, and nothing is saved.

## Change the execution order

The order of the rules is the order they appear in: all the rows of a definition come before those of the next one, both when checked and when their actions run. To interleave rules, create another definition and place it where it must run.

- To move a definition, drag its handle (the six-dot icon next to the name) or select it and use the up and down arrow keys.
- To move a row within a definition, drag its handle in the list or use the up and down arrow keys. The order of definitions and the order of rows that you change in the list are saved when you drop, without clicking **Save**.
- Inside the editor, **Move row ... earlier**, **Move row ... later** and the order of the columns are saved with the definition, when you click **Save**.

## Edit a definition

1. On the definition's card, click the pencil icon (**Edit ...**).
2. Change the name, the description, the columns or the rows, as when creating it.
3. Click **Save**.

The message "Saved" appears and you return to the entity's list. If you try to leave with unsaved changes, the screen asks "Leave without saving?": choose **Keep editing** to keep them or **Leave without saving** to discard them.

What you can change depends on your account: without permission to change the structure you cannot modify the name, the description or the columns, nor create, reorder or delete definitions, and without permission to change the rows you cannot add, remove, activate, reorder or fill in rows. The controls you cannot use appear disabled.

## Delete a definition

1. On the definition's card, click the trash icon (**Remove ...**).
2. Read the confirmation message and click **Delete**.

The definition is deleted together with its columns, its rows and the rules they generated. This cannot be undone.
