# Tasks

## 1. Snapshots and rule change

- [x] 1.1 Capture the provider requests of the current step 1, step 2 (with and without review) and
      assistant (text and voice) as test snapshots; verify the snapshot tests pass against the
      current code
- [x] 1.2 Derogate HR-ACL-001 and create its replacement that admits ajv, with the same `detect`
      pattern, and update the files that cite it; verify `pnpm hr:generate && pnpm hr:validate`
      passes
- [x] 1.3 Add `ajv` and `yaml` to the backend; verify `pnpm test:peer-singleton` passes

## 2. The `.agent` file and its generator

- [x] 2.1 Write failing CLI tests for the file validation: missing major, unknown comparator,
      unknown template field, invalid shape; verify they fail for the expected reason
- [x] 2.2 Implement the parser, the validation and the shape hash; verify the tests of 2.1 pass
- [x] 2.3 Write failing tests for `catalyst generate back agent`: types, JSON Schema, definition,
      `.origin` file and nothing written on error; verify they fail
- [x] 2.4 Implement the command and its `.eta` template; verify the tests of 2.3 pass and the output
      compiles
- [x] 2.5 Document the format in the `catalyst-cli` skill; verify the documented example generates
      without errors

## 3. Data model

- [x] 3.1 Declare the nine modules of design D1 in `blueprint/tools/` with the `catalyst-schema`
      skill, with their excluded operations; verify each module generates and the backend compiles
- [x] 3.2 Add the partial unique index and the foreign keys of design D1, and create the Drizzle
      migration; verify it applies to an empty and to an existing database
- [x] 3.3 Declare the permissions (read, edit draft, edit limit, activate, delete, export, import,
      run battery, review corrections, read runs) with empty `roleIds`; verify the seed test passes
- [x] 3.4 Update the `CONTEXT.md` of `tools` with the modules, naming no consumer; verify it covers
      every new module

## 4. Loader and versions

- [x] 4.1 Write failing tests for the loader: new major, same shape, changed shape, edited content
      and two instances at once; verify they fail
- [x] 4.2 Implement the registrar port and the loader with its advisory lock; verify the tests of
      4.1 pass
- [x] 4.3 Write failing acceptance tests for draft creation, immutability, activation, reason,
      rollback, unavailable provider, deletion and concurrent activation; verify they fail
- [x] 4.4 Implement the version operations and the activation record; verify the tests of 4.3 pass
- [x] 4.5 Write failing tests for export and import: round trip, existing version, unknown agent,
      different shape, oversized file; verify they fail
- [x] 4.6 Implement export and import; verify the tests of 4.5 pass

## 5. Execution

- [x] 5.1 Write failing tests for the template: lists, conditions, literal template syntax in a
      value, rejected partials and unknown fields; verify they fail
- [x] 5.2 Implement the closed Handlebars renderer and the shared field check; verify the tests of
      5.1 pass
- [x] 5.3 Write failing tests for the runner: active and pinned version, answer validation, not
      stored fields, failed answers with tokens, streaming, deferred collection and `eraseRuns`
      inside a transaction; verify they fail
- [x] 5.4 Implement the runner, the `@bridges/tools/agent` ports and the run record; verify the
      tests of 5.3 pass
- [x] 5.5 Write failing contract tests that both provider adapters must pass, with unsupported
      inputs and missing configuration; verify they fail
- [x] 5.6 Implement the `anthropic` and `openai-compatible` adapters and the list in
      `@config/tools-agent/`; verify the tests of 5.5 pass
- [x] 5.7 Write failing tests for the agent state: missing and rejected credential, unusable model,
      provider without answer, retirement date, boot not delayed, new check on request and changes
      after a run; verify they fail
- [x] 5.8 Implement the check of both adapters and the state of the agent; verify the tests of 5.7
      pass
- [x] 5.9 Write failing acceptance tests and implement the use figures per version and period,
      without batteries and without the wait of deferred runs; verify the tests pass
- [x] 5.10 Write failing tests and implement the monthly limit: no limit, reached, raised, new
      month, deferred answer, erased runs and batteries left out; verify the tests pass
- [x] 5.11 Declare the new bridges in `blueprint/packages/tools.yaml` and ship `.agent` files in the
      packager; verify `pnpm test:packager` passes

## 6. Corrections and battery

- [x] 6.1 Write failing tests for every comparator, keyed and positional lists and partial final
      values; verify they fail
- [x] 6.2 Implement the comparators as pure functions; verify the tests of 6.1 pass
- [x] 6.3 Write failing tests for final values, classification and case creation, including
      discarded fields and repeated final values; verify they fail
- [x] 6.4 Implement `recordFinal`, the review operation and the case creation; verify the tests of
      6.3 pass
- [x] 6.5 Write failing tests for the battery: one preparation per case, two versions, repetitions
      by majority, unstable fields, threshold, case error, no active version and no `agent-run`
      rows; verify they fail
- [x] 6.6 Implement the battery execution, its results, `createCase` and the load of hand-written cases;
      verify the tests of 6.5 pass

## 7. Invoice agents

- [x] 7.1 Write `invoice-step-one`, `invoice-fields` and `invoice-review` and generate them; verify
      version `1.0` of each one equals the snapshots of 1.1
- [x] 7.2 Write failing tests for the portal adapters: agent choice, encrypted fields read by step 1,
      stored only encrypted and not asked by step 2, batch mode, unknown reference, missing credential, reached limit in both steps and readings;
      verify they fail
