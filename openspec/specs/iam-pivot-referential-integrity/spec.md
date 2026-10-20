# iam-pivot-referential-integrity Specification

## Purpose

Guarantees that the IAM pivots `permission-role` and `tenant-account` never hold a link whose permission,
role, tenant or account no longer exists, so a deleted record cannot leave a grant or a membership behind.

## Requirements

### Requirement: Pivot links follow the life of both ends

`iam_permission_role` SHALL have a foreign key from `permission_id` to `iam_permission.id` and from
`role_id` to `iam_role.id`; `iam_tenant_account` SHALL have a foreign key from `tenant_id` to
`iam_tenant.id` and from `account_id` to `iam_account.id`. Each of the four SHALL be declared
`ON DELETE CASCADE ON UPDATE CASCADE`, and each SHALL come from the pivot's YAML declaration
(`avoidConstraint: false`, `onDelete: cascade`, `onUpdate: cascade`), identical in both YAML copies of
the pivot. Other IAM pivots (`iam_role_account`) are not governed by this requirement. The privilege
guard of `BR-IAM-ROLE-003` (rejecting a permission id that resolves to nothing) SHALL stay in place:
it answers with the domain error before the database would reject the row.

#### Scenario: Deleting a permission removes its role links

- **GIVEN** a permission linked to one or more roles
- **WHEN** the permission is deleted
- **THEN** no row of `iam_permission_role` references it

#### Scenario: Deleting a role removes its permission links

- **GIVEN** a role linked to one or more permissions
- **WHEN** the role is deleted
- **THEN** no row of `iam_permission_role` references it

#### Scenario: Deleting an account or a tenant removes its memberships

- **GIVEN** an account that belongs to one or more tenants
- **WHEN** the account, or one of those tenants, is deleted
- **THEN** no row of `iam_tenant_account` references the deleted record

#### Scenario: A link to a missing record cannot be written

- **WHEN** a row is inserted into `iam_permission_role` or `iam_tenant_account` whose permission, role,
  tenant or account does not exist
- **THEN** the database rejects the insert

### Requirement: Existing orphan links are purged before the constraints are added

The migration that adds the four foreign keys SHALL be preceded, in the same deploy, by a migration that
deletes every row of `iam_permission_role` and `iam_tenant_account` whose referenced permission, role,
tenant or account does not exist. No other row SHALL be deleted.

#### Scenario: A database with orphans migrates

- **GIVEN** a database where `iam_permission_role` and `iam_tenant_account` hold orphan rows
- **WHEN** the pending migrations are applied
- **THEN** the orphan rows are deleted, the four foreign keys exist, and every non-orphan row is still
  present

#### Scenario: Zero orphans after the migration

- **WHEN** the orphans of both pivots are counted after the migrations ran on the development database
- **THEN** both counts are zero
