## ADDED Requirements

### Requirement: Generated page headers carry the help action

The frontend templates SHALL emit, in the page header of every generated list and detail screen, a
help action bound to the route of that screen. The action SHALL render only when the compiled manual
has a chapter for that route and the user may read it, and SHALL open the contextual help panel of
that chapter.

#### Scenario: A generated screen with a chapter shows help

- **WHEN** the `iam` account list is generated and the manual has a chapter for its route
- **THEN** its page header shows the help action

#### Scenario: A generated screen without a chapter hides help

- **WHEN** a generated screen has no chapter in the compiled manual
- **THEN** its page header shows no help action

### Requirement: Generated screens carry stable `data-tour` targets

The frontend templates SHALL emit a `data-tour` attribute on the stable elements of every generated
screen: the page header, the help action, the main action of the header, the list filter, the data
table, and the form's save action. The value SHALL be derived from the bounded context, the module
and the element role (`<bc>.<module>.<role>`), so a guided tour targets it without depending on CSS
classes or the DOM structure. Existing generated files SHALL receive the attributes through the
`.origin` reconciliation of a regeneration, with no parallel module (HR-CODEGEN-001).

#### Scenario: A generated list exposes its targets

- **WHEN** the `iam` account module is generated
- **THEN** its list screen contains elements with `data-tour="iam.account.header"`,
  `data-tour="iam.account.filter"` and `data-tour="iam.account.table"`

#### Scenario: A generated form exposes its save target

- **WHEN** the `iam` account module is generated
- **THEN** its form contains an element with `data-tour="iam.account.save"`
