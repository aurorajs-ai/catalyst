---
route: /automation/rules-engine-decision
---

# Rules engine decisions

Every time the rules engine evaluates an item, a decision is recorded: the data it read, the rules it checked and the actions it applied. Use this screen to answer "why was this done to this item" and "which rule caused it".

## View the decisions

To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows one row per evaluation, with its **No.**, its **Date**, the evaluated **Entity**, the **Item**, the **Account** that caused it and the **Matched rules**, in the order they were evaluated. If the application itself caused the evaluation, the account is empty; if no rule matched, no rule is shown. If there are no decisions, the screen shows "No decisions found.".

You can filter by **Entity**, choosing one or more of the engine's [entities](/manual/automation.rules-engine-entity), and by **Item**. The item filter looks for the complete identifier: if you type only part of it, the list is empty. The two filters combine.

Decisions are read-only: none can be created, edited or deleted.

## Read a decision

Open the menu of a row and choose **View**. The decision has its own address, so you can copy it and come back to it later.

The screen first shows the date, entity, item and account. Then two blocks:

- **Facts**: every field the evaluation resolved, with its value at that moment. A field without a value shows as "No value" and a list value shows all its elements.
- **Evaluated rules**: every rule that was checked, matched or not, in evaluation order. Each one shows its priority and whether it **Matched** or was **Not matched**. The rule where the evaluation stopped carries the mark "Evaluation stopped here".

For each rule, the **Conditions** table explains why it held or not: the field, the operator, the operand it was compared with, the fact that was read, the outcome and, if evaluating the condition raised an error, the error message. When the field could not be resolved, the fact shows as "Not resolved". The **Actions** table shows, in the recorded order, what the rule did: the action, its parameters, its status (**Succeeded**, **Failed** or **Excluded**) and the message if there was an error. A rule that did not match has no actions.

The decision is a copy of what happened: if a rule is renamed or changed later, the decision still shows the rule as it was. Field, operator and action names are shown with the code that was recorded.
