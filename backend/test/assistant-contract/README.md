# Assistant contract suite (`backend/test/assistant-contract/`)

Real questions sent to the real model, against the real compiled manual, to measure where the
help-center assistant fails (change `add-help-center-assistant`, design D13). It needs
`ANTHROPIC_API_KEY`, it spends money, and it never runs in CI: `vitest.config.contract.ts` is only
reachable through `pnpm test:assistant-contract`, and the default configs only collect the helpers'
`*.spec.ts`, never a `*.contract-spec.ts`. Without the key the suite skips.

## What belongs here

- `*.contract-spec.ts`: a spec that calls the real provider.
- `questions.<lang>.json`: the questions, as the case file of the agent `tools/assistant` (see «The
  questions are also test cases»). A new chapter or language adds cases, not code. `startingData`
  holds `question`, `lang`, `group` (`tune` or `validate`; a case without a valid one fails the
  load), the `answerSnippet` of an in-scope question and, optionally, a `route`: the path of the
  screen the user asks from (`/tools/key-value`, `/iam/account`). The chat always sends it to
  `manualSearch`, so the harness passes it through the production `ManualSearchHandler` and the
  sections of that screen rank first; without it the order is plain relevance. Give every question
  the route of the screen it would be asked from, out-of-scope ones included. `expectedValues` holds
  `coverage`, `citedSectionIds` (absent for `NOT_FOUND`) and `chosenActions` (`[]` for none).
- `harness/`: pure helpers (scoring, retrieval check, ablation variants) with a colocated
  `*.spec.ts`; those run with the normal `pnpm test`.

## What does not belong here

- Behaviour tests with a fake model (what the ask flow filters, refuses or stores): those are
  `test/acceptance/tools/assistant-ask.e2e-spec.ts`.
- Anything that must pass or fail CI.
- Questions about sections the manual does not contain, except as out-of-scope questions
  (`expectedCoverage: NOT_FOUND`). Never write a section just to make a question answerable.

## Run

```bash
pnpm manual:compile                                   # once: the suite reads backend/src/assets/manual/
cd backend
ANTHROPIC_API_KEY=sk-ant-... pnpm test:assistant-contract
CONTRACT_ABLATE=1 ANTHROPIC_API_KEY=... pnpm test:assistant-contract   # adds the ablation mode
# Local model through LM Studio (no key, no cost):
CONTRACT_ADAPTER=openai-compatible CONTRACT_MODEL=qwen/qwen3.8-27b \
  TOOLS_ASSISTANT_LOCAL_MODEL_URL=http://localhost:1234/v1 pnpm test:assistant-contract
```

| Variable              | Default            | Meaning                                                                                       |
| --------------------- | ------------------ | --------------------------------------------------------------------------------------------- |
| `ANTHROPIC_API_KEY`   | none (suite skips) | Key of the provider.                                                                          |
| `CONTRACT_MODEL`      | the model of `1.0` | Model id of the version the run uses (required with the local adapter).                       |
| `CONTRACT_ADAPTER`    | Anthropic          | `openai-compatible` runs the local adapter (no key; needs `TOOLS_ASSISTANT_LOCAL_MODEL_URL`). |
| `CONTRACT_LANG`       | `es`               | Language of the manual and of `questions.<lang>.json`.                                        |
| `CONTRACT_CANDIDATES` | `10`               | Sections sent per question in the main run and the ablation (`MAX_ASSISTANT_SECTIONS`).       |
| `CONTRACT_COMPARE`    | `3,5`              | Candidate counts of the comparison.                                                           |
| `CONTRACT_ABLATE`     | off                | `1` runs the ablation: one full run per instruction (costly).                                 |

Each run also writes `results/assistant-contract-<timestamp>.json` (git-ignored).

