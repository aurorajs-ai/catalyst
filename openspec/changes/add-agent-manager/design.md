# Design

## Context

See proposal.md for the motivation. The current state that shapes the design:

- Step 1, step 2 and the assistant each have a port and an Anthropic adapter. The assistant also has
  an OpenAI-compatible adapter. Prompts, effort and token limits are constants; the model is a
  key-value.
- Step 2 changes prompt, schema, effort and token limit when a doubt review is asked. The two
  schemas exist because the API rejected a larger one (BR-BPP-PURCHASE-INVOICE-HEADER-080).
- Step 2 has a batch mode. The assistant streams its answer for the voice channel.
- Answers are validated by hand-written type guards. ajv is only a root development dependency.
- `ToolsLoadProceduresService` is the precedent for loading declared content at boot.
- `business-partner-portal` is an optional package. `tools` is always installed with it.

Schema sizes without descriptions, measured on 2026-12-22 from the current code: step 1 2,567
characters; step 2 profile 753; step 2 review 3,175. The API accepted 3,175 in a live call (T-449)
and rejected 3,626 (T-420). The limit depends on the structure and not on the descriptions: the
provider documents that a change of a `description` does not change the compiled grammar. A person
can therefore edit descriptions in Aurora without moving an agent closer to the limit. No live call
was made for this design.

## Goals / Non-Goals

**Goals:**

- One execution path for every agent, whatever its provider or its consumer.
- Keep the current requests of the migrated agents unchanged in version `1.0`.
- Leave the core ready for agents born in Aurora without building them.

**Non-Goals:**

- Tool use, multi-step agents or agents that call agents.
- Automatic activation, traffic split between versions, or scheduled batteries.
- Retention of invoice agent runs. They live as long as their invoice.

## Decisions

### D1. Data model in `tools`

```
agent --< agent-major --< agent-version --< agent-run --< agent-correction
                |               |  \--< agent-activation        |
                |               \--< agent-battery-result       |
                \--< agent-case <-------------------------------+
                \--< agent-battery-run --< agent-battery-result
```

| Module                                      | Holds                                                                                                   |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `agent`                                     | code, bounded context, threshold, monthly token limit                                                   |
| `agent-major`                               | number, input definition, output JSON Schema, comparators, shape hash, state, state message, check date |
| `agent-version`                             | minor number, status, provider, model, effort, maximum tokens, prompt, template, descriptions           |
| `agent-activation`                          | version, previous version, account, date, battery run, reason                                           |
| `agent-run`                                 | version, model that answered, input values, output, tokens, duration, error, deferred reference         |
| `agent-correction`                          | run, field path, answered value, final value, status                                                    |
| `agent-case`                                | input or starting data, expected values, origin run                                                     |
| `agent-battery-run`, `agent-battery-result` | versions compared; output, hits and error per case and version                                          |

The modules are declared in YAML and generated. Activation, import, export, battery and review are
hand-written operations over them (HR-MODULES-001, HR-FLOWS-001, HR-CODEGEN-001).

- `agent-run → agent-version` is `RESTRICT`. `agent-battery-result → agent-version` is `CASCADE`, so
  a tested draft can be deleted. Battery executions are results, never `agent-run` rows.
- A partial unique index allows one `ACTIVE` version per major version.

_Alternative:_ one table with a JSON document per agent. Rejected: no foreign key, no single active
version guaranteed by the database.

### D2. The file is the source of the shape; the database owns the content

The generator turns the `.agent` file into `@app/<bc>/agents/<agent>.agent.ts` with the types, the
JSON Schema and the definition. The bounded context registers that definition through a port, as
`state-machine` and `rules-engine` consumers do. The backend reads no blueprint file at run time.

_Alternatives:_ types generated from the database at boot, rejected because the build would depend
on a running database. Zod written by hand, rejected because an agent born in Aurora has no code.

### D3. Loader

`onApplicationBootstrap` takes a blocking `pg_advisory_xact_lock`, reads inside the transaction and
then:

