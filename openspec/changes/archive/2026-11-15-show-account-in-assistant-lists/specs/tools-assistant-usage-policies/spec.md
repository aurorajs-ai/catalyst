## ADDED Requirements

### Requirement: The usage screen shows the account of each entry

Every usage ledger entry SHALL hold, beside its account id, the username of the account as carried
by the authenticated token of the call that last added tokens to it. Each recording SHALL write that
username, so an entry always shows the username of its most recent call. The username SHALL come
from the token, never from a client payload (implements BR-IAM-ACCOUNT-009, keeps
BR-TOOLS-ASSISTANT-USAGE-001 case 14). The `tools` bounded context SHALL obtain the label without
reading the account directory of `iam`, at write time or at read time: the label is a copy stored in
the entry. The usage screen SHALL show the username as a column of the list. Entries recorded before
this capability existed SHALL keep an empty account label until a later call of the same account in
the same period writes it; entries of earlier periods stay empty.

#### Scenario: A recorded call shows its account

- **WHEN** the account with username `maria.lopez` asks a question and the call is recorded
- **THEN** the usage screen lists the entry of that account and month with `maria.lopez` in the
  account column

#### Scenario: The label follows a username change on the next call

- **WHEN** an account recorded this month as `mlopez` is renamed to `maria.lopez` and then asks
  another question
- **THEN** the entry of that account and month shows `maria.lopez`, and its tokens include both calls

#### Scenario: The label survives the deletion of the account

- **WHEN** an account with recorded usage this month is deleted
- **THEN** its entry still shows the username it had at its last call, and its tokens still count
  toward the month's total

#### Scenario: A payload cannot choose the label

- **WHEN** a client sends an account id or a username inside the ask payload
- **THEN** the entry is recorded under the token's account and with the token's username

#### Scenario: Entries recorded before the change

- **WHEN** an administrator opens the usage screen and an entry was recorded before this capability
  existed and its account has asked nothing since
- **THEN** that entry is listed with an empty account column
