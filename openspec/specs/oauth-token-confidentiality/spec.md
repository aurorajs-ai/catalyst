# oauth-token-confidentiality Specification

## Purpose

Guarantees that the stored value of an issued OAuth token (access or refresh) is readable only by
the server itself: no API read surface returns it, while the exact-value lookups that authenticate
the refresh and revoke flows keep working, and the token columns carry a bounded declared length.

## Requirements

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

### Requirement: The token output field is nullable so masking degrades to an absent value

The published GraphQL contract MUST declare the `token` output field of `OAuthAccessToken` and `OAuthRefreshToken` as nullable, so that a masked read yields an absent value instead of a contract violation.

A non-null output declaration over a masked property makes the GraphQL executor reject the whole
record with a non-null violation, propagating to the nearest nullable parent and nulling entire list
entries — turning a confidentiality guarantee into an availability defect. The persistence column
SHALL remain `NOT NULL`: the nullability change applies to the READ contract only, never to storage
or to any write contract.

The requirement is scoped to GraphQL because that is where the non-null declaration has a runtime
consequence. **Residual, accepted:** the REST response DTOs of both aggregates keep declaring
`token: string` under `@ApiProperty`, so Swagger documents an always-present string on a property
that a read never returns. NestJS does not validate response DTOs, so there is no runtime effect,
and the generator re-emits that shape on every regen — hand-patching it would create a permanently
recurring divergence. Closing it belongs to the generator, not here.

#### Scenario: Selecting the masked field yields null, not an error

- **WHEN** a client explicitly selects `token` on an access-token or refresh-token read
- **THEN** the field resolves to `null`
- **AND** the response carries no error and the sibling fields of the same record are intact

#### Scenario: Storage stays mandatory

- **WHEN** the persistence schema of either aggregate is inspected
- **THEN** the `token` column is `NOT NULL`
- **AND** a write that omits the token value is rejected

### Requirement: Server-side lookup by exact token value keeps authenticating the token flows

The system MUST keep resolving an OAuth token row by an exact match on its `token` value from server-side code, because the refresh grant and the revocation endpoint identify the presented credential that way.

A repository read that does not pass through the `@Format` pipeline SHALL still observe the raw
stored value — reading the value server-side stays unconditional. **Querying BY the property does
not**: since `masked-property-query-guard`, a `where`, `order`, or `aggregation` clause naming
`token` is rejected unless the call declares an explicit exemption naming that property, per the
`secret-property-type` requirement "server-side reads bypass masking; masking recurses through
relations". The refresh grant and the revocation endpoint each declare that exemption for the exact
lookup described below; no other server-side code needs one because none of it filters, sorts, or
aggregates by `token`. The value handed back to the client at issuance SHALL come from the token
signer, never from a database read.

#### Scenario: Refresh grant still rotates the token pair

- **GIVEN** a valid, unexpired, unrevoked refresh token
- **WHEN** the client presents it to the refresh grant
- **THEN** the row is found by its exact token value
- **AND** the old access and refresh tokens are revoked and a new pair is issued

#### Scenario: Revocation still finds the presented token

- **GIVEN** a valid refresh token
- **WHEN** the client presents it to the revocation endpoint
- **THEN** the row is found by its exact token value and both paired tokens are marked revoked

#### Scenario: The issuance response carries the real token

- **WHEN** any grant succeeds
- **THEN** the `access_token` and `refresh_token` of the response are the values produced by the
  signer for that request

### Requirement: The token columns carry a bounded declared length

The persistence contract MUST bound the `token` column of both aggregates with a declared maximum length that admits every token format the system issues, with headroom for a larger signing key and additional claims.

The bound SHALL be the declared value 2048, roughly 3.5 times the longest token the system issues
today (590 characters, the impersonation access token; see design D2), so that a signing key
rotation to a larger modulus, or an added claim, does not require a second migration. A write whose
token exceeds the declared length SHALL be rejected rather than silently truncated.

#### Scenario: Every issued token format fits

- **WHEN** any grant, including impersonation, issues a token pair
- **THEN** both values persist without truncation or error

#### Scenario: An over-long value is rejected

- **WHEN** a write presents a token value longer than the declared maximum length
- **THEN** the write is rejected

### Requirement: No generated frontend read surface renders a token

The generated frontend of `o-auth/access-token` and `o-auth/refresh-token` MUST NOT select, list, or render the `token` value — neither the aggregate's own property nor the one reached through a related aggregate.

Because the property is declared `secret`, this follows from the generator's own emission rules
(`secret-property-type`, requirement "a `secret` value never appears on any generated frontend read
surface") and SHALL therefore need no hand-written trim of any generated document. The pre-existing
hand-written trim SHALL be removed, so the generated output and the file on disk converge and the
divergence stops recurring on every regen.

#### Scenario: Fragments, columns and forms omit the token

- **WHEN** the frontend artifacts of either module are inspected
- **THEN** the `<Aggregate>Fields` fragment does not select `token`
- **AND** the list columns declare no `token` column
- **AND** the detail form declares no `token` control

#### Scenario: The relation column of the sibling module does not render a token

- **WHEN** the access-token list is inspected
- **THEN** its refresh-token relation column does not render the refresh token value

#### Scenario: No hand-written security trim remains

- **WHEN** the generated GraphQL documents of either module are inspected
- **THEN** no hand-written comment excludes a token field from a selection set