| State                        | Action                                          |
| ---------------------------- | ----------------------------------------------- |
| Major version not registered | Insert it and its active `.0` version           |
| Same shape hash              | Refresh the comparators only                    |
| Different shape hash         | Throw; the message names the next major version |

The hash covers names, types, required fields and enum values, with sorted keys. Comparators are not
shape, because they change how results are judged and not what the code receives.

### D4. Ports and providers

- `TOOLS_AGENT_RUNNER` in `@bridges/tools/agent/`: `run`, `stream`, `submit`, `collect`,
  `recordFinal`, `createCase`, `eraseRuns`.
- `TOOLS_AGENT_REGISTRAR`, same folder: registers a definition with three optional functions.
  `prepareInput(startingData)` and `readDocument(reference)` serve the battery, because `tools`
  cannot search a manual or read a stored invoice. `removeSecrets(output)` returns a copy of an
  answer without the values that must never be stored: only the consumer knows them, and `tools`
  applies it wherever it writes or compares an answer (D8).
- `ToolsAgentProvider` inside `tools`: declares its name, its capabilities (documents, streaming,
  deferred, effort levels) and whether it is configured. `@config/tools-agent/` lists the adapters
  under one multi-provider token (HR-PORTS-001). The runner picks one by the name in the version.
- The portal keeps its own ports for step 1 and step 2, and its empty adapter. Its Anthropic
  adapters are replaced by one adapter over the runner (HR-BRIDGES-004). The assistant port keeps
  its shape too.
- Both adapters keep the HTTP monitor at the `METADATA` level.

_Alternative:_ one provider bound per installation. Rejected: the battery must compare two providers
in one run.

### D5. State of an agent

`ToolsAgentProvider` has a `check(version)` operation. Its result is stored in `agent-major`.

- `anthropic`: `GET /v1/models/{model_id}`. It proves that the credential works and that the model
  exists. The answer also gives the lifecycle of the model, its maximum tokens, and its support for
  PDF, structured output, batches and each effort level. The adapter compares them with the version.
- `openai-compatible`: the model list of the server. It proves that the server answers and has the
  model.

The boot check starts after the loader and is not awaited, so a slow provider does not delay the
application. Until it ends, the previous state is shown with its date. The check does not prove that
the account has credit; the first run that fails for that reason sets `ERROR`.

The state is information for people. No code reads it to decide whether an agent runs, so a wrong
`ERROR` cannot stop an agent that works. The precedent is the status of a mailbox
(BR-TOOLS-MAILBOX-002).

The same answer gives the lifecycle and the retirement date of the model, which `agent-major` stores
as a warning beside the state.

### D6. Template engine: Handlebars, closed

Handlebars is already a backend dependency. It runs with `noEscape`, `knownHelpersOnly` and a fixed
set of helpers (`if`, `unless`, `each`, `eq`, `join`, `json`). Partials and decorators are rejected
on save. Values are data: Handlebars does not evaluate a template inside a value. The generator and
the save of a draft check the template fields against the input definition with the same function.

The input types are `text`, `number`, `boolean`, `date`, `object`, `list`, `document` and
`conversation`. A `conversation` becomes the earlier messages of the request
(BR-TOOLS-ASSISTANT-USAGE-003).

### D7. ajv is the only validator

The JSON Schema stored in `agent-major`, with the descriptions of the version, is sent to the
provider. ajv validates the answer against the same schema, compiled once per major version. There
is no conversion that could drift. The schema is stored as text and not as `jsonb`, because `jsonb`
loses the order of the keys and the model writes its answer in that order. The hand-written type
guards of the three consumers are removed; the mappers that turn an answer into a domain value stay.

HR-ACL-001 names zod and class-validator as real validators. It is derogated and replaced by a rule
with the same prohibition and the same `detect` pattern that also admits ajv. _Trade-off:_ an
exception would leave two rules to read for one question; an edit in place would break the rule that
identifiers are stable.

