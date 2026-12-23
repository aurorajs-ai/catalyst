# tools-agent-battery Specification

## Purpose
Shows whether a candidate version of an agent is better or worse than the active one, field by
field, with cases that come from real corrections and from hand-written examples.

## Requirements

### Requirement: The consumer sends the final values

A consumer SHALL be able to send the values a person accepted for a run, with the output shape of
the agent, all or part of it. Aurora SHALL compare them with the output of the run, and SHALL NOT
compare a field that was not sent.

#### Scenario: A corrected date

- **WHEN** the run answered the date `2026-05-03` and the final value is `2026-03-05`
- **THEN** one difference is pending for that field

#### Scenario: Equal values with another format

- **WHEN** a field with the `number` comparator has `1210` and `1210.00`
- **THEN** there is no difference

#### Scenario: The final values are sent again

- **WHEN** the consumer sends final values for a run whose differences are still pending
- **THEN** the new comparison replaces the pending differences

### Requirement: A person classifies each difference

A difference SHALL NOT enter the battery by itself. A person with permission SHALL mark it as an
agent error or discard it.

#### Scenario: A business change

- **WHEN** a person discards the difference of `costCenter`
- **THEN** no test case expects the corrected `costCenter`

### Requirement: Confirmed errors become one test case

When every difference of a run is classified and at least one is an agent error, Aurora SHALL create
one test case with the input of the run. It SHALL expect the final values, and SHALL NOT expect a
value for a discarded field.

#### Scenario: One error and one discarded difference

- **WHEN** `date` is an agent error and `costCenter` is discarded
- **THEN** the case expects the corrected `date` and the accepted equal fields, and does not check
  `costCenter`

### Requirement: A test case has a fixed or a prepared input

A case SHALL store its complete input, or the starting data from which the code of the consumer
prepares the input when the battery runs. A document SHALL be read from its reference when the
battery runs.

#### Scenario: A question to the assistant

- **WHEN** a case stores a question and its screen, and the battery runs
- **THEN** the consumer prepares the current manual sections for that question

### Requirement: Hand-written cases can be loaded

A person with permission SHALL be able to load hand-written cases from a file.

#### Scenario: A case that does not match the agent

- **WHEN** a case in the file expects a field the agent does not have
- **THEN** the load is refused, names the case and the field, and loads nothing

### Requirement: A consumer can create a test case

A consumer SHALL be able to create a test case through the port, with the input or the starting data
and the expected values. The agent manager SHALL validate it against the agent and SHALL NOT know
where it comes from.

#### Scenario: A field the agent does not have

- **WHEN** a consumer creates a case that expects a field the agent does not have
- **THEN** the case is refused and the error names the field

### Requirement: A battery can repeat each case

The person who starts a battery SHALL choose 1, 3 or 5 repetitions, 1 by default. Every repetition
SHALL send the same prepared input. A field of a case SHALL be a hit when most of its repetitions
are hits, and the result SHALL mark a field whose repetitions differ as unstable.

#### Scenario: One miss by chance

- **WHEN** a battery has 3 repetitions and `total` is right in two of them
- **THEN** `total` is a hit for that case and is marked as unstable

#### Scenario: The cost is visible before the start

- **WHEN** a person chooses 3 repetitions for 50 cases and two versions
- **THEN** the screen shows 300 calls before the battery starts

### Requirement: The battery compares two versions with the same input

A battery run SHALL run the candidate and the active version on every case of the major version at
that moment. Each input SHALL be prepared once and sent to both. Results of an earlier battery run
SHALL NOT be reused.

#### Scenario: The source of the input changed

- **WHEN** the manual changed after a case was written
- **THEN** both versions receive the same current sections

#### Scenario: No active version

- **WHEN** the major version has no active version
- **THEN** the battery runs only the candidate and reports no comparison

### Requirement: The result is shown field by field

The result SHALL show, for each field, the hits of each version, the number of cases that check it
and the difference. It SHALL let the person open the cases where the versions differ. It SHALL also
show the tokens each version used.

#### Scenario: Better in total and worse in one field

- **WHEN** the candidate has more hits in total but fewer in `cif`
- **THEN** the result marks `cif` as worse

### Requirement: The threshold says how much a field may get worse

Each agent SHALL have a threshold, editable in Aurora: the number of cases a field may lose without
counting as a regression.

#### Scenario: Within the threshold

- **WHEN** the threshold is 1 and `total` loses one hit
- **THEN** the battery is passed for `total`

### Requirement: A case that cannot run is visible

A provider error or an input that cannot be prepared SHALL be shown as an error of that case and
version. It SHALL NOT count as a hit or as a miss, and a battery with an error SHALL NOT count as
passed.

#### Scenario: The provider fails on one case

- **WHEN** the provider fails on one case for the candidate
- **THEN** the other cases finish, the result shows one error and activation needs a reason

### Requirement: A battery run has no effect on the business

A battery run SHALL NOT write business data, consume assistant quota or create corrections. It SHALL
need its own permission, because it spends provider tokens.

#### Scenario: Battery of an invoice agent

- **WHEN** the battery runs an invoice agent
- **THEN** no invoice changes

### Requirement: A restart does not resume a battery

A battery SHALL run inside the backend process. When the application starts, every battery that is
waiting or running SHALL be shown as failed, and none SHALL resume by itself.

#### Scenario: The application restarts during a battery

- **WHEN** the backend stops while a battery runs and starts again
- **THEN** the battery is failed, with its finish date and no results

#### Scenario: Starting it again

- **WHEN** a person starts a battery of the same candidate after that failure
- **THEN** a new battery runs every case

#### Scenario: Another instance starts while a battery runs

- **WHEN** a second instance on the same database starts while the first one runs a battery
- **THEN** the first one finishes it and it is shown as completed, with its results
