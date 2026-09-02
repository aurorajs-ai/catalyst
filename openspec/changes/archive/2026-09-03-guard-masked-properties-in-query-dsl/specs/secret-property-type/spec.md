## MODIFIED Requirements

### Requirement: server-side reads bypass masking; masking recurses through relations

The read-side masking SHALL be enforced by the `secret` type handler's `format` returning `undefined`, applied through the `@Format` / `@ApplySchema` / `@Sanitize` decorators and recursed through `relation` entries by the schema-pipeline. A server-side flow reading the entity directly from the repository (bypassing `@Format`) SHALL still observe the raw stored value.

Reading the raw value stays unconditional. **Querying BY the property does not.** A repository read
whose statement REFERENCES a `secret` or `password` property — in `where`, in `order`, or in
`aggregation` — SHALL be rejected unless that call declares an explicit exemption naming the exact
property, per the `masked-property-query-guard` capability. Being server-side code is not itself
sufficient authorization: the exemption is declared per call, carries a written reason, and is
constructible only through the framework's single dedicated factory so the trusted call sites stay
greppable and auditable. A server-side flow that only needs to read the value after locating the row
by another column (an identifier, a username, a client code) needs no exemption and is unaffected.

#### Scenario: nested user secret is masked on a related read

- **WHEN** a handler eager-loads a relation whose target aggregate carries a `secret` property (e.g. `account.user`)
- **THEN** the nested `secret` field SHALL be absent (`undefined`) in the formatted response

#### Scenario: repository read returns the raw secret

- **WHEN** a server-side service reads the entity through the repository without a `@Format`-decorated handler
- **THEN** the raw stored `secret` value SHALL be readable for downstream computation (e.g. TOTP HMAC)

#### Scenario: a server-side filter on a secret property needs a declared exemption

- **WHEN** a server-side service filters a repository read by a `secret` or `password` property without declaring an exemption
- **THEN** the read SHALL be rejected
- **AND** the same read with an exemption naming that property SHALL succeed and resolve the exact row

#### Scenario: locating a row by another column then reading the raw value is unaffected

- **WHEN** a server-side service locates a row by a non-masked column and then reads the masked value from the returned row
- **THEN** no exemption SHALL be required
- **AND** the raw stored value SHALL be readable
