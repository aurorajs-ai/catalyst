## ADDED Requirements

### Requirement: `catalyst upgrade` refuses a working tree with uncommitted changes

`catalyst upgrade` MUST refuse to run, changing nothing, when any tracked file of the working tree
has staged or unstaged changes. Its error MUST list the changed paths and tell the developer to
commit or stash them and run the command again. Untracked files MUST NOT count as changes.

#### Scenario: A modified tracked file stops the upgrade

- **WHEN** `catalyst upgrade` runs while a tracked file has an uncommitted modification
- **THEN** the command exits non-zero, names that file, tells the developer to commit or stash the
  changes, creates no commit, and renames no file

#### Scenario: Untracked files do not stop the upgrade

- **WHEN** `catalyst upgrade` runs in a working tree whose only changes are untracked files
- **THEN** the command proceeds as on a clean working tree

### Requirement: `catalyst upgrade` migrates module definition file names before the merge

Before rendering the scaffold, `catalyst upgrade` MUST run a module-file migration. The migration has
no version gate: it acts on whatever it finds and does nothing when it finds nothing. It MUST do
exactly these three things:

1. Rename, through git, every `blueprint/<bc>/<module>.aurora.yaml` to `blueprint/<bc>/<module>.module.yaml`.
2. In every tracked file, rewrite the two line shapes the code generator emits that name a module
   file with the old suffix, replacing only the suffix:
   - the header line `@source blueprint/<bc>/<module>.aurora.yaml`;
   - the field-schema doc line `Field schema for <Aggregate>, derived from blueprint/<bc>/<module>.aurora.yaml.`
   No other line MUST change, including a developer comment that names the old file.
3. For each file rewritten in step 2 that a module lock
   (`blueprint/<bc>/.locks/<scope>/<module>.lock.json`) lists, replace its stored `integrity` with the
   hash of the rewritten content ONLY when the stored `integrity` matched the file's content before
   the rewrite. Otherwise the stored `integrity` MUST stay unchanged.

When the migration changed anything, it MUST commit exactly those changes in one commit of its own,
before the scaffold is rendered and merged. When it changed nothing, it MUST create no commit. When a
`<module>.module.yaml` already exists next to the `<module>.aurora.yaml` it would replace, the
migration MUST stop before changing any file, naming both paths. In an installed project the
migration MUST NOT change any other file: the developer's documentation and comments stay as they are.

#### Scenario: Module definition files are renamed

- **WHEN** `catalyst upgrade` runs in a project that has `blueprint/iam/account.aurora.yaml`
- **THEN** after the command the project has `blueprint/iam/account.module.yaml` with the same content,
  `blueprint/iam/account.aurora.yaml` no longer exists, and git records the change as a rename

#### Scenario: The generated header names the new file

- **WHEN** a tracked generated file carries the line `* @source blueprint/iam/account.aurora.yaml`
- **THEN** after the migration that line reads `* @source blueprint/iam/account.module.yaml` and every
  other line of the file is unchanged

#### Scenario: The field-schema doc line names the new file

- **WHEN** a tracked field-schema file carries
  ` * Field schema for IamAccount, derived from blueprint/iam/account.aurora.yaml.`
- **THEN** after the migration that line ends in `blueprint/iam/account.module.yaml.`

#### Scenario: A developer comment naming the old file is not touched

- **WHEN** a tracked file carries a hand-written comment `see blueprint/iam/account.aurora.yaml`
- **THEN** after the migration that comment is unchanged

#### Scenario: An unmodified generated file keeps a matching lock

- **WHEN** a generated file's lock `integrity` equals the hash of its content before the migration
- **THEN** after the migration its lock `integrity` equals the hash of its rewritten content, and the
  next `catalyst generate` of that module overwrites it without producing an `.origin` file

#### Scenario: A modified generated file stays marked as modified

- **WHEN** a generated file's lock `integrity` differs from the hash of its content before the migration
- **THEN** after the migration its header is rewritten and its lock `integrity` is unchanged

#### Scenario: The migration commits before the merge

- **WHEN** the migration renames or rewrites at least one file
- **THEN** the checked-out branch gains one commit holding exactly those changes, and only then is the
  scaffold rendered and merged

#### Scenario: A migrated project is left alone

- **WHEN** `catalyst upgrade` runs in a project with no `*.aurora.yaml` module file and no generated
  line naming one
- **THEN** the migration changes no file and creates no commit

#### Scenario: A rerun picks up files that arrived later

- **WHEN** a project already migrated receives, through a merge, a new `blueprint/<bc>/<module>.aurora.yaml`
  and generated files whose header names it, and `catalyst upgrade` runs again
- **THEN** that file is renamed, those headers are rewritten, and their locks follow the integrity rule

#### Scenario: Both names for one module stop the migration

- **WHEN** a project has both `blueprint/iam/account.aurora.yaml` and `blueprint/iam/account.module.yaml`
- **THEN** the command exits non-zero naming both paths, and no file is renamed, rewritten or committed

## MODIFIED Requirements

### Requirement: `catalyst upgrade` names a missing scaffold branch

`catalyst upgrade` MUST refuse to run, changing nothing, when the repository has no `aurora/scaffold`
branch or the checked-out branch has no package lockfile, and its error MUST name what is missing — the
expected case for a project created before this capability, whose adaptation is manual. These checks
MUST run before the module-file migration, so a refused upgrade renames, rewrites and commits nothing.

#### Scenario: Project without the scaffold branch

- **WHEN** `catalyst upgrade` runs in a repository with no `aurora/scaffold` branch
- **THEN** the command exits non-zero, states that the `aurora/scaffold` branch is missing, and creates
  no commit

#### Scenario: Project without the package lockfile

- **WHEN** `catalyst upgrade` runs in a repository that has `aurora/scaffold` but whose checked-out
  branch has no package lockfile
- **THEN** the command exits non-zero, states that the package lockfile is missing, and creates no
  commit

#### Scenario: A refused upgrade does not migrate module files

- **WHEN** `catalyst upgrade` runs in a repository with no `aurora/scaffold` branch that has
  `blueprint/iam/account.aurora.yaml`
- **THEN** the command exits non-zero and `blueprint/iam/account.aurora.yaml` still exists, unrenamed
