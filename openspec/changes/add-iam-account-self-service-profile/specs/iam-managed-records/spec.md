## MODIFIED Requirements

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
