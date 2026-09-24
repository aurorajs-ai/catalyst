## ADDED Requirements

### Requirement: Groups and definitions carry the layout attributes the administrator controls

A `custom_field_group` SHALL declare:

- `isTab`, a non-null boolean whose column default is `false`: when `true`, the group renders in its own tab of the consuming entity's form (placement is owned by `custom-field-value-frontend`). The YAML declares `nullable: false`, so the generated create input requires it explicitly (`isTab: GraphQLBoolean!`) — the column default only reaches a row created outside that input (a migrated pre-existing row, a direct insert);
- `headerClasses`, a nullable string of CSS utility classes applied to the group's section header when the group is not a tab;
- `icon`, a nullable image URL of up to 2046 characters, shown next to the group's label. It is no longer an icon-set name;
- `sort`, whose NULL value places the group after every group with a `sort`, ties broken by `rowId`.

A `custom_field_definition` SHALL declare:

- `sort`, a nullable small unsigned integer that orders the definition inside its group, ascending, NULLs last, ties broken by `rowId`;
- `classes`, a nullable string of CSS utility classes merged over the definition's default width (merge owned by `custom-field-value-frontend`).

All five attributes SHALL be editable from the admin screens of their aggregate and SHALL be returned by the admin read API. Existing rows SHALL keep working after the change: `isTab` is `false` and every other new attribute is NULL.

#### Scenario: isTab must be sent explicitly on create

- **WHEN** an administrator opens the admin create form for a new `custom_field_group`
- **THEN** the `isTab` control starts unchecked (`false`), and submitting the form sends `isTab: false` explicitly — the generated create input declares `isTab: GraphQLBoolean!`, so a create call that omits `isTab` is rejected

#### Scenario: A group icon accepts an image URL

- **WHEN** an administrator saves a group with `icon` set to an `https://` image URL of 300 characters
- **THEN** the group is persisted and reading it back returns the same URL

#### Scenario: A definition is saved with its order and classes

- **WHEN** an administrator saves a definition with `sort: 2` and `classes: 'md:col-span-4 mb-4'`
- **THEN** reading the definition back returns `sort: 2` and `classes: 'md:col-span-4 mb-4'`

#### Scenario: Existing rows survive the migration

- **WHEN** the migration runs on a database with existing groups and definitions
- **THEN** every existing group has `isTab: false` and NULL `headerClasses`, and every existing definition has NULL `sort` and NULL `classes`