### D8. Runs and privacy

- The runner removes the fields marked as not stored before it writes anything. A validation error
  names a path and never a value.
- The assistant marks its texts as not stored on input and on output, so its retention rule stays
  true. Its run keeps the version, coverage, cited sections, tokens and duration.
- Step 1 reads the ENCRYPTED custom fields, as before: without them every invoice that needs one
  would be blocked until a person typed it. Their values are stored only encrypted. A not-stored
  mark is a fixed path and cannot name them, so the portal registers `removeSecrets` for
  `invoice-step-one`. There, in the snapshot and in `ocrData` it keeps only the extra fields whose
  name is exactly that of an active definition that is not ENCRYPTED: a misspelled name or an
  inactive definition cannot let a value through. When
  `removeSecrets` fails, a run fails with `RECORD_FAILED` and writes nothing, and a battery records
  an error. Limit: a battery cannot measure how a version reads those fields.
- Step 2 does not request them: it never writes or traces an ENCRYPTED answer. They are recorded as
  asked without a model call, so a reprocess does not send the invoice through step 2 again.
- Deleting a supplier document, alone or with its invoice, erases the content of its runs inside the
  same transaction, through `eraseRuns`. It goes by document and not by run id: a failed step 2 run
  holds the lines of the invoice, and its id never reaches the invoice.
  The row stays with its version, date, tokens and duration, because the monthly limit and the use
  panel add them.
- Reading runs, corrections and cases needs permissions of their own, because they hold customer
  data.

The use panel is one aggregate query over `agent-run`, grouped by version, with PostgreSQL's
`percentile_cont`. An index on version and creation date serves it. It is not a cube of the
`reporting` module, because that package is optional and `tools` must work without it.

The monthly limit of the assistant agent replaces the global cap of the assistant, which measured
the same consumption. The ledger per account stays, because the limit per role needs it.

The monthly limit is one sum over `agent-run` before each call, served by the same index. No
separate counter is kept. A counter reads one row, but it is a second copy of the same figure that
every call must update, and the panel needs the rows anyway to split them by version and period. If
the sum becomes slow, a counter can be built from the rows. Concurrent runs can pass the limit by
one call each, as the quota of the assistant already allows. A weekly limit was discarded: there is
no incident behind it, a normal peak would stop invoices with budget left, and it can be added later
over the same rows.

### D9. Battery

A battery runs inside the backend process. The start records it and answers at once; the process
runs one battery at a time, in the order they were started, and the others wait as `PENDING`. A
restart resumes nothing: at boot every `PENDING` or `RUNNING` battery is set to `FAILED`, and a
person starts it again. With several instances on one database, a booting one can thus fail a battery
alive in another, which goes on and writes `COMPLETED` over it. The reason is that Redis stays
optional: `identity` requires `tools`, so a queue here would force `queue-manager` on every
installation. A BullMQ job was discarded for that.

For each case it prepares the input once, calls both versions and stores
two results. Hits are computed per top-level output field; a keyed list is compared per key, so
`header[invoiceDate]` has its own row. The comparison functions are pure and shared with the
corrections.

With repetitions, a field of a case counts once, by majority; the odd values 1, 3 and 5 leave no
tie.

The agent manager does not know conversations. The conversations module of the assistant owns the
action that creates a case from a turn: it reads the turn, asks for the screen and the expected
values, and calls `createCase`. The case keeps no reference to the turn, so the retention of
conversations does not change.

The threshold is a number of cases, not a percentage: with a small battery, a percentage hides that
one case is the whole difference.

### D10. Final values

The portal sends the final values from a listener that runs after the transition to `APPROVED`
commits. It maps the invoice to the output shape of each run. It leaves out what it cannot match
with certainty, such as a line that a reviewer split. A field that is not sent is not compared.

The rule of the certain set is that a difference must be the work of a person. The portal does not
keep the output of a run, only what the code made of it, so:

