## ADDED Requirements

### Requirement: Current account degrades to a framework default without IAM

When no IAM bounded context is installed (clean scaffold / none-mode), the shell SHALL resolve
`CurrentAccountService` from a framework-default anonymous adapter in `@aurora` rather than from the
IAM-coupled adapter. The default adapter SHALL expose the same port contract (`displayName`, `email`
signals and a `load()` method), return an anonymous/blank identity, and perform no `iamMeAccount` query.
This keeps the dependency injection resolvable and the displayed identity non-fabricated when the
IAM-backed adapter is absent.

#### Scenario: No-IAM scaffold resolves the anonymous adapter
- **WHEN** the scaffold has no IAM bounded context and `CurrentAccountService` is injected
- **THEN** the framework-default anonymous adapter is provided
- **AND** `load()` issues no `iamMeAccount` query

#### Scenario: Sidebar shows a neutral anonymous identity without IAM
- **WHEN** the anonymous adapter backs `CurrentAccountService`
- **THEN** the sidebar renders blank/anonymous `displayName` and `email` rather than a fabricated user
