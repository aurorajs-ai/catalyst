---
route: /tools/assistant-conversation
---

# Conversations

This screen stores every question asked to the help assistant, with its answer and the signals that let you judge whether the answer helped. The people who maintain the manual use it to find what the manual does not explain well. Turns are read-only: from one you can only create a test case.

## View the conversations

To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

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
| **Model** | The artificial intelligence model that wrote the answer. Turns stored before this column existed show it empty. |
| **Agent version** | The version of the assistant [agent](/manual/tools.agent) that answered. Turns stored before this column existed show it empty. |
| **Hosting** | Where that model runs: **Hosted** (a provider on the internet) or **Self-hosted** (a server of your organization). It is empty if the model is not in the model table. |
| **Estimated cost** | An estimate of what the turn cost, computed from its tokens and the per-million-token prices of the model table, in the currency of those prices. A model priced at 0 in the table costs 0. It is empty if the model is not in the table. |
| **Offered actions** | The guided actions the answer proposed to the user. |
| **Opened action** | The action the user opened, if any. |
| **Tour completed** | Whether the user finished the guided tour of that action. |
| **Feedback** | What the user thought of the answer: **Useful** or **Not useful**. It is empty until the user rates it. |
| **Feedback reason** | Why it was not useful: **Missing information**, **Incorrect** or **Unclear**. |

To find what is missing in the manual, filter by **Coverage** equal to **Not found** or **Partial**, or by **Feedback** equal to **Not useful**.

To compare models, filter by **Model** and look at its **Feedback** and its **Estimated cost**. The model table is the key `tools.assistant.models` in [Key-values](/manual/tools.key-value): for each model it keeps its hosting and its input and output prices per million tokens. If you add a model or change a price, new turns use it; earlier turns keep what was computed when they were stored.

## Create a test case from a turn

A test case makes the batteries of the assistant [agent](/manual/tools.agent) ask a real question again. The action is shown only if you have permission to read conversations and to load test cases.

1. In the menu of the turn's row, choose **Create test case**.
2. Type the **Name** of the case.
3. Check the **Question**: it comes with that of the turn. Remove names and other personal data before you save.
4. Type the **Screen route** the question is asked from, such as `/tools/key-value`.
5. Choose the **Expected coverage**.
6. Check the **Expected sections**: those the answer cited are there. Remove the ones you do not expect and add others by choosing **Chapter** and **Section**.
7. Select **Create test case**.

The answer and the account of the turn are not copied.

Keep in mind:

- The question and the answer may contain personal or business data typed by the user. Handle them with the care they deserve. Only people with a specific permission to read conversations can open this screen.
- Turns are deleted permanently after the configured number of retention days and can no longer be recovered. You adjust that number in [Key-values](/manual/tools.key-value).
- On this screen you do not create, edit or delete rows: the assistant records them from what users do.
