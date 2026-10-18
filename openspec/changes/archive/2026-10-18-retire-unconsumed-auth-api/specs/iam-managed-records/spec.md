## MODIFIED Requirements

### Requirement: Accounts and tenants record the module that manages them
`IamAccount` and `IamTenant` SHALL expose a nullable property `managedBy` (text, at most 64 characters). `null` SHALL mean that IAM itself manages the record. A non-null value SHALL name the module that manages the record. The property SHALL be returned by every read (detail, list, and the return value of a write) with its persisted value. `iam/role` SHALL NOT gain this property.

#### Scenario: A record created through the IAM API is IAM-managed
- **WHEN** an account or a tenant is created through the IAM GraphQL API
- **THEN** the persisted record has `managedBy = null`

#### Scenario: The property is readable
- **WHEN** a client reads an account or a tenant whose `managedBy` is `business-partner-portal`
- **THEN** the response carries `managedBy: "business-partner-portal"`

### Requirement: No client can write `managedBy`
`managedBy` SHALL be absent from every public write contract of account and tenant. The public write contracts are the GraphQL operations that remain: create and update-by-id of each aggregate (`iamCreateAccount`, `iamUpdateAccountById`, `iamCreateTenant`, `iamUpdateTenantById`). The REST CRUD of both aggregates and the bulk GraphQL operations (`iamUpdateAccounts`, `iamUpdateTenants`, `iamCreateTenants`) are retired, so no other public write contract exists. A client-supplied `managedBy` SHALL be rejected at document validation as an unknown field, naming the field, and SHALL never be persisted or silently dropped — the same client-read-only semantics the successor of BR-IAM-ACCOUNT-003 (to be promoted) applies to the derived account columns.

#### Scenario: A client-supplied managedBy on create is rejected
- **WHEN** a GraphQL client includes `managedBy` in the create input of an account or a tenant
- **THEN** the document fails validation as an unknown field naming `managedBy` and nothing is persisted

#### Scenario: A client-supplied managedBy on update is rejected
- **WHEN** a GraphQL client includes `managedBy` in the update-by-id input of an account or a tenant, or tries a bulk update, which no longer exists
- **THEN** the document fails validation as an unknown field naming `managedBy`, or the bulk operation does not exist, and nothing is persisted

#### Scenario: GraphQL does not accept the field in any input
- **WHEN** a GraphQL client includes `managedBy` in a create or update input of account or tenant
- **THEN** the document fails validation as an unknown field and the operation does not run

#### Scenario: No REST write route exists for either aggregate
- **WHEN** a client tries to create or update an account or a tenant by REST, carrying `managedBy` or not
- **THEN** the route does not exist and nothing is written

### Requirement: `managedBy` is set only by an in-process caller at creation
The single-record create of an account and of a tenant SHALL persist `managedBy` equal to the managing-module identity declared by the in-process caller of the write, or `null` when the caller declares none. The GraphQL transport SHALL never declare a managing-module identity, whatever the request contains. No operation SHALL change `managedBy` after creation.

#### Scenario: An in-process caller that declares an identity creates a managed record
- **WHEN** a server-side module creates a tenant declaring the identity `business-partner-portal`
- **THEN** the persisted tenant has `managedBy = "business-partner-portal"`

#### Scenario: A request cannot smuggle an identity through the transport
- **WHEN** a GraphQL request tries to carry a managing-module identity in any header or argument
- **THEN** the write runs with no declared identity: a create persists `managedBy = null`

### Requirement: Update and delete by id are reserved to the managing module
An update-by-id or delete-by-id of an account or a tenant SHALL be rejected with `409` and a translated error when the persisted record has a non-null `managedBy` that differs from the identity declared by the caller (including when the caller declares none). The rejection SHALL happen before anything is written. A record with `managedBy = null` SHALL remain writable by any authorized caller, including a managing module. The account owner's self-service profile operations (capability `iam-account-self-service`) are not update-by-id and SHALL NOT be subject to this reservation: the owner of a managed account may update their own profile, photo and password, while every administration write by id stays reserved.

#### Scenario: The IAM API cannot update a managed account
- **WHEN** an IAM admin updates by id an account whose `managedBy` is `business-partner-portal`
- **THEN** the request fails with `409` and the account is unchanged

#### Scenario: The IAM API cannot delete a managed tenant
- **WHEN** an IAM admin deletes by id a tenant whose `managedBy` is `business-partner-portal`
- **THEN** the request fails with `409` and the tenant still exists

#### Scenario: The managing module updates and deletes its own records
- **WHEN** the module that declares `business-partner-portal` updates or deletes by id an account or a tenant whose `managedBy` is `business-partner-portal`
- **THEN** the write succeeds

#### Scenario: A different managing module is rejected
- **WHEN** a caller declaring identity `other-module` updates a record whose `managedBy` is `business-partner-portal`
- **THEN** the request fails with `409` and nothing is written

#### Scenario: IAM-managed records stay writable
- **WHEN** an IAM admin updates or deletes by id a record whose `managedBy` is `null`
- **THEN** the write proceeds under the existing rules

#### Scenario: The owner of a managed account edits their own profile
- **GIVEN** an account whose `managedBy` is `business-partner-portal`
- **WHEN** that same account, authenticated, updates its own profile through `iamUpdateMeAccount`
- **THEN** the write succeeds and `managedBy` keeps its value

#### Scenario: The owner still cannot use the administration API on itself
- **GIVEN** an account whose `managedBy` is `business-partner-portal` and that holds `iam.account.update`
- **WHEN** it updates itself through `iamUpdateAccountById`
- **THEN** the request fails with `409` and nothing is written

## REMOVED Requirements

### Requirement: A bulk update or delete that touches a foreign-managed record fails as a whole
**Reason**: The bulk update and bulk delete of accounts and tenants (`iamUpdateAccounts`, `iamDeleteAccounts`, `iamUpdateTenants`, `iamDeleteTenants`) are retired on every layer: no transport exposes them and no backend code calls their application operations (measured 2026-10-18). With no bulk operation left, there is nothing for this guarantee to bind.
**Migration**: Update or delete each record by id (`iamUpdateAccountById`, `iamDeleteAccountById`, `iamUpdateTenantById`, `iamDeleteTenantById`), where the managed-record reservation still applies. A future bulk need declares the operation in the YAML and restores this guarantee in its handler.
