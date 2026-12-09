## ADDED Requirements

### Requirement: A module definition is read only from `<module>.module.yaml`

Every CLI command that reads or writes a module definition MUST name the file
`blueprint/<bc>/<module>.module.yaml`, and MUST NOT read a file named `<module>.aurora.yaml`. This applies
to `catalyst generate`, the discovery of cross-bounded-context relations, the naming of a module's e2e
spec, and `catalyst sheets push`, `pull` and `diff`. When `catalyst generate` cannot find
`<module>.module.yaml`, it MUST fail before writing any file, naming the expected path. When
`<module>.aurora.yaml` exists in its place, the error MUST also name that file and `catalyst upgrade`
as the way to rename it. The root project configuration `aurora.yaml` and the package lockfile
`aurora.lock.yaml` are not module definitions and keep their names.

#### Scenario: Generation reads the new file name

- **WHEN** `blueprint/iam/account.module.yaml` exists and `catalyst generate back module --name=iam/account` runs
- **THEN** the module is generated from that file

#### Scenario: An old-named file fails visibly

- **WHEN** only `blueprint/iam/account.aurora.yaml` exists and
  `catalyst generate back module --name=iam/account` runs
- **THEN** the command fails before writing any file, and the error names
  `blueprint/iam/account.module.yaml` as missing, names `blueprint/iam/account.aurora.yaml`, and names
  `catalyst upgrade`

#### Scenario: Relation discovery ignores old-named files

- **WHEN** a bounded context folder holds `a.module.yaml` and `b.aurora.yaml`
- **THEN** cross-bounded-context relation discovery loads `a` and does not load `b`

#### Scenario: Sheets pull writes the new file name

- **WHEN** `catalyst sheets pull --bc iam` writes the module `account`
- **THEN** it writes `blueprint/iam/account.module.yaml`

#### Scenario: Sheets push and diff read the new file name

- **WHEN** `catalyst sheets push --bc iam` or `catalyst sheets diff --bc iam` runs over a folder that
  holds `account.module.yaml`
- **THEN** the module `account` is included, and a file named `*.aurora.yaml` in that folder is not