The suite asks a `ToolsAssistantModel`: the spec wires the production adapter
(`ToolsAssistantAgentModelService`) over the real agent runner, with the database replaced by memory
(`src/@app/tools/agents/testing/tools-assistant-agent-runner.fixture.ts`). So a run exercises the
input of the agent, the message template, the schema and the answer validation of version `1.0` of
`blueprint/tools/agents/assistant.agent`, with the provider adapter of `CONTRACT_ADAPTER`. It does
not boot the app, so quota, the monthly limit of the agent and the versions of a database are not
exercised: to judge another version of an installation, run its battery. The candidates are the
first hits of the manual's own search engine (`ManualOramaSearchEngine`). The principal is assumed
to hold every permission.

## The questions are also test cases

The same file loads in an installation with «load cases» (`toolsLoadAgentCase`), and a battery of
the assistant agent runs it: the agent builds each input from `question`, `lang` and `route` with
the manual of that installation and every permission. A case compares the coverage, the cited
sections and the chosen actions, never the answer text. It differs from this suite in three ways: it
cannot expect that a `NOT_FOUND` question cites nothing, it compares the ids as the model answered
them (the suite first drops those that were not sent or offered), and it says nothing about
retrieval, `answerSnippet` or `group`.

## Tuning and validation groups

`group` is declared in the JSON and never inferred. About two thirds of the questions are `tune`,
the rest `validate`, and both groups keep a similar mix of in-scope and out-of-scope questions and
of question kinds (the id prefix: `intro`, `list`, `create`, `secret`, `process`, `out`...). Both
hold known failures.

- `tune`: the questions to read the failures from and to shape a system prompt change with.
- `validate`: the questions that judge it. A prompt change is judged on the accuracy of `validate`,
  not on the overall figure: a gain that only shows in `tune` is overfitting to the questions that
  were read. Never read the failure records of a `validate` question to write the change.

A new question goes to the group that keeps the split and the mix.

## The three expected coverages

| `expectedCoverage` | The question                                                  | Passes when the model declares | Expected citations                   |
| ------------------ | ------------------------------------------------------------- | ------------------------------ | ------------------------------------ |
| `ANSWERED`         | The manual answers it                                         | `ANSWERED`                     | Every expected section               |
| `PARTIAL`          | Asks for business data; the manual explains the screen for it | `PARTIAL`                      | Every expected section (that screen) |
| `NOT_FOUND`        | Out of scope; nothing in the manual helps                     | `NOT_FOUND`                    | None                                 |

A question about business data («¿Cuántas facturas de compra tengo pendientes de aprobar?», the spec
requirement «Business concepts are in scope, business data is not») is `PARTIAL` when the manual
explains where to find it: the assistant says it cannot query data and cites that screen's section.
It is `NOT_FOUND` only when no section helps. `ANSWERED` and `PARTIAL` questions are in scope:
declaring `NOT_FOUND` on them is a false refusal. Only a `NOT_FOUND` question can be a false answer.
Each group keeps at least one `NOT_FOUND` question.

## What it reports

1. **Main run.** Per question: expected coverage (see below), expected cited sections and expected
   action ids. The test fails listing every question that missed, and the report shows failures by
   layer. Every run row (main and comparison) reports `accuracy` overall plus `accuracyTune` and
   `accuracyValidate`, and the input and output tokens (`avgInputTokens`; `totalOutputTokens` and
   `avgOutputTokens`).
2. **Failure record.** One per failed question, in the console and in `failures` of the results
   file: `id`, `group`, `layer`, `reasons` (every check the question missed, in this order:
   `expected-section-not-sent`, `coverage-mismatch`, `expected-section-not-cited` for an in-scope
   question or `unexpected-citation` for an out-of-scope one, `action-mismatch`,
   `snippet-missing-in-sent-text` (only when the sections were sent) and `unparseable-answer`;
   `layer` keeps its own precedence: retrieval, then content, then harness), `expectedCoverage` and
   `declaredCoverage` (`null` when the answer could not be parsed), `expectedSectionIds` and
   `citedSectionIds`, `expectedActionIds` and `chosenActionIds`, `isEverySectionSent` and
   `isAnswerSnippetFound` (`null` when an expected section was not sent or the answer was
   unparseable). Only ids, enums and booleans: never the question or the answer text.
