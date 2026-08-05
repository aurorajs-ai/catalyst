## MODIFIED Requirements

### Requirement: A stale template mirror fails CI

Continuous integration MUST fail when the committed template mirror no longer matches what the
packager would emit from the current `backend/`, `frontend/` and workspace root. The mirror was last
regenerated on 2026-07-14 and silently drifted across two consolidations; that drift is what this
requirement makes impossible to ignore. Freshness is necessary but **not sufficient**: a mirror can
match the packager's output exactly and still emit a project that does not compile, which is what
happened while this requirement was green. Whether the emitted scaffold actually builds is specified
by the `scaffold-build-verification` capability; this requirement covers freshness only, and the two
gates are complementary — neither substitutes for the other.

#### Scenario: A change that invalidates the mirror without regenerating it fails

- **WHEN** a pull request modifies a file under `backend/` or `frontend/` that the packager mirrors,
  and does not include the regenerated mirror
- **THEN** the drift check runs the packager, finds a difference against the committed mirror, and
  fails the pull request

#### Scenario: A regenerated mirror passes

- **WHEN** the same pull request includes the regenerated mirror
- **THEN** the drift check finds no difference and passes

#### Scenario: The check is deterministic across runs

- **WHEN** the packager runs twice over an unchanged tree
- **THEN** both runs produce byte-identical output, so the check cannot fail spuriously

#### Scenario: A fresh mirror is not evidence that the scaffold works

- **WHEN** the drift check passes because the mirror matches the packager's output
- **THEN** no conclusion is drawn about the emitted project compiling — that guarantee comes only from
  the `scaffold-build-verification` gate, which assembles the scaffold and builds it
