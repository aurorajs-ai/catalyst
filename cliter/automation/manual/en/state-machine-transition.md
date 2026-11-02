---
route: /automation/state-machine-transition
---

# Transitions

A transition is an allowed step from one state to another within a machine. An item only changes state if the matching transition exists. It can be automatic (the application runs it) or manual (a person with an authorized role runs it). It is viewed and adjusted by whoever administers the workflows.

## View the transitions

Open **StateMachineTransitions** in the **State machine** group of the **Automation** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows one row per transition, with its **Machine**, the origin state, the destination state, whether it is **IsAutomatic** and its **Roles**. The two states appear in columns with the same title, **State**: the first is the origin and the second is the destination. If there are none, the screen shows "No state machine transitions found.".

## Adjust the lifecycle of an entity
<!-- process: shape-lifecycle -->

1. If needed, [adjust the states](/manual/automation.state-machine-state#automation.state-machine-state.edit-a-state): their name, color, order, or which one is the [initial state](/manual/automation.state-machine-state#automation.state-machine-state.change-the-initial-state).
2. [Create the missing transitions](/manual/automation.state-machine-transition#automation.state-machine-transition.create-a-transition) between the states.
3. On each manual transition, [choose which roles can run it](/manual/automation.state-machine-transition#automation.state-machine-transition.choose-which-roles-run-a-manual-transition).

A state that is not the initial one and that no transition leads to is unreachable: no item can enter it. This is how a state is reserved without any special flag.

## Create a transition

1. Click **New StateMachineTransition**.
2. Choose the **MachineId**, the **FromStateId** and the **ToStateId**.
3. Turn on **IsAutomatic** if the application must run it without a person.
4. Click **Create**.

The transition appears in the list. Both states must belong to the chosen machine; otherwise the screen warns you and nothing is saved. For creating, editing and deleting in general, see [Forms](/manual/general.03-formularios). The machine cannot be changed after the transition is created.

## Choose which roles run a manual transition

1. In the transition's row, click **Open menu** and **Edit**.
2. In the **Roles** section, click **Link**, choose the roles and confirm.
3. To remove a role, select it and click **Unlink**.

Roles are managed once the transition exists: this section does not appear while creating it. A manual transition can only be run by a person who has one of its roles; if it has none, nobody can run it. An automatic transition ignores roles.

## Delete a transition

1. In the row menu, choose **Delete**.
2. Read the confirmation message and click **Delete**.

See [Lists](/manual/general.02-listados) for the details of the message.
