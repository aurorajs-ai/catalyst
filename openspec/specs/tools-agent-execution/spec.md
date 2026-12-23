# tools-agent-execution Specification

## Purpose
Gives every bounded context one way to run an agent, whatever provider answers, with an answer that
is valid against the declared shape and a record of what produced it.

## Requirements

### Requirement: Code runs an agent through one port

A bounded context SHALL run an agent through one port, with the agent, the major version it expects
and the typed input values. The port SHALL return the typed output, the model that answered, the
version, the run id and the token usage. No provider type SHALL cross the port (HR-BRIDGES-004).

#### Scenario: A provider change is invisible to the consumer

- **WHEN** a version with another provider is activated
- **THEN** the consumer runs the agent with no code change

### Requirement: The active version of the expected major version runs

A run SHALL use the active minor version of the major version the code expects, read on each run. A
consumer SHALL be able to pin an exact version of that major version, active or retired.

#### Scenario: A new version applies without a deploy

- **WHEN** `1.4` is activated
- **THEN** the next run that expects major version 1 uses `1.4`

#### Scenario: Another major version is active too

- **WHEN** `2.0` is active and the code expects major version 1
- **THEN** the run uses the active version of major version 1

#### Scenario: A pinned version

- **WHEN** the consumer pins `1.2` and `1.4` is active
- **THEN** the run uses `1.2`

#### Scenario: A pinned version that does not exist

- **WHEN** the consumer pins `1.9` and it does not exist
- **THEN** the run fails with an error that names it and calls no provider

### Requirement: Several providers are available at the same time

Every configured provider adapter SHALL be available at the same time, and the version SHALL choose
one by name. The adapter SHALL read its credential from the environment on each call and on each
check of the state, never from the version. A missing credential SHALL NOT fail the boot.

#### Scenario: Two agents with different providers

- **WHEN** one agent has an active version of `anthropic` and another one of `openai-compatible`
- **THEN** both run in the same installation

### Requirement: Each agent shows if it is ready

Each major version of an agent SHALL show the state `READY` or `ERROR` of its active version, with
the date of the last check. `ERROR` SHALL carry a message that says what failed and how to fix it,
and SHALL NOT carry a credential.

#### Scenario: The credential is missing

- **WHEN** the backend boots and the provider credential of the active version is not configured
- **THEN** the backend boots, the agent is in `ERROR` and the message names the variable

#### Scenario: The provider rejects the credential

- **WHEN** the backend boots and the provider rejects the configured credential
- **THEN** the agent is in `ERROR` and the message says that the provider rejected it

#### Scenario: The model cannot be used

- **WHEN** the model does not exist, is retired or does not support something the version asks for
- **THEN** the agent is in `ERROR` and the message names the model and the cause

#### Scenario: Everything works

- **WHEN** the provider accepts the credential and the model supports what the version asks for
- **THEN** the agent is in `READY`

### Requirement: An agent warns about the retirement of its model

When the provider reports a retirement date or a deprecation for the model of the active version,
the agent SHALL show it. The warning SHALL NOT change the state `READY`.

#### Scenario: A model with a retirement date

- **WHEN** the check finds that the model has a retirement date and still works
- **THEN** the agent is in `READY` and shows that date

#### Scenario: The provider gives no such data

- **WHEN** the provider does not report the lifecycle of its models
- **THEN** the agent shows no warning

### Requirement: The state is checked without spending tokens

The state SHALL be checked after each boot, after each activation and when a person asks for it. The
check SHALL generate no answer from a model, and SHALL NOT delay or fail the boot.

#### Scenario: The provider does not answer at boot

- **WHEN** the backend boots and the provider does not answer
- **THEN** the application is available and the agent is in `ERROR` with a message that says the
  provider did not answer

#### Scenario: A person fixes the problem

- **WHEN** a person fixes the cause and asks for a new check
- **THEN** the agent is in `READY`

