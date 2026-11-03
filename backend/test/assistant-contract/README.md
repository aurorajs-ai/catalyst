# Assistant contract suite (`backend/test/assistant-contract/`)

Real questions sent to the real model, against the real compiled manual, to measure where the
help-center assistant fails (change `add-help-center-assistant`, design D13). It needs
`ANTHROPIC_API_KEY`, it spends money, and it never runs in CI: `vitest.config.contract.ts` is only
reachable through `pnpm test:assistant-contract`, and the default configs only collect the helpers'
`*.spec.ts`, never a `*.contract-spec.ts`. Without the key the suite skips.

## What belongs here

- `*.contract-spec.ts`: a spec that calls the real provider.
- `questions.<lang>.json`: the questions, as data (an in-scope one carries its `answerSnippet`). A
  new chapter or language adds rows, not code. Each may carry a `route`: the path of the screen the
  user asks from (`/tools/key-value`, `/iam/account`). The chat always sends it to `manualSearch`, so
  the harness passes it through the production `ManualSearchHandler` and the sections of that screen
  rank first; without it the order is plain relevance. Give every question the route of the screen
  it would be asked from, out-of-scope ones included.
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
```

| Variable              | Default            | Meaning                                                       |
| --------------------- | ------------------ | ------------------------------------------------------------- |
| `ANTHROPIC_API_KEY`   | none (suite skips) | Key of the provider.                                          |
| `CONTRACT_MODEL`      | `claude-haiku-5-5` | Model id, as `tools.assistant.model` would hold it.           |
| `CONTRACT_LANG`       | `es`               | Language of the manual and of `questions.<lang>.json`.        |
| `CONTRACT_CANDIDATES` | `5`                | Sections sent per question in the main run and the ablation.  |
| `CONTRACT_COMPARE`    | `3,10`             | Candidate counts of the comparison.                           |
| `CONTRACT_ABLATE`     | off                | `1` runs the ablation: one full run per instruction (costly). |

Each run also writes `results/assistant-contract-<timestamp>.json` (git-ignored).

The suite builds the request with the production builder and parser
(`toolsAnthropicBuildAssistantRequest`, `toolsAnthropicParseAssistantAnswer`) and sends it through
the SDK. It does not boot the app, so key-value, quota and the database are not exercised. The
candidates are the first hits of the manual's own search engine (`ManualOramaSearchEngine`). The
principal is assumed to hold every permission.

## What it reports

1. **Main run.** Per question: expected coverage (`ANSWERED` for in-scope, `NOT_FOUND` for
   out-of-scope), expected cited sections and expected action ids. The test fails listing every
   question that missed, and the report shows failures by layer.
2. **Retrieval, apart.** `retrieval` is the share of questions whose expected sections were among
   the sections sent. It is computed before looking at the answer, so retrieval and generation fail
   separately.
3. **Candidate comparison.** The same questions with 3 and 10 sections: accuracy against average
   input tokens.
4. **Ablation** (`CONTRACT_ABLATE=1`). The system prompt is split into its instruction lines, and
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

| Signal                                                   | Meaning                                        | Fix                                                               |
| -------------------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------- |
| `falseRefusals` > 0 with the section sent                | The harness is too strict and refuses in-scope | Loosen the `NOT_FOUND` rule in the system prompt; check the model |
| `falseAnswers` > 0                                       | The harness is too lax on out-of-scope         | Tighten the system prompt                                         |
| 10 candidates cost more input tokens, same accuracy as 3 | Too many sections                              | Lower the number of sections sent                                 |
| An ablation variant is `surplus`                         | That instruction costs tokens for nothing      | Remove the instruction                                            |

## Weak signals today

The battery has 40 questions (30 in scope, 10 out of scope) against a manual of 71 chapters and 372
sections. The questions cover the three kinds of question of the retrieval design (D16):

- A common action of a concrete screen (`create-steps`, `create-register`, `list-*`, `delete-*`):
  the screen section and the common section (`general.02-listados` / `general.03-formularios`) where
  the steps live are expected. The common sections reach the model through the one-hop expansion of
  the links, not through the search, so the retrieval check measures that expansion.
- A field or action of one screen (`create-*`, `edit-*`, `screen-*`).
- A process across screens (`process-grant-access`: the process section of `iam.account` and the
  `iam.role`, `iam.tenant` and `iam.account` sections it links).

Measured offline (real `ManualOramaSearchEngine` and `ManualCatalogSectionReader`, 5 candidates, all
permissions) on the compiled manual: of the 30 in-scope questions, 23 reach every expected section
without `route` and 29 with it. Questions are written the way a user writes them, never reworded to
make the search find them.

Write a question the way a user in the app would, and expect the common section only when the
answer's steps live there. Check `answerSnippet` against the compiled text after every chapter
change: a screen section links to the common ones instead of repeating them.

Weak signals:

- `process-new-user` («¿Cómo creo una cuenta de usuario nueva?», from `/iam/account`) misses
  `iam.account.dar-acceso-a-una-persona-a-la-aplicacion`: the search finds «Crear una cuenta» but
  not the process section, and a lexical search cannot bridge the two. The expectation stays: a
  correct answer needs the process.
- Every question carries the route of the screen it is about, so the contract measures the best case
  (the user asks from the right screen). Form questions carry the form route
  (`/tools/key-value/new`, `/tools/key-value/edit/1`), which ranks as its screen. A question asked
  from another screen ranks by relevance only.
- Only `create-key-value` is declared (`tools.key-value`), and it is attached to every section of
  that chapter. The action check proves little beyond that one chapter.
- The ablation runs on a small sample: do not remove an instruction on this evidence alone.
