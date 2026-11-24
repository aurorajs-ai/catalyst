## ADDED Requirements

### Requirement: The declaration folder is `blueprint/`, resolved from one constant

Every CLI command that reads or writes the project's declaration folder — module definitions, their
locks, guided actions, package manifests and sidecars — MUST resolve it from one constant valued
`blueprint`, relative to the project root. The CLI MUST NOT look for the folder under any other name.
When `blueprint/` does not exist, `catalyst generate` MUST fail before reading or writing any file,
with an error that names `blueprint/` and no other folder.

#### Scenario: Generation reads the blueprint folder

- **WHEN** `blueprint/iam/account.module.yaml` exists and `catalyst generate back module --name=iam/account` runs
- **THEN** the module is generated from that file and its lock is written to
  `blueprint/iam/.locks/back/account.lock.json`

#### Scenario: A missing blueprint folder fails plainly

- **WHEN** `catalyst generate back module --name=iam/account` runs in a directory with no `blueprint/`
  folder
- **THEN** the command exits non-zero before writing any file, and its error states that the
  `blueprint/` folder was not found

#### Scenario: The error never names another folder

- **WHEN** `catalyst generate` runs in a directory that has no `blueprint/` but has a folder holding
  `iam/account.module.yaml` under any other name
- **THEN** the command fails with the same error, and the error names no folder other than `blueprint/`

#### Scenario: Generated files name the blueprint source

- **WHEN** `catalyst generate back module --name=iam/account` writes a file that carries a `@source`
  header
- **THEN** that header reads `@source blueprint/iam/...`

## MODIFIED Requirements

### Requirement: A module definition is read only from `<module>.module.yaml`

Every CLI command that reads or writes a module definition MUST name the file
`blueprint/<bc>/<module>.module.yaml`, and MUST NOT read a file named `<module>.aurora.yaml`. This
applies to `catalyst generate`, the discovery of cross-bounded-context relations, the naming of a
module's e2e spec, and `catalyst sheets push`, `pull` and `diff`. When `catalyst generate` cannot find
`<module>.module.yaml`, it MUST fail before writing any file, naming the expected path. The root
project configuration `aurora.yaml` and the package lockfile `aurora.lock.yaml` are not module
definitions and keep their names.

#### Scenario: Generation reads the new file name

- **WHEN** `blueprint/iam/account.module.yaml` exists and `catalyst generate back module --name=iam/account` runs
- **THEN** the module is generated from that file

#### Scenario: An old-named file fails visibly

- **WHEN** only `blueprint/iam/account.aurora.yaml` exists and
  `catalyst generate back module --name=iam/account` runs
- **THEN** the command fails before writing any file, and the error names
  `blueprint/iam/account.module.yaml` as missing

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
