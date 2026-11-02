---
route: /queue-manager
---

# Queue Manager

This screen shows the application's background job queues (email sending, integrations, long-running processes) and lets you review and manage them. It is used by whoever administers the application to check that work is moving and to act when something gets stuck.

## View the queues

Open **Queue Manager** in the side menu. The screen refreshes itself every few seconds; press **Refresh** to reload it right away.

At the top, cards summarize the service where the queues are stored (Redis): **Memory used** (with its percentage of the total), **Peak memory**, **Fragmentation**, **Connected clients**, **Blocked clients** and **Redis version** with its **Uptime**, the time it has been running.

Below, the table shows one row per queue:

| Column | What it shows |
| --- | --- |
| **Queue name** | Link to the queue detail |
| **Active** | Jobs running right now |
| **Waiting** | Jobs waiting for a worker to take them |
| **Delayed** | Jobs scheduled for later |
| **Failed** | Jobs that ended with an error |
| **Completed** | Jobs that ended successfully |
| **Status** | **Running** or **Paused** |

A counter above zero is highlighted with the color of its column. To narrow the list, type in **Filter by all columns...**: the queues whose name contains the text are shown.

If there are no queues, the screen shows "No queues found.". If the service cannot be reached, it shows "Could not load queue information. Is Redis available?".

## Pause or resume a queue

Pausing a queue stops it from taking new jobs: the ones already running finish, and the pending ones wait until the queue is resumed.

1. In the queue row, press **Open menu**.
2. Press **Pause** (or **Resume**, if the queue is already paused).

The notice "Queue paused." or "Queue resumed." appears and the **Status** column changes to **Paused** or **Running**. The same action is available on the queue detail screen.

This action, and **Retry all failed**, only appear if your account is allowed to operate the queues.

## Retry the failed jobs of a queue

1. In the queue row, press **Open menu**.
2. Press **Retry all failed**.

The notice "All failed jobs retried." appears and the failed jobs go back to the queue to run again.

## Empty or obliterate a queue

These are destructive actions and cannot be undone. They only appear if your account is allowed to run them.

1. In the queue row, press **Open menu**.
2. Press **Empty queue** or **Obliterate queue**.
3. Confirm in the "Empty queue?" or "Obliterate queue?" dialog. **Cancel** closes the dialog without doing anything.

- **Empty queue** removes all the jobs of the queue; the queue itself remains. The notice "Queue emptied." appears.
- **Obliterate queue** removes the queue and all its data. It is only available while the queue is **Paused**; otherwise the option is disabled. The notice "Queue obliterated." appears.

## View the jobs of a queue

1. In the table, press the **Queue name**.
2. Choose a tab to see the jobs in that state: **Latest**, **Active**, **Waiting**, **Waiting children**, **Prioritized**, **Completed**, **Failed**, **Delayed** or **Paused**. Each tab shows how many jobs it holds.

The table lists the **Job ID**, the **Name**, the **Attempts**, when it was **Added** and its **State**. If there is more than one page, use the arrows at the bottom; the text "Page 1 of 3" tells you where you are. If there are no jobs in that state, the screen shows "No jobs found for this status.". Under the table, a note says how many jobs are kept and for how long.

The detail screen also refreshes itself. Its title is the queue name, with the **Paused** label when it is paused. From it you can **Pause** or **Resume**, **Retry all failed**, **Empty queue** and **Obliterate queue** (under the same conditions as in the list), **Refresh**, or press **Back** to return to the list.

## View the detail of a job

1. In the tab you want, press the job row.
2. The **Job detail** panel opens.

The panel shows:

- **Lifecycle**: when the job was **Added**, when a worker picked it up (**Started by worker**) and when it ended (**Completed** or **Failed**), together with the number of **Attempts**.
- The **Data** tab, with the information the job receives, and **Options**, with its configuration. Each has a button to copy it to the clipboard.
- **Logs**, with what the job wrote while running ("No logs recorded." if there is nothing).
- **Error**, with the reason for the failure if there was one ("No error." if not).

Press **Close** to go back to the job list.

## Retry or promote a job

1. Open the job detail.
2. Press **Retry**, available on **Completed** or **Failed** jobs, or **Promote**, available on **Delayed**, **Waiting** or **Prioritized** jobs. **Promote** makes a job scheduled for later run as soon as it can.

The notice "Job retried." or "Job promoted." appears. These buttons only appear if your account is allowed to operate the queues.

## Duplicate a job or edit its data

These actions create a new job from an existing one, or correct the information of an existing job. They only appear if your account is allowed to create and modify jobs.

1. Open the job detail.
2. Press **Duplicate** or **Edit data**.
3. In the **Duplicate job** dialog, write the **Name** and adjust the **Data** and the **Options**. In **Edit job data** only the **Data** can be changed.
4. Press **Duplicate** or **Save**.

The notice "Job duplicated." or "Job data updated." appears. **Data** and **Options** are written as JSON; the button stays disabled while the text is not valid JSON or the **Name** is empty. **Cancel** closes the dialog without changes.

The dialog shows an **Inbox bypass warning**: jobs added or modified from this screen go straight into the queue, without passing through the validation of the module they belong to. They leave no audit record, are not detected as duplicates, and the worker may log a warning when it finishes them. Use it only when you know what you are doing.

## See the queue load on the dashboard

Two widgets of the **System** category show how much work each queue is carrying. They are added to the dashboard like any other widget and only appear in the catalog if your account may view the queues.

**Queue load** shows, at the top, the busiest queue (**Busiest queue**) with a circular indicator holding its percentage and this information:

- **State**: how that queue is doing (see the table below).
- **Pending**: jobs waiting.
- **Time to drain**: how long it would take to finish what is pending, or "—" when it cannot be calculated.

Below, one bar per queue with its percentage and its state, ordered from most to least urgent. The widget reloads itself every few minutes.

**Occupancy** is the share of the last hour that the queue's workers spent working compared with the time they could have worked. The indicator is always the busiest queue, never an average: a single queue at its limit shows up even when the others are idle.

| State | What it means |
| --- | --- |
| **Relaxed** | The queue works below 70 % of its capacity: it absorbs its load with room to spare. |
| **Busy** | It works at 70 % or more, but the pending work is not growing: it copes, with no margin. |
| **Saturated** | It works at 70 % or more and the pending work is growing compared with an hour ago: more work comes in than goes out, so adding workers is advisable. |
| **No workers** | No worker is connected to the queue: nothing moves. |

A queue with no data yet (for example, a new one) is shown with "—".

**Occupancy per hour** plots the occupancy of every queue over time, with the 70 % threshold line. Choose the period with the **1 d**, **7 d**, **15 d** or **30 d** buttons: the first two show one point per hour; the other two show the peak of each day. The history starts when the measurement was switched on, so there is no earlier data.

To add, move or remove widgets, see the [dashboard manual](/manual/dashboard.layout).
