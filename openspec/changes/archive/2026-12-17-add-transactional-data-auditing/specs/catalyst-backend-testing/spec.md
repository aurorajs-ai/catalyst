# Spec Delta

## MODIFIED Requirements

### Requirement: SKILL.md provides synthesized templates for the write and read handler archetypes

The body of `SKILL.md` MUST include two synthesized unit-test templates anchored on real catalyst
handlers:

- **Write-handler template** anchored on `IamCreateTagHandler` (which uses
  `@EmitEvent('iam.tag.created')` +
  `@ApplySchema({ schema: IamTagFieldSchema, operation: 'create' })` over
  `main(payload, handlerMeta?)`). The template MUST include a mocked `EventEmitter2`, mocked
  `IamCreateTagService`, mocked `IamFindTagByIdService`, a faked `HandlerMeta` with `timezone` (and no
  `repositoryOptions.auditing`, which no longer exists), and at least one assertion about each of: the service mock call, the
  event emitter emit, and the returned entity. The template MUST include a note explaining the
  password-sanitize caveat for entities that have `type: 'password'` fields (e.g., IamUser) even
  though IamTag does not.
- **Read-handler template** anchored on `IamFindTagByIdHandler` (which uses
  `@Format(IamTagFieldSchema)` over `main(id, constraint?, handlerMeta?)`). The template MUST
  include at least two test cases: the happy path (service returns an entity, handler returns it)
  and the `NotFoundException` path (service returns null, handler throws).

Both templates MUST open with a `// SYNTHESIZED — reconcile when the first real test lands` comment
to mark their starting-point status.

#### Scenario: AI composes a test for a catalyst write handler

- **WHEN** the AI reads the write-handler template to test a handler similar to
  `IamCreateTagHandler`
- **THEN** the template shows the `TestingModule.createTestingModule` setup with mocks for the event
  emitter and services
- **AND** the template demonstrates faking `HandlerMeta` with `timezone` only
- **AND** the template contains no `repositoryOptions.auditing`
- **AND** the template includes an assertion on the event emitter mock

#### Scenario: AI composes a test for a read handler that throws on missing

- **WHEN** the AI reads the read-handler template to test a handler similar to
  `IamFindTagByIdHandler`
- **THEN** the template shows the `NotFoundException` case (service returns null → handler throws)
- **AND** the happy-path test mocks the service to resolve an entity and asserts the handler returns
  it