### Requirement: Runs keep the state up to date

A run that the provider rejects because of the credential, the account or the model SHALL set the
agent to `ERROR`, and a run that ends well SHALL set it to `READY`. A run of a pinned version SHALL
NOT change the state. The state SHALL NOT stop a run.

#### Scenario: The credential is revoked while the application runs

- **WHEN** a run fails because the provider rejects the credential
- **THEN** the agent is in `ERROR` with that cause

#### Scenario: The provider works again

- **WHEN** the agent is in `ERROR` and a run ends well
- **THEN** the agent is in `READY`

### Requirement: An adapter never ignores what it does not support

When a version or a run asks for something the adapter does not support, the call SHALL fail with an
error that names it.

#### Scenario: A document the provider cannot read

- **WHEN** a run carries a PDF and the adapter of its version does not support documents
- **THEN** the run fails, the error names the unsupported input and no provider is called

### Requirement: The template receives values as data

The message template SHALL be able to insert values, iterate lists and test conditions. A value
SHALL be inserted as it is and SHALL NOT be evaluated as a template. A template SHALL NOT be able to
run code.

#### Scenario: A list of requested fields

- **WHEN** the template iterates `requestedFields` and the consumer sends three fields
- **THEN** the message holds three blocks

#### Scenario: A value with template syntax

- **WHEN** an input value contains `{{systemPrompt}}`
- **THEN** the message holds that literal text

### Requirement: The answer is validated against the schema of the major version

The JSON Schema of the major version SHALL be sent to the provider and SHALL validate the answer. An
invalid answer SHALL fail the run and SHALL NOT reach the consumer (HR-ACL-001 and its replacement).

#### Scenario: A field with another type

- **WHEN** the provider answers a text where the schema declares a number
- **THEN** the run fails and the error names the path of the field, not its value

### Requirement: An agent can stream or defer its answer

The port SHALL offer a streaming call and a deferred call with the same input, version resolution
and validation as the single call. A deferred call SHALL return a reference and SHALL be collected
with the version that started it.

#### Scenario: A version changes while a call is deferred

- **WHEN** a deferred call starts with `1.3` and `1.4` is activated before it is collected
- **THEN** the result is validated and recorded with `1.3`

### Requirement: Every run leaves a record

Each run SHALL store the version, the model that answered, the input values, the output, the token
usage, the duration and the error, if any. A document SHALL be stored as a reference, never as
content.

#### Scenario: A failed answer that spent tokens

- **WHEN** the provider answers and the answer is not valid
- **THEN** the record holds the error and the tokens the provider reported

### Requirement: Each agent shows how its versions behave in real use

The detail of an agent SHALL show, for a chosen period and per version, the number of runs, the
number of failures, the median duration, the 95th percentile of the duration and the tokens. Battery
executions SHALL NOT count.

#### Scenario: A version that fails more

- **WHEN** a person opens an agent whose version `1.4` failed in 9 of its 310 runs of the period
- **THEN** the row of `1.4` shows 310 runs and 9 failures, apart from the row of `1.3`

#### Scenario: A battery ran in the period

- **WHEN** a battery made 100 calls in the period
- **THEN** the numbers of the panel do not change

#### Scenario: A deferred run

- **WHEN** a deferred run waits two hours in the batch of the provider
- **THEN** it counts as a run and its duration does not enter the two duration figures

### Requirement: Fields marked as not stored are never written

A value of a field marked as not stored SHALL NOT be written in the run record or in a log. A run of
an agent with such an input field SHALL NOT become a test case.

#### Scenario: Screen data

- **WHEN** an agent marks `screen` as not stored and runs with a screen
- **THEN** no table and no log holds the screen

### Requirement: A consumer says which values of an answer are never stored