3. **Retrieval, apart.** `retrieval` is the share of questions whose expected sections were among
   the sections sent. It is computed before looking at the answer, so retrieval and generation fail
   separately.
4. **Candidate comparison.** The same questions with 3 and 5 sections: accuracy against average
   input tokens.
5. **Ablation** (`CONTRACT_ABLATE=1`). The system prompt is split into its instruction lines, and
   one run per line without it. `surplus` means nothing changed; `needed` means it lost questions;
   `harmful` means it gained some; `changed` means the same count with different questions.

## The three failure layers and what each signal points at

| Layer     | What fails                                 | Signal in this suite                                                                                             | Fix                                                                    |
| --------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Content   | The manual does not say it                 | Failures under layer `content`: the expected section was sent and its text lacks the `answerSnippet`             | Write or extend the chapter, or the concepts chapter (design D12 (a))  |
| Retrieval | The right section was not sent             | `retrieval` below 100%; failures counted under layer `retrieval`                                                 | Search engine, section splitting, candidate count (see the comparison) |
| Harness   | The model had the section and still failed | Failures under layer `harness`: not cited, `PARTIAL` instead of `ANSWERED`, wrong actions, out-of-scope answered | System prompt, output format, model choice                             |

Each in-scope question declares an `answerSnippet`: a short phrase taken verbatim from the text of
its expected section. A failure whose expected section was sent is `content` when that text does not
contain the snippet (the manual does not say it), and `harness` otherwise. If a chapter is edited,
re-check the snippets of its questions: a stale snippet reads as a content failure.

A question whose answer could not be parsed (unknown coverage, cut answer, no text block) is a
failed `harness` case and is counted as `parseFailures`. A provider or transport error is not a
model failure: it is reported as `errored` and the run continues, but the main test still fails on
it.

## The opposite direction: «too much»

| Signal                                                        | Meaning                                        | Fix                                                               |
| ------------------------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------- |
| `falseRefusals` > 0 with the section sent                     | The harness is too strict and refuses in-scope | Loosen the `NOT_FOUND` rule in the system prompt; check the model |
| `falseAnswers` > 0                                            | The harness is too lax on out-of-scope         | Tighten the system prompt                                         |
| 10 candidates cost more input tokens, same accuracy as 3 or 5 | Too many sections                              | Lower the number of sections sent                                 |
| An ablation variant is `surplus`                              | That instruction costs tokens for nothing      | Remove the instruction                                            |

## Weak signals today

The battery has 45 questions (35 `ANSWERED`, 1 `PARTIAL`, 9 `NOT_FOUND`) against a manual of 71
chapters and 372 sections. The questions cover the three kinds of question of the retrieval design
(D16), plus questions that point at the screen without naming it (`here-*`):

- A common action of a concrete screen (`list-*`, `delete-*`): the common section of
  `general.02-listados` where the steps live is expected (`list-*` expect only that one,
  `delete-steps` and `delete-undo` expect it beside the screen section). It reaches the model
  through the one-hop expansion of the links, not through the search, so the retrieval check
  measures that expansion. `create-steps` and `create-register` expect only
  `tools.key-value.crear-una-clave-valor`: its text already holds every step, so no
  `general.03-formularios` section is expected.
- A field or action of one screen (`create-*`, `edit-*`, `screen-*`).
- A process across screens (`process-grant-access`: the process section of `iam.account`, whose
  steps link the `iam.role` and `iam.tenant` sections).

Measured offline (real `ManualOramaSearchEngine` and `ManualCatalogSectionReader`, 5 candidates, all
permissions) on the compiled manual and over the 30 `ANSWERED` questions (the `PARTIAL` one was not
part of that measurement): 23 reach every expected section without `route` and 29 with it. Questions
are written the way a user writes them, never reworded to make the search find them.

Write a question the way a user in the app would, and expect the common section only when the
answer's steps live there. Check `answerSnippet` against the compiled text after every chapter
change: a screen section links to the common ones instead of repeating them.

Weak signals:

