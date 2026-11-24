## MODIFIED Requirements

### Requirement: `catalyst upgrade` names a missing scaffold branch

`catalyst upgrade` MUST refuse to run, changing nothing, when the repository has no `aurora/scaffold`
branch or the checked-out branch has no package lockfile, and its error MUST name what is missing — the
expected case for a project created before this capability, whose adaptation is manual. A refused
upgrade renames, rewrites and commits nothing.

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

## REMOVED Requirements

### Requirement: `catalyst upgrade` migrates module definition file names before the merge

**Reason**: Every known project already names its module definitions `<module>.module.yaml` (measured
2026-11-24: zero `*.aurora.yaml` module files in catalyst, iag7 and tradichem), so the migration can
never act again, and the declaration folder moves to `blueprint/` with no backward compatibility.

**Migration**: None for known projects. A project that still holds `<module>.aurora.yaml` files renames
them by hand to `<module>.module.yaml` under `blueprint/<bc>/` before running a CLI of this version;
`catalyst generate` names the missing `.module.yaml` path until it does.
