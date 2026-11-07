---
route: /automation/state-machine-machine
---

# State machines

A state machine defines the lifecycle of a kind of item: which states it can be in and which paths lead from one to another. A kind of item can have more than one machine, one for each state it tracks (for example its internal state and a state reported by another system). It is viewed and adjusted by whoever administers the workflows.

Machines are not created or deleted on this screen: the application adds them when a module registers its kind of item. Here you only change their label.

## View the machines

Open **StateMachineMachines** in the **State machine** group of the **Automation** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows one row per machine, with its **EntityType** (the kind of item it belongs to), its **Field** (the state of the item that the machine tracks; it tells apart two machines of the same kind of item) and its **Label**. If there are none, the screen shows "No state machine machines found.".

The parts of a machine are managed on their own screens: [categories](/manual/automation.state-machine-category), [states](/manual/automation.state-machine-state), [transitions](/manual/automation.state-machine-transition) and [history](/manual/automation.state-machine-history).

## Change the label of a machine

1. In the machine's row, click **Open menu** and **Edit**.
2. Change **Label**. **EntityType** and **Field** are shown but cannot be modified.
3. Click **Save**.

The new label appears in the list and on the screens that show the machine. See [Forms](/manual/general.03-formularios) for how the form works in general.
