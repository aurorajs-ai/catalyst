---
route: /tools/assistant-usage
---

# Usage

This screen shows the tokens each account has spent on the help assistant, month by month. It serves to watch the cost of the assistant and to check whether an account is close to its limit. It is a read-only screen.

## View the usage

Open **Usage** in the **Assistant** section of the **Tools** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows one row per account and month, with its **Row ID**, the **Account**, the **Period**, the **Input tokens** and the **Output tokens**. When no usage is recorded, it shows "No usage recorded."

| Column | What it counts |
| --- | --- |
| **Account** | The username of the account that spent the tokens. It shows the name the account had at its last question of the month, so it updates if the account is renamed and asks again. It stays visible even if the account is deleted. If the row does not store the name, the cell is empty; the row of the current month receives it at the next question of the account. |
| **Period** | The calendar month, written as year and month (for example, `2026-10`). Each month starts with the counter at zero. |
| **Input tokens** | What the assistant read to answer: the question, the context and the text of the manual. |
| **Output tokens** | What the assistant wrote in its answers. |

Keep in mind:

- Every question to the assistant consumes tokens and is recorded, including when the assistant turns it down as out of scope.
- If an account has reached its monthly limit, or the platform's global cap has been reached, the assistant refuses the question without consuming anything.
- On this screen you do not create, edit or delete rows: the assistant records them itself.

The limit of each account is set by the [usage policies](/manual/tools.assistant-usage-policy).