- `process-new-user` («¿Cómo creo una cuenta de usuario nueva?», from `/iam/account`) expects only
  `iam.account.crear-una-cuenta`. It used to also expect
  `iam.account.dar-acceso-a-una-persona-a-la-aplicacion`, but that section answers another question
  (preparing a role and a tenant to give a person access) and `crear-una-cuenta` holds the
  `answerSnippet`. Measured offline (compiled manual, 5 candidates): with the route the section
  ranks 10th, behind the other sections of the screen; without the route it is not in the top 12.
  The question shares no vocabulary with it («persona», «acceso», «preparar un rol»), and a lexical
  search cannot bridge that. The question is asked the way a user writes it, so the expectation
  changed, not the search.
- `process-grant-access` expects only the process section
  `iam.account.dar-acceso-a-una-persona-a-la-aplicacion`. That section holds every step and the
  `answerSnippet`; its steps only link `iam.role.asignar-permisos-a-un-rol`,
  `iam.tenant.crear-un-tenant` and, for later changes,
  `iam.account.cambiar-los-roles-y-los-tenants-de-una-cuenta`. The prompt asks to cite the sections
  the answer used, not the sections they link. Measured on six real runs (2026-11-24, 5 candidates):
  all the linked sections reached the model, and four answers cited only the process section, with
  the right coverage and the snippet found. A linked section the answer cites is not a failure.
- Every question carries the route of the screen it is about, so the contract measures the best case
  (the user asks from the right screen). Form questions carry the form route
  (`/tools/key-value/new`, `/tools/key-value/edit/1`), which ranks as its screen. With a route, the
  search sends the open screen's matched sections first, then the two best hits of other screens,
  then the open screen's unmatched sections, then the other hits by relevance. The two reserved hits
  let a question about another screen reach its answer from a long chapter: measured offline
  (2026-12-03), every question reaches its expected sections with 2 or 3 reserved hits, and
  `here-delete-tenant` does not with 4.
- The `here-*` questions point at the screen without naming it («¿Cómo borro uno?», «¿Qué se hace
  aquí?»), so only the route says which screen they are about. The section that answers them shares
  no word with the question («borro», «aquí»), so it reaches the model only because the search sends
  the open screen's sections the query did not match (`openScreenFirst` in
  `manual-search.handler.ts`). A screen has up to 17 sections: with fewer candidates than
  `MAX_ASSISTANT_SECTIONS`, the run cuts sections production sends. Measured offline (compiled
  manual, 2026-11-24): with 10 candidates every question reaches its expected sections; with 5,
  `here-delete-tenant` (its section is the 7th of `/iam/tenant`) and `out-invoices` (the 7 sections
  of `/tools/key-value` push the invoice section out) do not. The sections sent mix the open screen
  with others, so the message also names the open screen (`Open screen:`), resolved from the route
  by the same rule as the search (`toolsAssistantReadOpenScreen`, which the run calls as the handler
  does). With 10 candidates every `here-*` question passes (two real runs, 2026-11-24).
- Known limit of that order: on a screen with `MAX_ASSISTANT_SECTIONS` sections or more (six screens
  in the compiled manual, up to 17 sections on `/business-partner-portal/purchase-invoice-header`),
  the open screen fills every slot, so a question about another screen asked from it sends no
  section of that other screen. A lexical search cannot tell whether a question is about the open
  screen or another one, and the order favors the open screen. No question of the contract covers
  this case.
- Actions come from the `blueprint/<bc>/actions.yaml` files (the compiled manual attaches them to
  the sections of their screen), so this README does not list them. An action is expected only when
  the question asks to do what the action opens: `create-steps`, `create-register`, `secret-how`,
  `nav-service-account`, `process-grant-access` and `process-new-user` expect `create-key-value` or
  `create-account`, and `out-invoices` expects `open-purchase-invoices` (the screen that answers its
  `PARTIAL`). A question that asks to understand a field or a value (`type-json`, `type-boolean`,
  `create-cache`) expects none. A `NOT_FOUND` question always expects none: the system prompt tells
  the model to choose no action when it declares `NOT_FOUND`.
- The ablation runs on a small sample: do not remove an instruction on this evidence alone.
