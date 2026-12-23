# tools-assistant-usage-policies Specification

## Purpose

Lets an administrator decide how many tokens each role may spend on the manual assistant per month,
and records what each account spends, so the cost of the assistant is bounded and visible. Part of
the `tools` bounded context, under its «Assistant» navigation section.

## Requirements

### Requirement: Asking the assistant requires a permission granted through roles

The assistant operation SHALL require the permission `tools.assistant.ask`, declared by the `tools`
bounded context and granted to roles in IAM like any other permission. There SHALL be no separate
list of allowed roles. The permission SHALL be read from the principal's permissions, which are
recomputed at each token emission (implements BR-IAM-ACCOUNT-007).

#### Scenario: An account without the permission is refused

- **WHEN** an authenticated account without `tools.assistant.ask` asks a question
- **THEN** the request is refused as forbidden and no provider is called

#### Scenario: An unauthenticated request is refused

- **WHEN** a request without a valid token calls the assistant operation
- **THEN** it receives 401 and no provider is called

### Requirement: The Assistant section groups the assistant's administration

The `tools` navigation SHALL show an «Assistant» section, gated by `tools.assistant.access`, whose
entries are the usage policies screen, the usage screen and the conversations screen, each gated by
its own module access permission, in the same way as the existing custom-fields section.

#### Scenario: An administrator opens the section

- **WHEN** an account holding `tools.assistant.access` and the policies and usage access permissions
  opens the `tools` menu
- **THEN** it sees the «Assistant» section with the usage policies and usage entries

#### Scenario: Without the section permission the section is hidden

- **WHEN** an account without `tools.assistant.access` opens the `tools` menu
- **THEN** the «Assistant» section is not shown

### Requirement: A usage policy sets a monthly token limit per role

The `tools` bounded context SHALL store at most one assistant usage policy per role, holding a
monthly token limit (a non-negative integer; a limit of 0 blocks the role's accounts from the first
token). An administrator SHALL create, read, update and delete policies from the usage policies
screen, under the generated permissions of that module. A policy SHALL reference an existing
role; deleting the role SHALL delete its policy.

#### Scenario: The administrator sets a limit for a role

- **WHEN** an administrator creates a policy of 200000 tokens for the role «Soporte»
- **THEN** the policy appears in the list of policies with that role and that limit

#### Scenario: A second policy for the same role is refused

- **WHEN** an administrator creates a policy for a role that already has one
- **THEN** the creation is refused and the existing policy is unchanged

#### Scenario: Deleting a role removes its policy

- **WHEN** a role with a policy is deleted
- **THEN** its policy no longer exists

### Requirement: The effective limit of an account is the highest among its roles' policies

The effective monthly limit of an account SHALL be the highest limit among the policies of its
roles. Roles without a policy SHALL NOT contribute a limit. An account none of whose roles has a
policy SHALL have no per-account limit, and only the monthly limit of the assistant agent SHALL
apply to it. The framework SHALL NOT infer a limit for a role that declares none.

#### Scenario: Several roles with policies

- **WHEN** an account holds a role with a 50000-token policy and a role with a 200000-token policy
- **THEN** its effective limit is 200000 tokens

#### Scenario: A role without policy beside one with policy

- **WHEN** an account holds a role with a 50000-token policy and a role without policy
- **THEN** its effective limit is 50000 tokens

#### Scenario: No role has a policy

- **WHEN** none of the account's roles has a policy
- **THEN** the account has no per-account limit and only the limit of the assistant agent is checked

### Requirement: The usage ledger records tokens per account and calendar month

The `tools` bounded context SHALL keep one assistant usage entry per account and calendar month
(UTC), holding the input and output tokens consumed. Every call to the provider SHALL add its
reported tokens to the entry of the token's account for the current month, including a call whose
answer declines the question as out of scope. Two concurrent calls SHALL both be added; neither
SHALL overwrite the other. No client payload SHALL name the account the usage is recorded for
(implements BR-IAM-ACCOUNT-009). The usage screen SHALL list the entries read-only.

#### Scenario: An answered question is recorded

- **WHEN** a call reports 1200 input tokens and 300 output tokens
- **THEN** the entry of the account for the current month grows by 1200 input and 300 output tokens

#### Scenario: An out-of-scope question still counts

- **WHEN** the assistant declines a question as outside the manual and the provider reports 900
  tokens
- **THEN** those 900 tokens are added to the account's entry

#### Scenario: Concurrent calls are both counted

- **WHEN** two calls of the same account finish at the same time with 100 and 200 tokens
- **THEN** the entry grows by 300 tokens

#### Scenario: A new month starts from zero

- **WHEN** the first call of a new calendar month is recorded
- **THEN** it creates a new entry for that month and the previous month's entry is unchanged

### Requirement: The ledger is never written through the public API

The ledger SHALL be written only by the assistant's usage recording. The generated API of the usage
module SHALL NOT expose create, update, upsert or delete operations, and its screen SHALL offer no
create, edit or delete action.

#### Scenario: No write operation exists for the ledger

- **WHEN** a client looks for a create, update, upsert or delete operation of the usage module in
  the GraphQL schema or the REST routes
- **THEN** none exists

### Requirement: The usage screen shows the account of each entry

Every usage ledger entry SHALL hold, beside its account id, the username of the account as carried
by the authenticated token of the call that last added tokens to it. Each recording SHALL write that
username, so an entry always shows the username of its most recent call. The username SHALL come
from the token, never from a client payload (implements BR-IAM-ACCOUNT-009, keeps
BR-TOOLS-ASSISTANT-USAGE-014 case 14). The `tools` bounded context SHALL obtain the label without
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

### Requirement: The account limit and the agent limit are checked before the provider is called

Before calling the provider, the assistant SHALL refuse the question without calling it when the
account's consumption this month has reached its effective limit, or when the assistant agent has
reached its monthly token limit. The refusal SHALL carry a translated message that distinguishes the
account limit from the agent limit. A call that starts below the limit SHALL be completed and
recorded even if it ends above the limit; the overshoot is bounded by one call per concurrent
request.

#### Scenario: The account limit is reached

- **WHEN** the account's consumption this month equals or exceeds its effective limit
- **THEN** the question is refused with the account-limit message and no provider is called

#### Scenario: The agent limit is reached

- **WHEN** the assistant agent has reached its monthly limit
- **THEN** the question is refused with the agent-limit message and no provider is called

#### Scenario: Below both limits

- **WHEN** the account is below its effective limit and the agent is below its monthly limit
- **THEN** the provider is called and its usage is recorded