The registration of an agent SHALL accept one optional function, `removeSecrets`, that returns a
copy of an answer without the values that must never be stored. `tools` SHALL apply it to every
answer, accepted value and expected value before it writes or compares it: run records, battery
results, differences and test cases. The caller of a run SHALL still receive the whole answer. When
the function fails, nothing unfiltered SHALL be written and no message of its error SHALL be stored
or logged.

#### Scenario: A run

- **WHEN** an agent with `removeSecrets` answers
- **THEN** the caller receives the whole answer and the record does not hold the removed values

#### Scenario: The function fails on a run

- **WHEN** `removeSecrets` throws for the answer of a run
- **THEN** the call fails with `RECORD_FAILED` and no answer is written

#### Scenario: The function fails in a battery

- **WHEN** `removeSecrets` throws for an answer of a battery
- **THEN** that execution is recorded as an error without its answer

### Requirement: A consumer can erase the content of its runs

The port SHALL let a consumer erase every run that read a document, failed and pending ones
included, by the reference of the document and inside the transaction of the consumer. Erasing SHALL
remove the input, the output, the error detail and the references of each run, and SHALL delete its
corrections and every test case made from it or that takes the document. The version, the date, the
tokens, the duration and whether the run failed SHALL stay.

#### Scenario: A run that failed

- **WHEN** a document was read by a run that failed and by another that completed, and it is erased
- **THEN** neither run keeps its content

#### Scenario: A loaded case takes the document

- **WHEN** a case loaded from a file takes a document and that document is erased
- **THEN** the case and its battery results no longer exist, although no run read the document

#### Scenario: The transaction of the consumer fails

- **WHEN** the consumer erases its runs and its transaction fails
- **THEN** the runs, their corrections and their cases stay as they were

#### Scenario: The figures stay

- **WHEN** a consumer erases a run that used 9,000 tokens this month
- **THEN** the consumption of the month and the use panel do not change

### Requirement: An agent can have a monthly token limit

A person with permission SHALL be able to set, change or remove a monthly token limit for an agent,
as a non-negative integer. An agent without a limit SHALL NOT be stopped. The limit SHALL cover all
the versions of the agent, and changing it SHALL NOT create a version. The agent SHALL show its
consumption of the month beside its limit.

#### Scenario: The limit is changed

- **WHEN** a person raises the limit of an agent that reached it
- **THEN** the next run calls the provider

#### Scenario: No limit

- **WHEN** an agent has no limit
- **THEN** its runs are never refused for their consumption

#### Scenario: A limit of zero

- **WHEN** the limit of an agent is 0
- **THEN** every run is refused before the provider is called

### Requirement: The limit is checked before the provider is called

Before each call, the runner SHALL add the input and output tokens of the runs of the agent in the
calendar month (UTC). When the sum has reached the limit, it SHALL refuse the run without calling
the provider, with an error that consumers can tell from the others. A call that starts below the
limit SHALL finish and count, even if it ends above it.

#### Scenario: The limit is reached

- **WHEN** an agent with a limit of 2,000,000 tokens has used 2,000,000 this month
- **THEN** the run is refused and the provider receives no call

#### Scenario: A new month

- **WHEN** a new calendar month starts
- **THEN** the agent runs again

#### Scenario: A deferred answer arrives after the limit

- **WHEN** the agent reaches its limit while a deferred run is pending
- **THEN** its answer is collected and its tokens count

#### Scenario: The state does not change

- **WHEN** a run is refused because of the limit
- **THEN** the agent keeps its state `READY` and shows that it reached the limit

### Requirement: The limit leaves batteries and figures untouched

Battery executions SHALL NOT count for the limit and SHALL NOT be refused because of it. A refused
run SHALL leave no run record, so it is not a failure of the version.

#### Scenario: A battery with the limit reached

- **WHEN** an agent has reached its limit and a person starts a battery
- **THEN** the battery runs

#### Scenario: Refused runs in the panel

- **WHEN** the limit refuses 40 runs
- **THEN** the panel shows no new failure