- [x] 7.3 Implement the adapters over the runner and remove the Anthropic code of the portal,
      keeping the `@rule` citations of the moved behavior (BR-BPP-PURCHASE-INVOICE-HEADER-069, -080,
      BR-BPP-SUPPLIER-DOCUMENT-031); verify the tests of 7.2 and the portal suite pass
- [x] 7.4 Write failing tests for the final values at `APPROVED` and for the deletion of an invoice
      with runs and cases; verify they fail
- [x] 7.5 Implement both, citing BR-BPP-PURCHASE-INVOICE-HEADER-090 in the deletion; verify the
      tests of 7.4 pass
- [x] 7.6 Write the migration of the two portal model keys and remove them from the seed; verify it
      on a database with a changed model, with the seeded model and without the keys
- [x] 7.7 Update the `CONTEXT.md` of the portal; verify it names no removed key

## 8. Assistant agent

- [x] 8.1 Write `assistant` with its not stored fields and generate it; verify version `1.0` equals
      the text and voice snapshots of 1.1
- [x] 8.2 Write failing tests for the assistant over the runner: streaming, usage of a failed
      answer, no conversation text in a run, the message of a reached agent limit and the version in
      the turn; verify they fail
- [x] 8.3 Implement the adapter and the version field of the turn, keeping the citation of
      BR-TOOLS-ASSISTANT-USAGE-006; verify the tests of 8.2 and the assistant suites pass
- [x] 8.4 Register the input preparation and convert the contract questions into loadable cases;
      verify the battery runs them with a fake provider
- [x] 8.5 Adapt `test/assistant-contract` to the runner and update its README; verify the suite runs
      with the local adapter or its key
- [x] 8.6 Write failing tests and implement the action of the conversations module that creates a
      case from a turn, with both permissions and no account or answer in the case, citing
      BR-TOOLS-ASSISTANT-CONVERSATION-001; verify the tests pass
- [x] 8.7 Write failing tests and remove the global cap from the quota, its error code, the voice
      code and the translations, with the agent limit in its place and the `@rule` citations of the
      replacements of BR-TOOLS-ASSISTANT-USAGE-001 and BR-TOOLS-ASSISTANT-USAGE-POLICY-001; verify a
      search for `monthlyTokenCap` and `GLOBAL_CAP` finds only the migration
- [x] 8.8 Write the migration of `tools.assistant.model` and `tools.assistant.monthlyTokenCap` and
      remove both keys from the seed; verify the three cases of 7.6 and a null cap
- [x] 8.9 Update the module descriptions, the `catalyst-tools` skill and the manual chapters that
      name the global cap; verify none of them names it

## 9. Screens and manual

- [x] 9.1 Generate the agent list and detail, and add the state, its message and the button that
      checks it again; verify both open with the read permission only
- [x] 9.2 Write failing component tests and implement the version editor with activation, reason,
      rollback, export and import; verify the tests pass
- [x] 9.3 Write failing component tests and implement the battery start (repetitions and number of
      calls) and its comparison with the cases that differ; verify the tests pass
- [x] 9.4 Write failing component tests and implement the correction review; verify the tests pass
- [x] 9.5 Write failing component tests and implement the dialog that creates a case from a
      conversation turn; verify the tests pass
- [x] 9.6 Add the two processes, the guided actions and the manual chapters in Spanish and English;
      verify `pnpm processes:validate` and `pnpm manual:compile` pass
- [x] 9.7 Write failing component tests and implement the use panel in the agent detail, with the
      monthly limit and its consumption; verify the tests pass
- [x] 9.8 Check the screens in the running application in light and dark themes; verify with
      screenshots

## 10. Skill

- [x] 10.1 Create `catalyst-agent` with the content of design D12 and point to it from
      `catalyst-tools`; verify a fresh session writes a valid `.agent` file with it
- [x] 10.2 Regenerate the skill registry and the skills index; verify both list the skill

## 11. Integration checks

- [x] 11.1 Read a real invoice of each type and ask the assistant in the worktree application;
      verify the readings, the runs and the versions. Result (2026-12-23, real Anthropic API,
      disposable database, through the public API): three real invoices, one clean and two
      doubtful; `invoice-step-one` ran with versions 1.0 and 1.1, `invoice-fields` once,
      `invoice-review` twice and `assistant` once; the seven runs completed and every stored
      reading names its run, version and model; the assistant answered with one citation
- [x] 11.2 Regenerate the packager mirror as the last write; verify a second run changes nothing and
      `pnpm test:packager` and `pnpm cli:test` pass
- [x] 11.3 SPEC CONFORMITY in fresh context with a read-only verifier: classify every requirement
      and scenario with evidence; verify none is partial or missing
- [x] 11.4 Security review in fresh context (`/security-review`): permissions, import, templates,
      credentials and customer data; verify confirmed findings are fixed
      Result: no High. Fixed: the erasure of loaded cases and of any form of the uuid. Not changed
      (Low): a case can name any document, documented in `blueprint/tools/CONTEXT.md`; the nesting
      of `each` in a draft has no limit
- [x] 11.5 FINAL verification in fresh context: `judgment-day` with two blind judges and
      `/code-review high`, because the change touches `packages/`; verify every confirmed finding is
      fixed

## Workflow follow-up

- Archive the change after the review.
- Run `/business-rules:promote` and record the rule ids in the Backlog task.
- Document the change with `catalyst-docs-from-spec` and record the pull request in the Backlog
  task.
