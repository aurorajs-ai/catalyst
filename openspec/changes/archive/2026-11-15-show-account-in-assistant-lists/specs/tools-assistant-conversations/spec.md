## ADDED Requirements

### Requirement: The conversations screen shows the account of each turn

Every stored turn SHALL hold, beside its account id, the username of the account as carried by the
authenticated token of the question, frozen when the turn is stored. The username SHALL come from
the token, never from a client payload (implements BR-IAM-ACCOUNT-009). The `tools` bounded context
SHALL obtain the label without reading the account directory of `iam`, at write time or at read
time: the label is a copy stored in the turn. A later change of the account's username SHALL NOT
change the turns already stored. The conversations screen SHALL show the username as a column of
the list. Turns stored before this capability existed SHALL keep an empty account label; none is
filled in afterwards. The label is deleted with its turn by the retention job.

#### Scenario: A stored turn shows its account

- **WHEN** the account with username `maria.lopez` asks a question and the turn is stored
- **THEN** a reader of the conversations screen sees that turn with `maria.lopez` in the account
  column

#### Scenario: A renamed account keeps its old label on old turns

- **WHEN** an account asks a question as `mlopez`, is renamed to `maria.lopez`, and asks again
- **THEN** the first turn shows `mlopez` and the second turn shows `maria.lopez`

#### Scenario: The label survives the deletion of the account

- **WHEN** an account that asked a question is deleted before the retention period ends
- **THEN** its turn still shows the username it had when it asked

#### Scenario: A payload cannot choose the label

- **WHEN** a client sends an account id or a username inside the ask payload
- **THEN** the turn is stored under the token's account and with the token's username

#### Scenario: Turns stored before the change

- **WHEN** a reader opens the conversations screen and a turn was stored before this capability
  existed
- **THEN** that turn is listed with an empty account column
