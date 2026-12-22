# Spec Delta

## MODIFIED Requirements

### Requirement: A refused voice question reaches the chat as a code

A voice turn refused by a validation step SHALL reach the client as `voice:error` with a code the
chat translates, one per refusal of the typed path (assistant off, agent limit, account limit,
question too long, invalid input, invalid screen context, provider failure, turn not stored). No
provider text, key, question or answer SHALL appear in the error, and the session SHALL stay open in
hands-free.

#### Scenario: Account limit by voice

- **WHEN** a voice turn is refused by the account limit
- **THEN** the client receives `voice:error` with the account-limit code, the chat shows the same
  translated message as for a typed question, and hands-free keeps listening

#### Scenario: The model provider fails

- **WHEN** the model provider fails during a voice turn
- **THEN** the client receives `voice:error` with the provider code and no provider text
