---
route: /tools/agent
---

# Agents

This screen gathers the artificial intelligence agents of the platform: each agent does one task,
such as answering in the help assistant. Administrators use it to adjust how agents answer, check
the changes and control their cost.

Runs, test cases and corrections show customer data. Handle them with the care they deserve.

## View the agents

To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each agent, its **Row ID**, its **Code**, its **Bounded Context** (the area of
the application it belongs to), its **Regression threshold** and its **Monthly token limit**. To
open an agent, use **Open** in the menu of its row.

Inside an agent you see:

- **State**: the result of the check of the active version (**OK**, **Error** or **Not checked**)
  and, when there is one, the notice that the model retires. **Check again** repeats the check.
- **Major version**: versions, tests and corrections are those of the chosen major version.
- **Agent settings**: the **Regression threshold** (test cases a field may lose without counting as
  a regression) and the **Monthly token limit**. Leave the limit empty for no limit.
- The tabs **Versions**, **Use**, **Activations**, **Tests** and **Corrections**. You only see those
  your permissions allow.

## Improve a version of the agent

<!-- process: improve-agent-version -->

1. Open the agent and, in **Versions**, use **Create a draft from this one** on the version you want
   to start from.
2. Edit the draft: the model, the effort, the maximum tokens, the system prompt, the message
   template and the descriptions of the output fields. Select **Save draft**. Only a draft can be
   edited.
3. Check the change with a battery, in the **Tests** tab.
4. Go back to **Versions** and use **Activate**. The version becomes the one that runs use and the
   previous one is retired.

If no battery without errors has compared the draft with the active version, or if a field got worse
than the threshold, you are asked for a written **Reason** to activate. **Activate again** brings
back a retired version. **Export** downloads a version to a file and **Import** brings it in as a
draft. A draft can be deleted; a version that has been active cannot.

The **Activations** tab shows who activated each version, when, which one was active before, the
battery behind it and the reason.

## Test cases

In the **Tests** tab, the list of cases shows the name, the origin (**From a run** or not) and the
date. In the menu of each case:

- **View** shows its input or starting data and the expected values. They cannot be edited.
- **Delete** removes the case and its results in earlier batteries, after you confirm.

With **Load test cases** you choose a JSON or YAML file of up to 64 KB that states the agent, its
area, the major version and the cases, each with its name, its input or starting data and its
expected values. If one case is wrong, none is loaded and the message says which one.

You can also create cases from the [Conversations](/manual/tools.assistant-conversation) and when
you review corrections.

## Test a version with a battery

A battery runs every test case with a candidate version and with the active one, and compares the
results.

1. In **Tests**, select **Start battery**. Without test cases the button is not shown.
2. Choose the **Candidate version** (a draft or a retired version) and the **Repetitions**: 1, 3
   or 5.
3. Look at the **Model calls** before you start: test cases × repetitions × versions compared. When
   there is no active version, only the candidate runs and nothing is compared.
4. Select **Start battery**.

**These calls cost money**: the provider of the model charges each one.

The list shows the state of each battery (**Waiting**, **Running**, **Completed** or **Failed**) and
updates itself while one is not finished. On a completed battery, **View results** shows:

- Per field, the hits of the candidate and of the active version. **Worse** marks the fields that
  lose more cases than the threshold; **Unstable**, those whose result changes between repetitions.
- Per version, the tokens, the median duration and the errors.
- The test cases that differ, with the expected value and the answers of both versions.
- The cases with errors, which count neither as hits nor as misses.

The result is **Passed** when at least one case was compared, there are no errors and no field gets
worse than the threshold.

## Review the corrections

<!-- process: review-agent-corrections -->

When a person accepts the result of a run after changing a value, each difference appears in the
**Corrections** tab, grouped by run, with the field, what was **Answered** and what was
**Accepted**.

1. On each difference, select **Agent error** if the agent was wrong, or **Discard** if the change
   is not its fault.
2. When none is pending and there is at least one agent error, a test case is created from the run,
   and the screen tells you. Some runs cannot become a test case because their input is not kept.

You can change a classification while the run has not created its test case. Turn on **Show reviewed
runs** to see those already classified.

## Use and monthly limit

The **Use** tab shows what was consumed in the current calendar month against the limit and, for the
period you choose, the calls, errors, durations and tokens of each version.

When the agent reaches its **Monthly token limit**, the new work that the application asks of it is
refused until the next month or until you raise the limit. Batteries do not count for the limit and
are not stopped by it, so watch their cost separately.
