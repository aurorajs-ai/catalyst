## MODIFIED Requirements

### Requirement: Columns and cells are validated before any write

A save SHALL be rejected with a translated error before any write when: a column's field, operator
or action type does not exist or belongs to another entity; a condition column's operator does not
declare its field's value type among its `valueTypes` (for example `IN` or `EXISTS` on a `BOOLEAN`
field), whatever the cells of that column hold; a condition column of an operator that takes no value
declares allowed values; allowed values are declared for a field whose type is not `TEXT` or `NUMBER`
(`OPTIONS`, `REFERENCE` or `BOOLEAN`), or are empty, blank or duplicated; a cell refers to a column of
another definition or two cells of a row target the same column; a condition cell does not carry
exactly what its operator's `valueKind` asks for, that is it lacks the `value` of a `SINGLE` operator,
lacks the `values` of a `LIST` operator, or carries a `value` or `values` its operator forbids
(implements BR-AUTOMATION-RULES-ENGINE-023); a `values` list is empty; a condition value, or any
element of a `values` list, is longer than 255 characters, is not a number for a `NUMBER` field, is
neither `true` nor `false` (exact, lower case) for a `BOOLEAN` field, is not one of its column's
allowed values, or is not an existing option code for an `OPTIONS` or `REFERENCE` field (implements
BR-AUTOMATION-RULES-ENGINE-022); an action cell lacks a required parameter, carries an unknown
parameter, or carries a value that does not match its declared type (`NUMBER` a finite number, `TEXT` or
`MULTILINE_TEXT` a string, `EMAIL_LIST` a non-empty list of valid distinct email addresses, `OPTIONS` or `REFERENCE` an
existing option code).

#### Scenario: Operator that does not accept the field type

- **WHEN** a definition declares a condition column `IS_URGENT IN` on a `BOOLEAN` field
- **THEN** the save is rejected with a translated error naming the column, the operator and the
  field's value type, and nothing is persisted

#### Scenario: Operator rejected even with every cell empty

- **WHEN** a definition declares a condition column `IS_URGENT EXISTS` on a `BOOLEAN` field and no row
  fills it
- **THEN** the save is rejected with the same translated error

#### Scenario: Operators of every type keep working

- **WHEN** a definition declares the columns `CODE IN` and `CHANNEL EXISTS` on `TEXT` fields and
  `IS_URGENT EQUALS` on a `BOOLEAN` field
- **THEN** the save succeeds

#### Scenario: BOOLEAN value accepted

- **WHEN** a row fills the cell of a column `IS_URGENT EQUALS` on a `BOOLEAN` field with `true`, and
  another row with `false`
- **THEN** the save succeeds and the generated conditions hold the values `true` and `false`

#### Scenario: BOOLEAN value other than true or false rejected

- **WHEN** a row fills the cell of a column `IS_URGENT EQUALS` on a `BOOLEAN` field with `yes`, `1` or
  `TRUE`
- **THEN** the save is rejected with a translated error naming the column and the value, and nothing is
  persisted

#### Scenario: Allowed values on a BOOLEAN field rejected

- **WHEN** a condition column `IS_URGENT EQUALS` on a `BOOLEAN` field declares allowed values
- **THEN** the save is rejected with a translated error

#### Scenario: Value outside the allowed list

- **WHEN** column `CHANNEL EQUALS` allows `1` and `2` and a row fills it with `3`
- **THEN** the save is rejected with a translated error naming the column and the value

#### Scenario: Value on a LIST operator rejected

- **WHEN** a row fills the cell of a column `CODE IN` with a `value` instead of `values`
- **THEN** the save is rejected with a translated error and nothing is persisted

#### Scenario: Empty values list rejected

- **WHEN** a row fills the cell of a column `CODE IN` with an empty `values` list
- **THEN** the save is rejected with a translated error and nothing is persisted

#### Scenario: One bad element rejected

- **WHEN** column `AMOUNT IN` is of a `NUMBER` field and a row fills it with the values `10` and `abc`
- **THEN** the save is rejected with a translated error naming the column and the element `abc`

#### Scenario: Element outside the allowed list

- **WHEN** column `CHANNEL IN` allows `1` and `2` and a row fills it with the values `1` and `3`
- **THEN** the save is rejected with a translated error naming the column and the element `3`

#### Scenario: Element too long

- **WHEN** a row fills the cell of a column `CODE IN` with an element of 256 characters
- **THEN** the save is rejected with a translated error

#### Scenario: Invalid email

- **WHEN** a `FORWARD` cell carries recipients `1@contoso.com` and `not-an-email`
- **THEN** the save is rejected with a translated error naming the parameter

#### Scenario: Unknown reference code

- **WHEN** an `ASSOCIATE_PARTNER` cell carries a partner code its resolver does not return
- **THEN** the save is rejected with a translated error

#### Scenario: Missing required parameter

- **WHEN** a `HOLD` cell carries no `days`
- **THEN** the save is rejected with a translated error

#### Scenario: MULTILINE_TEXT parameter with line breaks accepted

- **WHEN** a row fills a `FORWARD_PDF` action cell whose `body` parameter is `MULTILINE_TEXT` with
  `Hello,\n\nThe invoice is attached.\n\nRegards`
- **THEN** the save succeeds and the stored parameter keeps the same text, line breaks included

#### Scenario: MULTILINE_TEXT parameter that is not a string rejected

- **WHEN** a row fills a `MULTILINE_TEXT` parameter with the number `42`
- **THEN** the save is rejected with a translated error naming the column, the parameter and its type,
  and nothing is persisted
