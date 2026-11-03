---
route: /automation/state-machine-state
---

# States

A state is a situation an item of a machine can be in (for example, "Pending" or "Failed"). Each state has a name, a color for its badge and an order within its machine. It is viewed and adjusted by whoever administers the workflows.

The states the application's code needs already exist and are marked **IsMinimum**.

## View the states

Open **StateMachineStates** in the **State machine** group of the **Automation** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows one row per state, with its **Machine**, **Category**, **Code**, **Name**, **Color**, whether it is **IsInitial** or **IsMinimum**, and its **Sort**. If there are none, the screen shows "No state machine states found.".

## Edit a state

1. In the state's row, click **Open menu** and **Edit**.
2. Change **Name**, **Color** or **Sort**.
3. Click **Save**.

**Code** is shown but cannot be modified once the state exists. On a state marked **IsMinimum** you can still change the name and the color.

To adjust which states exist and how to get from one to another, see [Adjust the lifecycle of an entity](/manual/automation.state-machine-transition#automation.state-machine-transition.adjust-the-lifecycle-of-an-entity).

## Change the initial state

The initial state is the one a new item enters. Each machine has exactly one.

1. Open with **Edit** the state that must be the initial one.
2. Turn on **IsInitial**.
3. Click **Save**.

The previous initial state stops being initial automatically. You cannot turn off **IsInitial** on the current initial state: the screen tells you to mark another state as initial instead.

## Delete a state

1. In the row menu, choose **Delete**.
2. Read the confirmation message and click **Delete**.

See [Lists](/manual/general.02-listados) for the details of the message. The screen does not let you delete the initial state, a state marked **IsMinimum**, or a state that already appears in the [history](/manual/automation.state-machine-history); in those cases it warns you and the state is kept.
