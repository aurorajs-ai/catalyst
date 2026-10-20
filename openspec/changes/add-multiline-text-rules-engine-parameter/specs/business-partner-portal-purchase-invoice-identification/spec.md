## ADDED Requirements

### Requirement: The FORWARD_PDF body keeps its line breaks

The `FORWARD_PDF` action of the purchase invoice business rules table SHALL declare its optional
`body` parameter as `MULTILINE_TEXT` and its optional `subject` parameter as `TEXT`. When a rule
carries a body, the forwarded mail SHALL send it as plain text with the line breaks of the rule
unchanged; only the leading and trailing blank space SHALL be removed. A blank body SHALL keep the
default text.

#### Scenario: A multi-line body reaches the mail with its line breaks

- **WHEN** a `FORWARD_PDF` rule with the body `Hello,\n\nThe invoice is attached.\n\nRegards` runs on
  a purchase invoice
- **THEN** the forwarded mail's plain-text body is `Hello,\n\nThe invoice is attached.\n\nRegards`

#### Scenario: A blank body keeps the default text

- **WHEN** a `FORWARD_PDF` rule carries a body made only of spaces and line breaks
- **THEN** the forwarded mail carries the default body text
