# Spec Delta

## ADDED Requirements

### Requirement: The model port streams the answer text

The neutral model port SHALL offer, beside the single call, a streaming call with the same input. It
SHALL yield the text of `answer` as the provider generates it and SHALL end with the same parsed answer
and token usage as the single call. Every adapter SHALL implement it, with no provider type in the port
(HR-PORTS-001, HR-BARRELS-002).

#### Scenario: The answer text arrives in pieces

- **WHEN** an adapter streams an answer
- **THEN** the pieces it yields, joined, equal the `answer` of the final parsed result

#### Scenario: Same final result as the single call

- **WHEN** the same input is asked with the single call and with the streaming call
- **THEN** both end with an answer that the same parser and the same deterministic validation accept, and both report the input and output tokens

#### Scenario: A failure after tokens were spent

- **WHEN** a streamed answer cannot be parsed or stops before it is complete
- **THEN** the call fails as a provider error carrying the usage the provider reported, so it is recorded (BR-TOOLS-ASSISTANT-USAGE-001)

#### Scenario: Escaped characters in the answer

- **WHEN** the answer contains quotes, line breaks or non-ASCII characters escaped in the JSON output
- **THEN** the yielded pieces carry the decoded characters, never the escape sequences

### Requirement: The channel of the question changes only the last message to the model

The model input SHALL carry the channel of the question, text or voice. For the voice channel the request
SHALL add an instruction to write the answer for the ear in the last user message; the system prompt and
the earlier messages SHALL stay identical to those of a typed question, so the cacheable prefix is shared.

#### Scenario: A voice question

- **WHEN** a question arrives with the voice channel
- **THEN** the last user message carries the instruction to answer for the ear and the system prompt is unchanged

#### Scenario: A typed question

- **WHEN** a question arrives with the text channel, or from the GraphQL or REST ask
- **THEN** the request is identical to the one sent before this change
