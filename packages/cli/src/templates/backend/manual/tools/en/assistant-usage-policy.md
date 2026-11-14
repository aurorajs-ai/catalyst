---
route: /tools/assistant-usage-policy
---

# Usage policies

This screen sets how many tokens per month the help assistant may spend for the accounts of each role. Administrators who control the cost of the assistant use it.

## View the policies

Open **Usage policies** in the **Assistant** section of the **Tools** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each policy, its **Row ID**, the **Role** it applies to and its **Monthly token limit**. When nothing matches, it shows "No usage policies found."

## How the limit of an account is worked out

A token is the unit in which the assistant measures the text it processes; questions and answers both consume tokens.

- The policy of a role sets the tokens each account holding that role may spend, per calendar month.
- If an account has several roles with a policy, the highest limit applies.
- A role without a policy adds no limit. If none of the roles of an account has a policy, the account has no limit of its own and is only held back by the platform's global cap, which is configured in [Key-values](/manual/tools.key-value).
- When an account reaches its limit, the assistant refuses its questions until the next month. You can see what it has spent in [Usage](/manual/tools.assistant-usage).

## Create a policy

To open the form and save it, see [Forms](/manual/general.03-formularios). This screen opens the form in a dialog over the list. These are its fields:

1. Click **New Usage policy**.
2. Choose the **Role** it applies to. Search by name in the selector.
3. Type the **Monthly token limit**: a whole number, from 0 upwards. With **0**, accounts that hold only that role cannot use the assistant.
4. Click **Create**.

The policy appears in the list.

Keep in mind:

- A role has at most one policy. If one already exists for that role, the screen warns you and nothing is saved; edit the existing one.
- If a role is deleted, its policy disappears with it.

## Edit a policy

Open the three-dot menu of the row and choose **Edit**. To save the changes, see [Forms](/manual/general.03-formularios).

## Delete a policy

To delete a policy, see [Lists](/manual/general.02-listados). Roles left without a policy stop adding a limit to their accounts.
