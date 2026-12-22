# Spec Delta

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: The quota is checked before the provider is called

**Reason**: The global cap no longer exists. **Migration**: The limit of the account does not
change. The monthly limit of the assistant agent takes the place of the cap.

## ADDED Requirements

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
