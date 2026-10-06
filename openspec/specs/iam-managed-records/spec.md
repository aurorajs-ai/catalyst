# iam-managed-records Specification

## Purpose
Lets another module own the IAM accounts and tenants it provisions: IAM records which module manages each row and refuses any update or delete of that row that does not come from that same module.

## Requirements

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
An update-by-id or delete-by-id of an account or a tenant SHALL be rejected with `409` and a translated error when the persisted record has a non-null `managedBy` that differs from the identity declared by the caller (including when the caller declares none). The rejection SHALL happen before anything is written. A record with `managedBy = null` SHALL remain writable by any authorized caller, including a managing module. The account owner's self-service profile operations (capability `iam-account-self-service`) are not update-by-id and SHALL NOT be subject to this reservation: the owner of a managed account may update their own profile, photo and password, while every administration write by id or in bulk stays reserved.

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

### Requirement: IAM screens show the origin and open a managed row in a read-only view
The IAM account and tenant lists SHALL show `managedBy` as the record's origin. For a row whose `managedBy` is non-null, the row actions SHALL offer a single View action in place of Edit and Delete; the account row's Impersonate action SHALL keep its own independent gating, unaffected by `managedBy`. Selecting View SHALL open the same detail surface Edit would open (the account detail page, or the tenant dialog), in read-only mode: it SHALL show the "managed by …" notice, every field SHALL be disabled, and no Save action SHALL be offered. The read-only lock SHALL be derived from the loaded record's `managedBy`, so opening that same detail surface directly (not through View) locks it identically. In that read-only mode, the button that closes without saving SHALL read the global `Back` key instead of `Cancel`, on both surfaces; the account detail page's breadcrumb SHALL read `View` in place of `Edit`. Rows with `managedBy = null` SHALL keep their current actions and an editable, saveable detail. In the account detail's read-only view, the password field, the repeat-password field and the password strength/requirements indicator SHALL NOT be rendered, since no Save is offered there; they SHALL keep rendering as today in every editable view (create and edit of an IAM-managed account).

#### Scenario: A managed account row offers only View
- **WHEN** the account list renders a row whose `managedBy` is `business-partner-portal`
- **THEN** the row shows the origin and its actions menu offers View, neither Edit nor Delete, and Impersonate follows its own gating

#### Scenario: A managed tenant row offers only View
- **WHEN** the tenant list renders a row whose `managedBy` is `business-partner-portal`
- **THEN** the row shows the origin and its actions menu offers View and neither Edit nor Delete

#### Scenario: View opens the account detail read-only
- **WHEN** a user selects View on an account whose `managedBy` is `business-partner-portal`
- **THEN** the account detail page opens showing the managed notice, every field disabled, and no Save button

#### Scenario: View opens the tenant dialog read-only
- **WHEN** a user selects View on a tenant whose `managedBy` is `business-partner-portal`
- **THEN** the tenant dialog opens showing the managed notice, every field disabled, and no Save button

#### Scenario: Opening a managed account detail by URL cannot save
- **WHEN** a user navigates directly to the edit route of an account whose `managedBy` is non-null
- **THEN** the detail shows the record as managed by that module, every field disabled, and offers no save action
- **AND** the read-only account view does not render the password field, the repeat-password field, or the password strength/requirements indicator

#### Scenario: IAM-managed rows keep their actions
- **WHEN** the account or tenant list renders a row whose `managedBy` is `null`
- **THEN** Edit and Delete are offered as today, and the opened detail is fully editable with a Save action

#### Scenario: A managed record's read-only view reads Back and View
- **WHEN** a user opens the account detail or the tenant dialog for a record whose `managedBy` is non-null
- **THEN** the button that closes without saving reads `Back` (not `Cancel`) on both surfaces, and the account detail page's breadcrumb reads `View` (not `Edit`)
