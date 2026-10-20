## MODIFIED Requirements

### Requirement: Pluggable operators

The engine SHALL evaluate every condition through an operator registry. Every operator SHALL declare
a `valueKind`: `NONE` (the condition carries no value), `SINGLE` (it carries one `value`) or `LIST`
(it carries a list `values`). Every operator SHALL also declare `valueTypes`: the non-empty list of
field value types it accepts. The engine SHALL NOT assume a default list or infer one from the
`valueKind`: an operator accepts exactly the types it declares. It SHALL register its built-in
operators through the same registration path any consumer uses: `EXISTS` and `NOT_EXISTS` (`NONE`),
`EQUALS` and `NOT_EQUALS` (`SINGLE`), and `IN` and `NOT_IN` (`LIST`). `EQUALS` and `NOT_EQUALS` SHALL
declare `TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE` and `BOOLEAN`; `EXISTS`, `NOT_EXISTS`, `IN` and
`NOT_IN` SHALL declare `TEXT`, `NUMBER`, `OPTIONS` and `REFERENCE`. A fact exists when it is neither
null, undefined, an empty string nor an empty array. `EQUALS` holds when the fact is a string, number
or boolean whose text form equals the condition value exactly; any other fact never equals, so a
boolean fact `true` equals the value `true` and a null fact equals neither `true` nor `false`.
`NOT_EQUALS` holds exactly when `EQUALS` does not. `IN` holds when the fact is a string, number or
boolean whose text form equals exactly one element of the condition's list, with the same text
comparison as `EQUALS` (no trimming, no case folding); a non-scalar fact never equals an element.
`NOT_IN` holds exactly when `IN` does not. The four scalar operators keep their previous semantics,
and `IN` and `NOT_IN` work on a scalar field and, position by position, on a line field (see "Line
fields are evaluated per position"). Registering a new operator SHALL make it available to conditions
on the declared value types with no change to the evaluator.

#### Scenario: Existence of a field

- **WHEN** a condition `CHANNEL EXISTS` is evaluated for an item whose channel is empty
- **THEN** the condition does not hold
- **AND** `CHANNEL NOT_EXISTS` holds for the same item

#### Scenario: Equality compares text forms

- **WHEN** a condition `CODE EQUALS "A-1"` is evaluated for an item whose code is `A-1`
- **THEN** the condition holds
- **AND** `CODE NOT_EQUALS "A-1"` does not hold

#### Scenario: Equality on a boolean fact

- **WHEN** a condition `IS_URGENT EQUALS "true"` on a `BOOLEAN` field is evaluated for an item whose
  resolver returns `true`
- **THEN** the condition holds
- **AND** `IS_URGENT EQUALS "false"` does not hold and `IS_URGENT NOT_EQUALS "false"` holds

#### Scenario: A null boolean fact equals neither value

- **WHEN** a condition `IS_URGENT EQUALS "false"` on a `BOOLEAN` field is evaluated for an item whose
  resolver returns `null`
- **THEN** the condition does not hold
- **AND** `IS_URGENT NOT_EQUALS "true"` holds

#### Scenario: A missing fact is not equal

- **WHEN** a condition `CHANNEL NOT_EQUALS "5"` is evaluated for an item with no channel
- **THEN** the condition holds

#### Scenario: IN on a header field

- **WHEN** a condition `CODE IN ["A-1", "B-2"]` is evaluated for an item whose code is `A-1`
- **THEN** the condition holds
- **AND** `CODE NOT_IN ["A-1", "B-2"]` does not hold for the same item

#### Scenario: IN compares exact text

- **WHEN** a condition `CODE IN ["a-1"]` is evaluated for an item whose code is `A-1`
- **THEN** the condition does not hold
- **AND** `CODE NOT_IN ["a-1"]` holds

#### Scenario: A missing fact is not in the list

- **WHEN** a condition `CHANNEL NOT_IN ["5"]` is evaluated for an item with no channel
- **THEN** the condition holds

#### Scenario: Built-in operators declare their value kind

- **WHEN** the operator catalog is read after boot
- **THEN** `EXISTS` and `NOT_EXISTS` read `NONE`, `EQUALS` and `NOT_EQUALS` read `SINGLE`, and `IN`
  and `NOT_IN` read `LIST`

#### Scenario: Built-in operators declare their value types

- **WHEN** the operator catalog is read after boot
- **THEN** `EQUALS` and `NOT_EQUALS` read `TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE` and `BOOLEAN`
- **AND** `EXISTS`, `NOT_EXISTS`, `IN` and `NOT_IN` read `TEXT`, `NUMBER`, `OPTIONS` and `REFERENCE`

#### Scenario: A new operator needs no evaluator change

- **WHEN** a test registers an operator `STARTS_WITH` declaring `TEXT` and a rule uses it on a `TEXT`
  field
- **THEN** the evaluation applies it to the rule's condition

### Requirement: Typed vocabulary

Every field declaration SHALL carry a value type: `TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE` or
`BOOLEAN`, and MAY carry `isLine` (default `false`; see "Line fields are evaluated per position"). A
`BOOLEAN` field's resolver SHALL return `true`, `false` or `null` when the item has no value; a
`BOOLEAN` line field returns one of those per position. Every action declaration MAY carry parameters,
each with a code unique within the action, a label, a type (`TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE`
or `EMAIL_LIST`) and a required flag; `BOOLEAN` SHALL NOT be a parameter type. A field or parameter of
type `OPTIONS` or `REFERENCE` SHALL declare an options resolver that returns `{ code, label }` pairs
for a search text or for a list of codes; any other type, `BOOLEAN` included, SHALL NOT declare one.
Values and parameters SHALL store codes, never foreign aggregate ids. A declaration that breaks any of
these SHALL fail the boot naming the entity and the offending entry before any write, through the
registration port (per HR-BRIDGES-003).

#### Scenario: Typed declaration accepted

- **WHEN** a consumer registers field `STATE` of type `OPTIONS` with a resolver and action `HOLD`
  with the required `NUMBER` parameter `days`
- **THEN** the boot succeeds and the catalog exposes `STATE` as `OPTIONS` and `HOLD` with its
  parameter `days`

#### Scenario: BOOLEAN field declaration accepted

- **WHEN** a consumer registers field `IS_URGENT` of type `BOOLEAN` without an options resolver
- **THEN** the boot succeeds and the catalog exposes `IS_URGENT` as `BOOLEAN`

#### Scenario: BOOLEAN field with an options resolver fails the boot

- **WHEN** a consumer registers field `IS_URGENT` of type `BOOLEAN` with an options resolver
- **THEN** registration throws naming the entity and the field, and writes nothing

#### Scenario: BOOLEAN parameter fails the boot

- **WHEN** an action declares a parameter of type `BOOLEAN`
- **THEN** registration throws naming the entity, the action and the parameter, and writes nothing

#### Scenario: Line field declaration accepted

- **WHEN** a consumer registers field `LOCATOR` of type `TEXT` with `isLine` true
- **THEN** the boot succeeds and the catalog exposes `LOCATOR` as a line field

#### Scenario: A field without isLine is not a line field

- **WHEN** a consumer registers field `CODE` of type `TEXT` without `isLine`
- **THEN** the catalog exposes `CODE` as not a line field

#### Scenario: Missing value type fails the boot

- **WHEN** a field declaration carries no value type
- **THEN** registration throws naming the entity and the field, and writes nothing

#### Scenario: Options type without resolver fails the boot

- **WHEN** a parameter of type `REFERENCE` declares no options resolver
- **THEN** registration throws naming the entity, the action and the parameter, and writes nothing

#### Scenario: Duplicated parameter code fails the boot

- **WHEN** an action declares parameter `days` twice
- **THEN** registration throws naming the entity, the action and `days`, and writes nothing

### Requirement: Registration ensures the catalog and syncs code-owned metadata

Registration SHALL record each entity, field, action type and operator in a catalog table, found by
code and created when missing, on every boot. For an existing row it SHALL rewrite the metadata the
code owns (the field's value type and `isLine`, the action type's parameters, the operator's
`valueKind` and `valueTypes`) when it differs from the declaration, and SHALL NOT write when it is
equal (implements BR-AUTOMATION-RULES-ENGINE-020, persisted delta per HR-PERSISTENCE-001). It SHALL NOT
update the label of an existing row and SHALL NOT delete any row, so a client-edited label survives a
reboot and a code the declaration dropped stays in the catalog with its last metadata. Code-owned
metadata SHALL be read-only for clients. A declaration with an empty or duplicated code, or a
consumer action using the reserved code `MOVE_TO_STATE`, SHALL fail the boot naming the entity and
the offending entry before any write. An operator declaration whose `valueTypes` is missing, empty,
or holds a type that is not a field value type SHALL fail the boot naming the operator before any
write. Registering the same `entityType` or the same operator code twice in one process SHALL fail
the boot. The client SHALL NOT create or delete catalog rows through the API or the admin screens; it
MAY edit their label.

#### Scenario: Reboot preserves the client's label

- **WHEN** the client renamed the label of field `CODE` and the application reboots
- **THEN** the field keeps the client's label and no duplicate row exists

#### Scenario: Changed value type follows the code

- **WHEN** a field stored as `TEXT` is declared `OPTIONS` and the application reboots
- **THEN** the catalog row reads `OPTIONS` and its label is unchanged

#### Scenario: A field becomes BOOLEAN on reboot

- **WHEN** a field stored as `TEXT` is declared `BOOLEAN` and the application reboots
- **THEN** the catalog row reads `BOOLEAN`, its label is unchanged and the rules that use it are kept

#### Scenario: Changed isLine follows the code

- **WHEN** a field stored as not a line field is declared with `isLine` true and the application
  reboots
- **THEN** the catalog row reads as a line field and its label is unchanged

#### Scenario: Changed valueKind follows the code

- **WHEN** an operator stored as `SINGLE` is declared `LIST` and the application reboots
- **THEN** the catalog row reads `LIST` and its label is unchanged

#### Scenario: Changed valueTypes follow the code

- **WHEN** operator `EQUALS` is stored with `TEXT`, `NUMBER`, `OPTIONS` and `REFERENCE` and is
  declared with those four plus `BOOLEAN`, and the application reboots
- **THEN** the catalog row reads the five declared types and its label is unchanged

#### Scenario: Invalid valueTypes fail the boot

- **WHEN** an operator is declared with no `valueTypes`, with an empty list, or with `EMAIL_LIST`
- **THEN** registration throws naming the operator, and writes nothing

#### Scenario: Unchanged metadata writes nothing

- **WHEN** every declared field, action type and operator already holds the declared metadata
- **THEN** registration writes no catalog row

#### Scenario: A field removed from the code stays in the catalog

- **WHEN** a consumer stops declaring field `CHANNEL` and the application reboots
- **THEN** the `CHANNEL` catalog row still exists with its last value type

#### Scenario: Client cannot write code-owned metadata

- **WHEN** a client updates a field sending a value type or `isLine`, or an operator sending a
  `valueKind` or `valueTypes`
- **THEN** the write is rejected and the stored metadata is unchanged

#### Scenario: Client cannot create a catalog row

- **WHEN** a client looks for a create or delete operation on entities, fields, operators or
  action types
- **THEN** none is exposed
