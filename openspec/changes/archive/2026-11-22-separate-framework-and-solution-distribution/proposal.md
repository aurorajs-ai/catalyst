# Proposal

## Why

Every package, framework and solution alike, ships inside `@aurorajs.dev/catalyst-cli`, which is
public on npm: the 3.1.4 tarball carries 803 files of `production-planning` (client Tradichem) and
1538 of `business-partner-portal` (IAG7). Client code is published, and a solution change reaches its
project only through a CLI release (2026-11-16: Tradichem upgraded to 3.1.2 and missed the
`production-planning` changes of 13-16 November). This change closes T-414 acceptance criteria #1-#3.

## What Changes

- A written classification rule for packages: framework, framework solution, client solution
  (AC #1). Two questions in order: does any framework package need it (`requires` or a port)? Then it
  is framework, and framework never depends on a solution. Otherwise, what does it solve: a
  sector-independent capability is framework; a complete business process for a kind of business is a
  solution, framework solution when catalyst owns it and distributes it to several clients, client
  solution when the client owns it. The owner decides the classification.
- **BREAKING (manifest contract)** Every `blueprint/packages/<package>.yaml` declares a new mandatory
  field `kind: framework | framework-solution`; a framework solution also declares
  `repository: <git url>`. A manifest without `kind` fails validation, so the packager stops.
- The packager routes by `kind`: framework packages go to the CLI template mirror; a framework
  solution never does. At release, each framework solution is published to its own private git
  repository, tagged with the CLI version.
- The public CLI tarball carries only the monorepo scaffold, the harness and the framework packages:
  no `production-planning` and no `business-partner-portal` file (AC #2, checked with
  `npm pack --dry-run`).
- **BREAKING (lockfile contract)** `aurora.lock.yaml` accepts an object entry
  `{ name, source }` beside the plain names. `catalyst add <package> --from <repo-url>` writes it;
  `catalyst add` and `catalyst upgrade` fetch the package from `source` at the tag equal to
  `cliVersion` and render it together with the framework packages the CLI ships. The public CLI names
  no solution and no private URL.
- `catalyst generate` resolves the owner of a framework solution's bounded contexts without the CLI
  shipping it: a render writes each `source` entry's manifest to the project's
  `blueprint/packages/<name>.yaml`, and ownership reads the CLI's manifests plus that directory
  (design.md D9).
- `production-planning` leaves catalyst entirely: its backend and frontend source, its `blueprint/`
  bounded context, its manifest, its mirror, its packager tests, its CI steps and its specs. Its code
  already lives in Tradichem's repository; a measurement task first ports to it any catalyst-only
  change.
- `business-partner-portal` stays in catalyst as source (framework solution under development) and
  leaves the CLI mirror and tarball.
- Documentation of the solution lifecycle (AC #3): created with `catalyst new` in its own repository,
  updated with `catalyst upgrade` through `aurora/scaffold`, the team adapting the solution module on
  each update; for a framework solution, `catalyst add --from` and the repository tag. Plus the
  one-time manual migrations of Tradichem (drop `production-planning` from the lockfile) and IAG7
  (turn `business-partner-portal` into a `source` entry).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `bc-package-manifest`: adds the mandatory `kind` (and `repository` for a framework solution) with
  the classification rule; the packager routes by `kind` and publishes a framework solution to its
  repository; the published CLI carries no solution package.
- `bc-package-installation`: the lockfile accepts a `source` entry; `catalyst add --from` installs a
  framework solution from its repository; `add` and `upgrade` fetch each `source` entry at the tag
  equal to `cliVersion`; `catalyst generate` resolves ownership of a framework solution; the post-merge
  scenarios stop naming `production-planning`.
- `package-installer-cli`: removes the `production-planning` package requirement.
- `scaffold-build-verification`: removes the `production-planning` build requirement; the CI assembly
  no longer installs `production-planning` or `business-partner-portal`; the supplier-portal
  assembly installs the portal from its repository; the overlay check of the portal reads the
  published solution tree.
- `production-planning-modules`, `production-planning-operator-frontend`,
  `production-planning-production-flows`, `production-planning-realtime-dashboard`,
  `production-position-resource-assignment`: every requirement removed from catalyst; the behaviour
  lives on in Tradichem's repository.

## Non-goals

- One backlog dispatcher per solution repository (T-415).
- Inventory of installations (T-423).
- Offline deployment (T-424).
- Moving other client bounded contexts that are not packages (`lacrem`, `iag7`) out of catalyst: they
  are not in the tarball today.

## Processes affected

None changed. The `production-planning` catalog (`production-planning.prepare-master-data`,
`production-planning.plan-campaign`, `production-planning.record-production`) leaves catalyst with its
bounded context and stays, unchanged and `active`, in Tradichem's repository, which already holds
`blueprint/production-planning/processes.yaml`. The product still exists, so no process is `retired`.

## Business rules affected

None changed. The 25 rules of `production-planning` (`BR-PROD-EQUIPMENT-001..002`,
`BR-PROD-HEADER-001..009`, `BR-PROD-EVENT-001..004`, `BR-PROD-POSITION-001..010`) leave catalyst's
catalog with their bounded context and stay active in Tradichem's catalog; none is derogated or
extended. Measured: the four rule files differ between catalyst and Tradichem (catalyst carries extra
`Implementa` sections, e.g. `equipment.md`), so the measurement task ports catalyst's version to
Tradichem before the removal. `business-partner-portal` rules are untouched (they still travel with
the package, now through its repository).

## Harness rules applicable

- HR-ARTIFACTS-001 COMPLY: the CLI mirror stays tracked with its drift gate; the
  `business-partner-portal` and `production-planning` mirrors leave catalyst's index (`git rm`), so no
  tracked-without-gate copy remains; the solution repository tag is a release artifact like the npm
  tarball, produced at release, never a post-merge bot correcting drift (case 6).
- HR-BRIDGES-004 COMPLY: removing `@bridges/production-planning` and its provider deletes a port, its
  adapter and its two assembly points together; no other bounded context consumes the port.
- HR-BARRELS-002 COMPLY: the removal leaves `@bridges/providers/index.ts` and module barrels exposing
  contracts only; nothing new is added to them.
- HR-CODEGEN-001, HR-PERSISTENCE-001, HR-FLOWS-001, HR-ACL-001 COMPLY: they govern code under
  `@app/production-planning` that is deleted, not changed; no generated file is edited by hand.

## Impact

- CLI: `project-lockfile.ts` (contract), `package-manifest.ts` (contract), `package-manifest-loader.ts`,
  `install-package.handler.ts`, `upgrade.handler.ts`, `render-project.ts`,
  `bounded-context-ownership.ts`, `commands/add`, `generator/domain/config.ts` (`PACKAGES`), and every
  test helper that builds a manifest (they must declare `kind`).
- Packager: `lib/package-pipeline.mjs`, `publish.mjs` (`MANIFEST_PACKAGES`), the release chain
  (`scripts/release-cli.ts`, `scripts/release-helpers.ts`), packager tests.
- Catalyst source: removal of `production-planning` from `backend/`, `frontend/`, `blueprint/`,
  composition files, Drizzle aggregators, the monorepo's own `aurora.lock.yaml`, and a Drizzle
  migration dropping its tables in catalyst's database.
- CI: `scaffold-build-check.yml` drops two packages.
- Client projects: Tradichem and IAG7 each need a one-time manual migration on their next upgrade.
- External: one private git repository per framework solution (today one, for
  `business-partner-portal`).
