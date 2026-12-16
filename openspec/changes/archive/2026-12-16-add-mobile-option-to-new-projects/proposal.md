# Proposal

## Why

`catalyst new` cannot create a project with the mobile application, so a team that needs it (the first one migrates Orion) would copy `mobile/` by hand, and `catalyst upgrade` would never update it. The mobile base is merged (T-497), so the CLI can now deliver it.

## What Changes

- `catalyst new <app> --mobile <application-id> [--mobile-name <name>]` creates a project with `mobile/`, its root scripts, its workspace entries and the `catalyst-mobile` skill. Without `--mobile` the project is the same as today.
- The project lockfile records the choice in an optional `mobile` field (application identifier and name). `upgrade`, `add` and `pipeline` read it, so `mobile/` is updated only in projects that include it.
- The packager produces a mobile template next to the existing ones.
- The generated application has no example process and no reference to `fixture`. It shows the "no process" explanation and lets the user sign in with the OAuth application that the `identity` package already seeds.
- Each project has its own application name and identifier on Android and iOS.
- CI assembles and builds a project with mobile and one without it.

Out of scope: generating mobile screens from the YAML, and adding mobile to an existing project.

## Capabilities

### New Capabilities
- `cli-mobile-scaffold`: what the CLI creates when a project asks for the mobile application, and how that project identifies it.

### Modified Capabilities
- `mobile-application-shell`: generated projects receive the mobile workspace on request, instead of never.
- `bc-package-installation`: the lockfile declares the mobile application, and every render carries it.
- `scaffold-build-verification`: CI also verifies a project with the mobile application.

## Processes affected

None

## Business rules affected

- BR-OAUTH-AUTHCODE-008 — mantiene (the local return address relies on the ignored loopback port)
- BR-OAUTH-HUBSESSION-006 — mantiene (the post-logout address shares the origin of the registered redirect)

## Harness rules applicable

- HR-ARTIFACTS-001 — COMPLY: the mobile template is generated and committed, and the template drift check covers it.

## Impact

- `packages/cli/`: `new` command, lockfile contract, scaffold and project render, the three callers of the render, README, new `src/templates/mobile/`.
- `scripts/packager/`: new mobile step; `monorepo.mjs` also produces the mobile version of the shared root files.
- `mobile/`: the example process is wired in one file, and the shell tests no longer depend on it.
- `.github/workflows/`: `scaffold-build-check.yml`, `cli-template-drift-check.yml`.
- `.claude/skills/`: `catalyst-cli`, `catalyst-mobile`.
- A CLI older than this change rejects a lockfile with the `mobile` field, as it did with `pipeline`.
