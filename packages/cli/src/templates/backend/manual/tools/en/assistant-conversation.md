---
route: /tools/assistant-conversation
---

# Conversations

This screen stores every question asked to the help assistant, with its answer and the signals that let you judge whether the answer helped. The people who maintain the manual use it to find what the manual does not explain well. It is a read-only screen.

## View the conversations

Open **Conversations** in the **Assistant** section of the **Tools** menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows one row per question (a turn of the conversation). When there is no data, it shows "No conversations stored."

| Column | What it shows |
| --- | --- |
| **Row ID** | The order number of the turn. |
| **Account** | The username of the account that asked the question. Each turn keeps the name the account had when it asked: if the account is renamed later, earlier turns do not change. If a turn does not store the name, the cell is empty. |
| **Language** | The language in which the question was asked. |
| **Question** | The text the user typed. |
| **Answer** | The text the assistant answered with. |
| **Coverage** | How well the manual covered the question: **Answered**, **Partial** or **Not found**. |
| **Sent sections** | The manual sections handed to the assistant to answer. |
| **Cited sections** | The manual sections the answer relied on. |
| **Input tokens** and **Output tokens** | What the turn cost (see [Usage](/manual/tools.assistant-usage)). |
| **Offered actions** | The guided actions the answer proposed to the user. |
| **Opened action** | The action the user opened, if any. |
| **Tour completed** | Whether the user finished the guided tour of that action. |
| **Feedback** | What the user thought of the answer: **Useful** or **Not useful**. It is empty until the user rates it. |
| **Feedback reason** | Why it was not useful: **Missing information**, **Incorrect** or **Unclear**. |

To find what is missing in the manual, filter by **Coverage** equal to **Not found** or **Partial**, or by **Feedback** equal to **Not useful**.

Keep in mind:

- The question and the answer may contain personal or business data typed by the user. Handle them with the care they deserve. Only people with a specific permission to read conversations can open this screen.
- Turns are deleted permanently after the configured number of retention days and can no longer be recovered. You adjust that number in [Key-values](/manual/tools.key-value).
- On this screen you do not create, edit or delete rows: the assistant records them from what users do.