- The announcement is the event `businessPartnerPortal.purchaseInvoiceHeader.approved`, emitted by
  the service that decides what entering a state implies. That service runs after the commit of every
  path, and no committed-transition event existed. It is not awaited.
- Step 1 compares the stored answer (`supplier-document.ocrData`) with the snapshot. A field is sent
  only while both say the same: a cut, a normalisation, a conversion or a step 2 replacement drops
  it. Totals, line discounts and line amounts are derived by a review save, so they are sent only
  unchanged. Supplier, customer, payment terms and extra fields are never sent.
- The lines are sent only while there are as many as were read, each with its read description or
  net amount; positions of one `printedCount` that no longer agree drop that field. The tax summary
  is sent only while untouched.
- Step 2 lists are expected whole, so every asked field is named, with a value only when the run
  wrote it (`replacedFields`) and the invoice now holds another one. The doubt review is not sent,
  nor anything of an invoice with two step 2 readings, because `stepTwo.requested` adds them up.
- Accepted loss: a field a run missed or left unwritten and a person then filled becomes no
  correction in step 2.

### D11. Export and import

The exported file has the format of the source file, without the shape. It carries the shape hash,
so the import can refuse a different shape. Import parses YAML with a size limit, without custom
tags, and always creates a draft.

### D12. Reference content of the skill

`catalyst-agent` covers when an agent is needed, one agent per job, how to write the file, when to
raise the major version, what never goes in a file (credentials, business data) and how to connect
the consumer. `catalyst-tools` and the `CONTEXT.md` of `tools` point to it. It is written last, from
the four migrations.

### D13. Test strategy

Tests come first (red, green, refactor). Runners: `pnpm --filter aurora-back test` for the runner,
loader, comparators and adapters; `pnpm back:test:e2e` for the lifecycle against the database;
`pnpm cli:test` for the generator; `ng test --include` for the screens. Each migrated agent has a
test that compares the whole provider request of version `1.0` with a snapshot taken from the code
before its removal.

## Risks / Trade-offs

- [A person activates a worse prompt] → The battery shows it, a reason is required, a rollback is
  one action.
- [The tables of runs hold customer data and grow] → Own permissions, fields not stored, their
  content is erased with the invoice.
- [A document is deleted while the model reads it] → The erasure covers the runs that exist at that
  moment; the run of that reading is written afterwards and keeps its content. Known limit.
- [Provider credentials are no longer checked at boot] → The agent shows `ERROR` with the cause
  after the boot, and an activation is refused.
- [Model answers vary between runs] → Repetitions and the threshold absorb single misses.
- [Removing the feature later is costly] → Invoices keep the version as text beside the run id, so
  they stay readable without the manager.

## Migration Plan

1. Deploy. The boot registers the four agents with version `1.0`.
2. Run the pending migrations. For each agent whose key-value model differs from the model of `1.0`,
   the migration creates `1.1` with the configured model, activates it with a system reason and
   deletes the key. The same step copies the global cap of the assistant to the limit of its agent
   and deletes its key. The first month counts from the deploy, because earlier calls have no run.
3. Grant the new permissions to roles by hand.
4. A migration cannot see a binding of the assistant made in code. It reads the hosting that
   `tools.assistant.models` declares: a configured model listed as `SELF_HOSTED` gets a version with
   the `openai-compatible` provider and effort `none`, so no question of that installation goes to a
   hosted service. An installation whose local model the table does not list, or whose key holds the
   model of `1.0`, creates, tests and activates that version by hand.
5. A batch that was pending during the deploy fails its attempt once and is submitted again.

Between steps 1 and 2 the agents use the model of the file. The assistant also has no
monthly limit then, and an installation with a local model could call the hosted provider of `1.0`.
An installation with a cap or a local model therefore turns `tools.assistant.isEnabled` off before
the deploy, and on again after step 2. Rollback: deploy the previous release
and restore the four key-values; the new tables can stay.
