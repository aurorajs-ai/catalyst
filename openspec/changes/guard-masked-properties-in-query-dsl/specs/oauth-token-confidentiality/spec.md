## MODIFIED Requirements

### Requirement: An issued OAuth token is never returned by an API read surface

The system MUST NOT return the stored `token` value of `OAuthAccessToken` or `OAuthRefreshToken` under its declared property name, on any typed API read path — a GraphQL query field, a REST endpoint, or a nested relation sub-selection — regardless of the caller's permissions.

The masking SHALL be enforced server-side by declaring both properties as the `secret` property
type, whose read handler returns `undefined` (implements `secret-property-type`, requirement
"server-side reads bypass masking; masking recurses through relations"), and applied through the
`@Format` pipeline, which masks by the record's declared property key. A read surface that
enumerates tokens of another account therefore returns every other field and no token value under
its declared key. No per-permission exception exists for a declared field: there is no permission,
role or declared-field query shape that re-exposes the value.

Read paths that bypass the formatting pipeline MUST NOT exist for these two aggregates: the `getRaw`
operation SHALL remain excluded from both modules.

**The five Query-DSL vectors are now closed.** `@Format` masks by the OUTPUT KEY NAME of a record,
and the Aurora Query DSL lets a caller choose that key independently of the declared property. That
pairing gap — a GraphQL `aggregation` `as` alias onto a declared field, the untyped GraphQL
`paginate` (`rows: [JSON]!`) shape with any alias, a REST `.../get` request with an arbitrary `as`
key, a `where` `iLike` prefix filter used as an oracle, and an accepted `order` on the masked field —
SHALL be refused at the repository read seam by the `masked-property-query-guard` capability, which
rejects any reference to a `secret` or `password` property from a statement's `where`, `order` or
`aggregation` on every read operation. A caller holding `oAuth.accessToken.get`,
`oAuth.refreshToken.get` or `iam.user.get` therefore receives a translated 403 instead of the raw
value. This closes the residual exposure previously recorded here and in
`BR-OAUTH-ACCESSTOKEN-001` (case rows 7-11).

**What remains outside this requirement**, per the `masked-property-query-guard` capability's own
scoping requirement: the guard rejects query REFERENCES, it does not mask returned values. A read
operation that returns unformatted rows would still expose the stored `token`; none is enabled on
either aggregate, which is why the `getRaw` exclusion above stays load-bearing. Guard coverage also
depends on the aggregate being present in the declared registry — a fail-open boundary closed by a
static check in continuous integration, not at runtime.

#### Scenario: Listing another account's access tokens returns no token value

- **GIVEN** a caller holding the `oAuth.accessToken.get` permission
- **WHEN** the caller queries the access tokens of a different account and selects `token`
- **THEN** every returned record carries its other fields
- **AND** no returned record carries a usable `token` value

#### Scenario: A nested relation does not leak the paired token

- **WHEN** a read of `OAuthAccessToken` eager-loads its `refreshToken` relation
- **THEN** the nested record carries no `token` value
- **AND** the same holds for `OAuthRefreshToken` eager-loading its `accessToken` relation

#### Scenario: No raw read path exists

- **WHEN** the API surface of `o-auth/access-token` and `o-auth/refresh-token` is inspected
- **THEN** neither module exposes a `getRaw` operation

#### Scenario: An aggregation alias no longer routes the token past masking

- **GIVEN** a caller holding only `oAuth.accessToken.get`
- **WHEN** the caller aggregates `token` under any `as` alias, on `get` or on `paginate`, over GraphQL or REST
- **THEN** the request is rejected with a translated 403
- **AND** no response field carries the stored `token` value

#### Scenario: The prefix oracle and the order clause are refused

- **WHEN** the same caller filters with `where: { token: { iLike: '<prefix>%' } }` or sorts with `order: [{ field: 'token' }]`
- **THEN** each request is rejected with a translated 403
- **AND** the response does not differ between a correct and an incorrect prefix
