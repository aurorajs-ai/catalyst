## MODIFIED Requirements

### Requirement: The TOTP secret is encrypted at rest and never leaves the API after enrollment

The system SHALL store `twoFactorAuthenticationSecret` only as ciphertext produced with the framework's
RSA key pair, and SHALL decrypt it only server-side at verification time. Every API read SHALL mask it
(implements the successor of BR-IAM-USER-001), and it SHALL NOT be referenceable from `where`, `order` or
`aggregation` in any read that exposes the user, which after the retirement of the `iam/user` API are the
account reads that nest it (successor of BR-IAM-USER-002, to be promoted). The plaintext secret SHALL leave the backend exactly once: in the
response of the enrollment step that generated it, so the user can scan the QR code or type the secret.
The recovery codes and the sign-in challenge SHALL likewise be stored only as SHA-256 digests in masked
columns.

#### Scenario: The stored secret is ciphertext

- **WHEN** a user completes the enrollment step and the `iam_user` row is read directly from the database
- **THEN** `two_factor_authentication_secret` is not the base32 secret returned to the user
- **AND** decrypting it with the framework's private key yields that base32 secret

#### Scenario: No read returns the secret

- **WHEN** an administrator with `iam.account.get` reads an account whose nested user has active 2FA
- **THEN** `twoFactorAuthenticationSecret`, the recovery codes and the challenge digest are absent or null in the response

#### Scenario: Filtering by the secret is forbidden

- **WHEN** a client queries accounts with a `where` on `user.twoFactorAuthenticationSecret`
- **THEN** the request is refused with a 403 forbidden error before reading any row

### Requirement: The generic user write paths cannot write the 2FA fields

The generic write inputs SHALL NOT declare, in the account create/update inputs and the user input nested in
them over GraphQL, `isTwoFactorAuthenticationEnabled`, `twoFactorAuthenticationSecret` nor any of the new 2FA columns, and
no write over the transports that remain (`iamCreateAccount`, `iamUpdateAccountById`) SHALL change a stored 2FA value. The `iam/user`
generic write operations over GraphQL and REST are retired, so no direct user write contract exists. The flag SHALL remain readable. The only writers of these fields are the operations of this
capability and the sign-in second factor. Successor of BR-IAM-USER-009 (to be promoted).

#### Scenario: GraphQL input rejects the flag

- **WHEN** a client sends `isTwoFactorAuthenticationEnabled` inside the `user` of `iamUpdateAccountById`
- **THEN** the request fails document validation and nothing is written

#### Scenario: GraphQL input rejects the secret

- **WHEN** a client sends `twoFactorAuthenticationSecret` inside the `user` of `iamUpdateAccountById`
- **THEN** the request fails document validation and the stored secret is unchanged

#### Scenario: REST body with the secret is refused

- **WHEN** a client posts to the former REST user update-by-id endpoint a body carrying `twoFactorAuthenticationSecret`
- **THEN** the route does not exist, the request is refused and the stored secret is unchanged

#### Scenario: No generic user write mutation exists

- **WHEN** a client calls the `iamUpdateUserById` mutation
- **THEN** it does not exist, so no request through it can change a stored 2FA value

#### Scenario: The flag stays readable

- **WHEN** an administrator reads an account with its user
- **THEN** `user.isTwoFactorAuthenticationEnabled` is present with its stored value
