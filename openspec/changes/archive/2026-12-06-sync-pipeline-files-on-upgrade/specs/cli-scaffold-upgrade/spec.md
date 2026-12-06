## ADDED Requirements

### Requirement: `catalyst upgrade` updates the declared pipeline set

When the lockfile declares a pipeline set, `catalyst upgrade` SHALL render that set from the running CLI together with the scaffold and the locked packages, so the merge brings the set's changes into the project: a pipeline file the project never changed takes the new content, and a pipeline file the project changed keeps its changes and receives only the set's own delta. When the lockfile declares no pipeline set, `catalyst upgrade` SHALL add no pipeline file to the project.

#### Scenario: A template fix reaches an untouched pipeline file

- **WHEN** the lockfile declares `pipeline: github/coolify`, the project never changed `frontend/Dockerfile`, and `catalyst upgrade` runs with a CLI whose set changes that file
- **THEN** after the merge `frontend/Dockerfile` equals the new CLI's version

#### Scenario: Project edits to a pipeline file survive

- **WHEN** the lockfile declares `pipeline: github/coolify`, the project changed one part of `.github/workflows/deploy.yml`, and the new CLI's set changes a different part of it
- **THEN** after the merge the file contains both the project's change and the set's change

#### Scenario: A project without a pipeline set receives none

- **WHEN** the lockfile has no `pipeline` field and `catalyst upgrade` runs
- **THEN** the `aurora/scaffold` commit holds no pipeline file and the project gains none of `.github/workflows/deploy.yml`, `backend/Dockerfile`, `backend/Dockerfile.dockerignore`, `frontend/Dockerfile` or `frontend/Dockerfile.dockerignore`
