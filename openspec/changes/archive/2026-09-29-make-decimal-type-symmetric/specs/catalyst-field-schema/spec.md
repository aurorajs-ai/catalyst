## ADDED Requirements

### Requirement: The skill documents the decimal contract

`backend/.claude/skills/catalyst-field-schema/SKILL.md` SHALL state the `decimal` contract where a
developer reasoning about a `*.field-schema.ts` entry finds it: a `decimal` field is a JavaScript
`number` on read and on write; the read converts the Postgres numeric string to a `number` and fails
loudly on a non-numeric value; the write accepts only a `number` within the declared
`decimals: [precision, scale]`; and a precision above 15 is rejected by the CLI because a JavaScript
number round-trips at most 15 significant digits exactly. The text SHALL describe the present
contract only, with no before/after narrative.

#### Scenario: A developer learns what a decimal field carries

- **WHEN** a developer reads the skill to understand what `type: 'decimal'` does at runtime
- **THEN** the skill states that the field is a `number` on read and on write
- **AND** it states the 15-significant-digit bound, the reason for it, and that the CLI rejects a
  precision above 15
