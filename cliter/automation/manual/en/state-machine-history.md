---
route: /automation/state-machine-history
---

# State history

The history records the movements of items between states: every time an item enters its machine or goes from one state to another, a row is added. Use it to find out what happened to an item and whether a person or the application moved it.

## View the history

Open **StateMachineHistories** in the **State machine** group of the **Automation** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows one row per movement, with its **Machine**, the origin state, the destination state and whether the movement was **IsAutomatic**. The two states appear in columns with the same title, **State**: the first is the origin and the second is the destination. When an item enters the machine for the first time it has no origin state. If there are none, the screen shows "No state machine histories found.".

The history is read-only: no row can be created, edited or deleted. That is why a [state](/manual/automation.state-machine-state) that already appears in it cannot be deleted.
