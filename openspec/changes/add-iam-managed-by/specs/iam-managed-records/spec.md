## Purpose

Lets another module own the IAM accounts and tenants it provisions: IAM records which module manages each row and refuses any update or delete of that row that does not come from that same module.

## ADDED Requirements

### Requirement: Accounts and tenants record the module that manages them
`IamAccount` and `IamTenant` SHALL expose a nullable property `managedBy` (text, at most 64 characters). `null` SHALL mean that IAM itself manages the record. A non-null value SHALL name the module that manages the record. The property SHALL be returned by every read (detail, list, and the return value of a write) with its persisted value. `iam/role` SHALL NOT gain this property.

#### Scenario: A record created through the IAM API is IAM-managed
- **WHEN** an account or a tenant is created through the IAM REST or GraphQL API
- **THEN** the persisted record has `managedBy = null`

#### Scenario: The property is readable
- **WHEN** a client reads an account or a tenant whose `managedBy` is `business-partner-portal`
- **THEN** the response carries `managedBy: "business-partner-portal"`

### Requirement: No client can write `managedBy`
`managedBy` SHALL be absent from every public write contract of account and tenant (create, create-many, update-by-id, bulk update) on REST and GraphQL. A client-supplied `managedBy` SHALL be rejected with `400` naming the field and SHALL never be persisted or silently dropped — the same client-read-only semantics BR-IAM-ACCOUNT-003 applies to the derived account columns.

#### Scenario: A client-supplied managedBy on create is rejected
- **WHEN** a REST client creates an account (or a tenant) with `managedBy` in the body
- **THEN** the request fails with `400` naming `managedBy` and nothing is persisted

#### Scenario: A client-supplied managedBy on update is rejected
- **WHEN** a REST client updates an account (or a tenant) by id, or in bulk, with `managedBy` in the body
- **THEN** the request fails with `400` naming `managedBy` and nothing is persisted

#### Scenario: GraphQL does not accept the field in any input
- **WHEN** a GraphQL client includes `managedBy` in a create or update input of account or tenant
- **THEN** the document fails validation as an unknown field and the operation does not run

### Requirement: `managedBy` is set only by an in-process caller at creation
The single-record create of an account and of a tenant SHALL persist `managedBy` equal to the managing-module identity declared by the in-process caller of the write, or `null` when the caller declares none. The REST and GraphQL transports SHALL never declare a managing-module identity, whatever the request contains. No operation SHALL change `managedBy` after creation.

#### Scenario: An in-process caller that declares an identity creates a managed record
- **WHEN** a server-side module creates a tenant declaring the identity `business-partner-portal`
- **THEN** the persisted tenant has `managedBy = "business-partner-portal"`

#### Scenario: A request cannot smuggle an identity through the transport
- **WHEN** a REST or GraphQL request tries to carry a managing-module identity in any header, body key or argument
- **THEN** the write runs with no declared identity: a create persists `managedBy = null`

### Requirement: Update and delete by id are reserved to the managing module
An update-by-id or delete-by-id of an account or a tenant SHALL be rejected with `409` and a translated error when the persisted record has a non-null `managedBy` that differs from the identity declared by the caller (including when the caller declares none). The rejection SHALL happen before anything is written. A record with `managedBy = null` SHALL remain writable by any authorized caller, including a managing module.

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

### Requirement: A bulk update or delete that touches a foreign-managed record fails as a whole
A bulk update or bulk delete of accounts or tenants SHALL be rejected with `409` and a translated error, writing nothing, when its filter matches at least one record whose non-null `managedBy` differs from the caller's declared identity. The system SHALL NOT narrow the filter to skip those records. The verdict SHALL NOT depend on any pagination (`limit`, `offset`) supplied by the caller in the query or the constraint.

#### Scenario: A bulk delete matching one managed tenant deletes nothing
- **WHEN** an IAM admin bulk-deletes tenants with a filter that matches three IAM-managed tenants and one tenant managed by `business-partner-portal`
- **THEN** the request fails with `409` and all four tenants still exist

#### Scenario: Caller-supplied pagination cannot hide a managed record
- **WHEN** an IAM admin bulk-updates accounts with a filter that matches a managed account and passes `constraint: { limit: 0 }` (or an `offset` past the managed row)
- **THEN** the request still fails with `409` and no account is updated

#### Scenario: A bulk write over IAM-managed records only succeeds
- **WHEN** an IAM admin bulk-updates accounts with a filter that matches only records with `managedBy = null`
- **THEN** the write proceeds under the existing rules

### Requirement: IAM screens show the origin and do not offer edit or delete on managed rows
The IAM account and tenant lists SHALL show `managedBy` as the record's origin. For a row whose `managedBy` is non-null, the row actions SHALL NOT offer Edit or Delete. The account detail SHALL NOT allow saving a record whose `managedBy` is non-null. Rows with `managedBy = null` SHALL keep their current actions.

#### Scenario: A managed account row hides edit and delete
- **WHEN** the account list renders a row whose `managedBy` is `business-partner-portal`
- **THEN** the row shows the origin and its actions menu offers neither Edit nor Delete

#### Scenario: A managed tenant row hides edit and delete
- **WHEN** the tenant list renders a row whose `managedBy` is `business-partner-portal`
- **THEN** the row shows the origin and its actions menu offers neither Edit nor Delete

#### Scenario: Opening a managed account detail by URL cannot save
- **WHEN** a user navigates directly to the edit route of an account whose `managedBy` is non-null
- **THEN** the detail shows the record as managed by that module and offers no save action

#### Scenario: IAM-managed rows keep their actions
- **WHEN** the account or tenant list renders a row whose `managedBy` is `null`
- **THEN** Edit and Delete are offered as today
