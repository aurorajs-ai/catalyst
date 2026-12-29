# @aurorajs.dev/catalyst-cli

Command-line tool that creates, generates and deploys Aurora Catalyst projects.

[![oclif](https://img.shields.io/badge/cli-oclif-brightgreen.svg)](https://oclif.io)
[![Version](https://img.shields.io/npm/v/@aurorajs.dev/catalyst-cli.svg)](https://www.npmjs.com/package/@aurorajs.dev/catalyst-cli)
[![Downloads/week](https://img.shields.io/npm/dw/@aurorajs.dev/catalyst-cli.svg)](https://www.npmjs.com/package/@aurorajs.dev/catalyst-cli)

<!-- toc -->
* [@aurorajs.dev/catalyst-cli](#aurorajsdevcatalyst-cli)
* [Usage](#usage)
* [Commands](#commands)
* [Command Topics](#command-topics)
* [Create a project with the mobile application](#create-a-project-with-the-mobile-application)
* [Adopt an installed project](#adopt-an-installed-project)
* [Adopt existing pipeline files](#adopt-existing-pipeline-files)
* [Package kinds and solutions](#package-kinds-and-solutions)
* [Leave a package the CLI no longer ships](#leave-a-package-the-cli-no-longer-ships)
* [Retirement of the authorization-code package](#retirement-of-the-authorization-code-package)
* [Upgrade to the browser session](#upgrade-to-the-browser-session)
* [Install a framework solution from its repository](#install-a-framework-solution-from-its-repository)
* [Sheets (Google Sheets Sync)](#sheets-google-sheets-sync)
* [List configured bounded contexts](#list-configured-bounded-contexts)
* [Validate connection to a spreadsheet](#validate-connection-to-a-spreadsheet)
* [Push YAML schemas to Google Sheets](#push-yaml-schemas-to-google-sheets)
* [Pull from Google Sheets to YAML files](#pull-from-google-sheets-to-yaml-files)
* [Show differences between YAML and Sheets](#show-differences-between-yaml-and-sheets)
* [Deploy](#deploy)
* [Deploy all environments](#deploy-all-environments)
* [Deploy only dev](#deploy-only-dev)
* [Dry run — show what would be pushed without executing](#dry-run--show-what-would-be-pushed-without-executing)
* [Custom config path](#custom-config-path)
* [Provision Setup](#provision-setup)
* [Provision all environments](#provision-all-environments)
* [Provision only dev](#provision-only-dev)
* [Also upgrade every installed package (can restart Docker, Coolify and the applications)](#also-upgrade-every-installed-package-can-restart-docker-coolify-and-the-applications)
* [Read-only drift check](#read-only-drift-check)
* [Deploy to Coolify](#deploy-to-coolify)
* [edit .env.prod, then:](#edit-envprod-then)
* [declare aurora.yaml, create the age key and .sops.yaml, write backend/.env.prod](#declare-aurorayaml-create-the-age-key-and-sopsyaml-write-backendenvprod)
* [License](#license)
<!-- tocstop -->

# Usage

The CLI requires Node.js 24.15 or later in the 24 line, or Node.js 26 or later. Node.js 25 is not supported. Check yours with `node --version`, then install with an explicit `@latest`:

```sh
npm install -g @aurorajs.dev/catalyst-cli@latest
```

Without `@latest`, npm on an unsupported Node.js silently installs the newest **older** CLI that accepts it (on Node.js 22, version 7.0.0). With `@latest`, npm installs the current version and prints an `EBADENGINE` warning instead: upgrade Node.js before you use the CLI.

<!-- usage -->
```sh-session
$ npm install -g @aurorajs.dev/catalyst-cli
$ catalyst COMMAND
running command...
$ catalyst (--version)
@aurorajs.dev/catalyst-cli/10.0.0 darwin-arm64 node-v26.13.0
$ catalyst --help [COMMAND]
USAGE
  $ catalyst COMMAND
...
```
<!-- usagestop -->

# Commands

<!-- commands -->
# Command Topics

* [`catalyst add`](docs/add.md) - Add an Aurora package to an existing project through its "aurora/scaffold" branch.
* [`catalyst ai`](docs/ai.md) - AI provider configuration sync (CLAUDE.md, AGENTS.md, skills symlinks)
* [`catalyst autocomplete`](docs/autocomplete.md) - Display autocomplete installation instructions.
* [`catalyst backup`](docs/backup.md) - List, take and restore the backup copies of a Coolify environment
* [`catalyst deploy`](docs/deploy.md) - Deploy Aurora projects
* [`catalyst env`](docs/env.md) - Encrypt/decrypt environment files with SOPS
* [`catalyst generate`](docs/generate.md) - Generate a module's source code from its YAML definition, or an agent's from its .agent file.
* [`catalyst help`](docs/help.md) - Display help for catalyst.
* [`catalyst keys`](docs/keys.md) - Generate RSA private key and public key (defaults to ./backend/.keys, or the pair of one deployment environment with --env)
* [`catalyst new`](docs/new.md) - Create a new Aurora monorepo project.
* [`catalyst origin`](docs/origin.md) - Manage `.origin` files emitted by `catalyst generate`
* [`catalyst pipeline`](docs/pipeline.md) - Install a deploy workflow and its supporting files through the "aurora/scaffold" branch (interactive).
* [`catalyst plugins`](docs/plugins.md) - List installed plugins.
* [`catalyst provision`](docs/provision.md) - Provision Aurora project infrastructure (DNS + Hosting + CI/CD)
* [`catalyst sheets`](docs/sheets.md) - Bidirectional sync between Aurora YAML schemas and Google Sheets
* [`catalyst upgrade`](docs/upgrade.md) - Merge the current scaffold and the locked packages into an installed project through its "aurora/scaffold" branch.

<!-- commandsstop -->

# Create a project with the mobile application

```bash
catalyst new orion --mobile com.aurora.orion --mobile-name "Orion"
```

`--mobile <application-id>` adds the mobile application to the project: the `mobile/` workspace, its root scripts (`mobile:dev`, `mobile:build`, `mobile:test`), its workspace entries and the `catalyst-mobile` skill, all in the `aurora/scaffold` commit. Without it the project holds none of them.

- **Identifier.** Two or more dot-separated segments, each starting with a letter and holding only letters and digits (`com.aurora.orion`). It is the Android application id and the iOS bundle identifier. It is permanent once the application is published.
- **Name.** `--mobile-name` is the name the device shows; it requires `--mobile`, must be single-line text without control characters, and defaults to the project folder name. Any text is valid: the CLI escapes it for each native, web and configuration file.
- **Validation.** Both values are validated before anything is written; a wrong one exits non-zero and creates no folder.
- **Android namespace.** Only the application id changes. The `namespace` and the Java package stay `dev.aurorajs.mobile`.

The choice is recorded in `aurora.lock.yaml`, and the lockfile is the only thing the CLI reads to decide it:

```yaml
mobile:
  id: com.aurora.orion
  name: Orion
```

Every render of `catalyst upgrade`, `catalyst add` and `catalyst pipeline` carries the declared application with that identifier and name, so a change in the mobile template reaches `mobile/` through the three-way merge: a file the project never changed takes the new content, and a file it changed keeps its edits (the processes the project registers in `mobile/src/app/processes/project-processes.ts` included). A lockfile without the field renders no mobile file, script or skill, even when the project holds its own `mobile/` folder; the CLI never infers the application from the files present. Renaming the project folder does not rename the application.

The option belongs to `catalyst new`: there is no command that adds the mobile application to an existing project. The application generates its GraphQL types from the project backend, so run `catalyst add identity` before `pnpm mobile:build` or `pnpm mobile:test`.

# Adopt an installed project

`catalyst add` and `catalyst upgrade` read the installed packages only from `aurora.lock.yaml` at the project root, and merge through the `aurora/scaffold` branch. A project created before the lockfile has no `aurora.lock.yaml`, so both commands refuse with `aurora.lock.yaml not found at the project root`. Adopt it once, by hand; there is no adoption command. Pick the path by what the project has installed:

| The project has | Path | Example |
| --- | --- | --- |
| No package installed (`backend/src/@app` holds only `.gitkeep`) | A: empty lockfile | `acme-business-partner-portal` |
| Packages installed by an older CLI | B: `git merge -s ours` | `globex-pp-aurora` |

Both paths need `aurora/scaffold` to exist locally (`git branch --list aurora/scaffold`; a fresh clone gets it with `git fetch origin aurora/scaffold:aurora/scaffold`), `main` checked out with no changes other than install and codegen output (such as `pnpm-lock.yaml` or `backend/src/@api/graphql.ts`, tracked or not; the post-merge steps rewrite it, so commit it after the upgrade), and the current CLI installed (`npm install -g @aurorajs.dev/catalyst-cli`).

## Path A: empty lockfile

1. Read the CLI version: `catalyst --version` prints `@aurorajs.dev/catalyst-cli/<version> ...`.
2. Write `aurora.lock.yaml` at the project root with exactly this content, `<version>` being the number from step 1:

   ```yaml
   cliVersion: <version>
   packages: []
   ```

   The next render writes the same bytes, so the merge adds the file once, without a conflict.
3. Commit it: `git add aurora.lock.yaml && git commit -m "chore(scaffold): add the package lockfile"`.
4. Run `catalyst upgrade`. It renders the scaffold of the running CLI, commits it on `aurora/scaffold` and runs `git merge --no-edit aurora/scaffold`. After a clean merge it runs the post-merge steps itself: dependency install, GraphQL types and the business-rules index. Their output (`pnpm-lock.yaml`, `backend/src/@api/graphql.ts`, `blueprint/business-rules-index.json`, `docs/business-rules/INDEX.md`) is never part of the scaffold commit.
5. On conflicts the command exits non-zero and leaves the merge in progress. The composition files (the ones whose header says `@aurora-catalyst-generated`, such as `backend/src/app.module.ts`) are now generated, so a conflict there means the project edited them: take the generated side and move your lines into `project.composition.ts` (`backend/src/project.composition.ts`, `frontend/src/app/project.composition.ts`), which a render never rewrites. Then `git add`, `git commit` and run the post-merge steps the command printed. To discard the attempt: `git merge --abort`.
6. Push both branches: `git push origin main aurora/scaffold`.

## Path B: `git merge -s ours`

The project already holds package files that `aurora/scaffold` does not. Git cannot compute a three-way merge without a base that contains them, so you build that base by hand and mark it as merged without taking its content.

> **Warning: render the base with the CLI version that installed the packages.** The base is what the next `catalyst upgrade` diffs against. A base rendered with another version makes that diff wrong: content the project never received is treated as already merged, or the project's own code is treated as new. Find the version before step 1: it is the one that ran `catalyst add` for each package (`git log --format='%h %ad %s' --date=short -- backend/src/@app/<package>` gives the date; the `chore(scaffold): catalyst-cli <version>` commits on `aurora/scaffold` give the versions in use). If the packages were installed by different versions, stop: this guide does not cover that case.

Below, `V` is that version. Use the package names `catalyst add` accepted in `V`: a package pulls in its requirements (`identity` brings `tools`).

1. Render the base outside the project, with the CLI at version `V`:

   ```sh
   cd ..
   npx -y @aurorajs.dev/catalyst-cli@V new base
   cd base
   npx -y @aurorajs.dev/catalyst-cli@V add <package>   # once per installed package
   ```

2. Write `aurora.lock.yaml` in `base/`: `cliVersion` is `V` and `packages` lists every installed package, requirements included, one per line, sorted alphabetically (the CLI writes it that way). For `globex-pp-aurora`:

   ```yaml
   cliVersion: 2.1.0
   packages:
     - identity
     - reporting
     - tools
   ```

3. Commit the base as a child of the `aurora/scaffold` tip, from the project root, through a temporary index so `main` and its working tree stay untouched. Install and codegen output that the scaffold never holds stays out:

   ```sh
   cd ../<project>
   PREV=$(git rev-parse aurora/scaffold) && echo "previous tip: $PREV"
   export GIT_INDEX_FILE=$(mktemp -u)
   git --work-tree=../base add -A
   git rm -q -f --cached --ignore-unmatch pnpm-lock.yaml backend/src/@api/graphql.ts \
     blueprint/business-rules-index.json docs/business-rules/INDEX.md
   COMMIT=$(git commit-tree "$(git write-tree)" -p aurora/scaffold -m "chore(scaffold): catalyst-cli V with its packages")
   git update-ref refs/heads/aurora/scaffold "$COMMIT" "$PREV"
   unset GIT_INDEX_FILE
   ```

   Keep `$PREV`: `git update-ref refs/heads/aurora/scaffold <previous tip>` restores the branch.

4. Check that the package trees are identical on `main` and on the base. The package trees are the paths each locked package declares under `backend.paths` and `frontend.paths` in its `package.yaml`. Read them from the CLI you run `catalyst upgrade` with (a CLI older than the lockfile ships none); `M` below assumes a global npm install:

   ```sh
   M="$(npm root -g)/@aurorajs.dev/catalyst-cli/dist/templates/backend/packages"
   for p in identity reporting tools; do   # the lockfile's packages
     awk '/^backend:/{h="backend"} /^frontend:/{h="frontend"} /^    - (src|test|public)\//{print h"/"$2}' "$M/$p/package.yaml"
   done | xargs git diff --stat main aurora/scaffold --
   ```

   **The output must be empty.** If it is not, do not merge. Read each hunk:

   - The base holds older or newer package content than `main`: the base was rendered with the wrong version. Restore the branch (`git update-ref refs/heads/aurora/scaffold <previous tip>`), find the right `V` and repeat from step 1.
   - The hunk is an edit the project made on purpose to a package file: it is not a base error and `-s ours` keeps it. Continue only after confirming that every remaining hunk is such an edit; the next upgrade reports them as local changes.

5. Merge the base without taking its content: `git merge -s ours --no-edit aurora/scaffold`. `main` keeps its tree and `aurora/scaffold` becomes an ancestor of it.
6. Commit the lockfile on `main`, with the bytes the base holds: `git show aurora/scaffold:aurora.lock.yaml > aurora.lock.yaml && git add aurora.lock.yaml && git commit -m "chore(scaffold): add the package lockfile"`.
7. Run `catalyst upgrade` with the current CLI. It renders the scaffold plus the locked packages at the current version and merges. Every composition file is rewritten as generated, so expect conflicts on the files the project edited.
8. Resolve each conflict taking the generated side, and move the project's own registrations (modules, providers, routes, navigation) into `project.composition.ts` of each stack. Then `git add`, `git commit` and run the post-merge steps the command printed (on conflict it names them without running them), and commit the tracked output they change. The order of entries inside a generated file is not a registration: a reordering the project made there is lost. To discard the attempt: `git merge --abort`.
9. Push both branches: `git push origin main aurora/scaffold`.
10. Remove the scratch project: `rm -rf ../base`.

# Adopt existing pipeline files

A project that already holds the files of a pipeline set (`.github/workflows/deploy.yml`, the Dockerfiles) has no `pipeline` field in `aurora.lock.yaml`, so `catalyst upgrade` renders none of them and a template fix never reaches it. The CLI never infers the set from the files present: the lockfile declares it. Adopt it once:

1. If the lockfile is behind, run `catalyst upgrade` first: `catalyst pipeline` refuses when the running CLI differs from `cliVersion`.
2. Run `catalyst pipeline` and choose the set. It records `pipeline: github/coolify` in the lockfile, commits the set on `aurora/scaffold` and merges it. `aurora/scaffold` has no base for these files yet, so git merges them as two additions of the same path: a file identical to the set merges cleanly, a file that differs conflicts once.
3. On conflicts the command exits non-zero and leaves the merge in progress. Resolve each file (keep the project's edits where they are intended), then `git add` and `git commit`. To discard the attempt: `git merge --abort`.
4. Push both branches: `git push origin main aurora/scaffold`.

From then on `catalyst upgrade` merges the set's changes three-way. To restore a file to the set's rendering: `git checkout aurora/scaffold -- <path>`.

# Package kinds and solutions

A package is one of three kinds. "Solution" here names a package kind; it is not the "solution" of the `framework-solution-boundary` spec, which means the application in `backend/src/@app/` that consumes `packages/core-back`.

| Kind | Where it ships | Who owns it | How a project gets it |
| --- | --- | --- | --- |
| `framework` | The public CLI tarball | catalyst | `catalyst add <package>` |
| `framework-solution` | Its own private git repository, tagged with the CLI version; never the CLI | catalyst, distributed to several clients | `catalyst add <package> --from <repository-url>` |
| client solution | Its client's repository; catalyst holds no manifest for it | the client | It is the project's own code |

The manifest's `kind` field and the rule that decides the kind are in `src/generator/domain/README.md`.

## A client solution

A client solution is a project created with `catalyst new` in its own repository. Its bounded contexts are project-owned: no manifest lists them, so no render writes them and `catalyst generate` registers them in `project.composition.ts`.

`catalyst upgrade` brings it to the running CLI version through `aurora/scaffold`: it renders the scaffold plus the packages in `aurora.lock.yaml` and merges the result (`catalyst upgrade --help` lists the steps). The render never touches the project's own modules, so the team adapts them to whatever the new version changed and resolves the conflicts the merge reports in the files both sides edited.

The render also writes the `*.module.yaml` of every installed package to `blueprint/<bc>/`, so a project module can relate to a package bounded context and `catalyst generate` resolves the target. Running `catalyst generate` on a package-owned module is possible, and it is the developer's declared choice. `catalyst generate back` rewrites the shipped `*.module.yaml`, so a later upgrade that changes that file merges against the rewrite. The render ships no `.locks/`, so `--force` overwrites the package code with no `.origin` to review; without `--force` existing files are skipped. The ownership guard skips its composition registration (except the field schema of an aggregate the manifest does not declare).

## A framework solution

A framework solution is a package that catalyst owns and that the public CLI does not ship. Its repository has the CLI template layout (`backend/packages/<name>/package.yaml`, the code under `backend/` and `frontend/`, and the business-rules, manual, module-definitions, agents and navigation i18n sidecars), is tagged with the CLI version literally (`3.2.0`) at every CLI release, and holds exactly one package (`scripts/packager/README.md`, "Releasing framework solutions").

Install it from the root of the project, on the branch that should receive it:

```sh
catalyst add <package> --from <repository-url>
```

- `<repository-url>` is the `repository` of the package's manifest. The CLI names no repository: the project always supplies the URL.
- The CLI clones it at the tag equal to the `cliVersion` of `aurora.lock.yaml`, with your own git credentials. A failed fetch or a missing tag stops the command before anything is written.
- The package name must not be one the CLI ships, and the running CLI must equal `cliVersion` (otherwise run `catalyst upgrade` first).
- The command records the package in `aurora.lock.yaml` as a `{ name, source }` entry and writes its manifest to `blueprint/packages/<name>.yaml`, which `catalyst generate` reads to know the package's bounded contexts without network access. Never edit that file: the next render rewrites it.

```yaml
packages:
  - identity
  - name: business-partner-portal
    source: <repository-url>
```

From then on `catalyst upgrade` and `catalyst add` fetch every `source` entry at the version they render with, so the repository must carry a tag for each CLI release a project upgrades to. A package the project locks by bare name that the CLI no longer ships is migrated once, by hand: "Install a framework solution from its repository" below.

# Leave a package the CLI no longer ships

A package the CLI stopped shipping leaves its files in the project, but the new CLI refuses to upgrade a lockfile that still locks it, and a render without it drops its registrations from the generated composition files. Taking it over as project-owned code is a one-time manual procedure. The example is `production-planning` in `globex-pp-aurora`. `authorization-code` needs none of this: see "Retirement of the authorization-code package" below.

1. In the monorepo, before the release that removes the package: copy to the project whatever the monorepo holds for the package and the project lacks. For `production-planning` that is the four business-rule files, the ten `*.module.yaml` and `blueprint/production-planning/.locks/`. While the CLI ships a package, the render writes its `*.module.yaml` to `blueprint/<bc>/` (the module-definitions sidecar); the release that removes it stops delivering them, so copy them too, and copy by hand only what the render never delivers, such as `blueprint/<bc>/.locks/`.
2. In the project, on a clean `main`: remove the package from `aurora.lock.yaml` and commit.
3. Run `catalyst upgrade` with the new CLI. A clean merge is committed at once. It deletes every package file the project never changed and drops the package's registrations from the generated composition files (`app.module.ts`, `routes.ts`, the Drizzle and field-schema aggregators and the rest). A file the project changed shows as a modify/delete conflict.
4. Restore the deleted files from the commit before the merge, which `ORIG_HEAD` names:

   ```sh
   git checkout ORIG_HEAD -- <paths>
   ```

   `<paths>` are the package's `backend.paths` and `frontend.paths` as they stood in the CLI version the project was on, prefixed with `backend/` or `frontend/` (read the `package.yaml` under `dist/templates/{backend,frontend}/packages/<package>/` of that version's tarball: `npm pack @aurorajs.dev/catalyst-cli@<version>`), plus `blueprint/<bc>/` and the package's `navigation.<Key>` entries in `public/i18n/navigation/{lang}.json` when the merge removed them. On a conflicted merge, resolve each modify/delete by keeping the file (`git add <file>`).
5. Register the bounded context by hand in `backend/src/project.composition.ts` and `frontend/src/app/project.composition.ts`, which a render never rewrites. Backend: the module, the bridges provider and its adapter, the Drizzle schema and relations (the cross-BC relations the manifest declared: three to `iamAccount` for `production-planning`) and the field schemas of its aggregates (twelve for `production-planning`). Frontend: the route, the `projects` navigation and the icons.
6. Run `pnpm back:graphql:types`, build both stacks, commit, and push `main` and `aurora/scaffold` (`git push origin main aurora/scaffold`).

From then on the package is project-owned: nothing in the CLI mentions it, and `catalyst generate` registers its bounded contexts in `project.composition.ts` like any other bounded context of the project.

# Retirement of the authorization-code package

The CLI ships no `authorization-code` package: its code, and the `/auth/*` routes, arrive with `identity`. A project whose `aurora.lock.yaml` contains `authorization-code` is refused by `catalyst upgrade`, `catalyst add` and `catalyst generate` until that line is gone.

1. On a clean `main`, remove `- authorization-code` from `aurora.lock.yaml` and commit.
2. Run `catalyst upgrade`.

Nothing is restored or taken over. The merge moves the controller and the PKCE files into `o-auth`, keeping the changes the project made to them, and deletes `backend/src/@api/authorization-code/`. A project that changed `authorization-code.module.ts` gets a modify/delete conflict on it: move what the project added to `backend/src/@api/o-auth/o-auth.module.ts`, run `git rm` on the old file and commit.

# Upgrade to the browser session

The web application holds no token any more: its own backend keeps them and the browser holds one `HttpOnly` cookie. The mobile application, MCP and integrations keep sending Bearer. `POST /auth/refresh` no longer exists. For an installed project with `identity`, in this order:

1. Set the variables of the backend. In `local-provider` mode the boot now stops without `OAUTH_APPLICATION_CODE` (`aurora`) or `OAUTH_APPLICATION_SECRET` (a value of your own, for example `openssl rand -hex 32`). A satellite keeps the code and the secret that the hub gave it. `APP_CORS_ORIGIN` must list the origin of the frontend: a request with the session cookie from another origin is refused with 403. If the project is served over plain HTTP (case 3 of "Domains and DNS"), set `OAUTH_BROWSER_SESSION_COOKIE_SECURE=false`: a browser drops the `Secure` cookie and nobody can sign in. Set the variables in every environment, the encrypted files of the deployments included. Check that the frontend and its own backend are same-site; the hub may be on any site.
2. With a mobile application: register the public application `aurora-mobile` and publish that version of the application first.
3. Run `catalyst upgrade` (for a lockfile with `authorization-code`, see "Retirement of the authorization-code package" above).
4. Generate the migration of the new table: `pnpm db:generate --name identity`.
5. In `local-provider` mode, make the application `aurora` a confidential client. The CLI ships no migrations, so write it once: `pnpm db:generate --name confidential-aurora --custom`, and put this in the empty file that it creates:

   ```sql
   UPDATE "o_auth_application"
   SET "token_endpoint_auth_method" = 'CLIENT_SECRET_BASIC', "secret" = NULL, "updated_at" = now()
   WHERE "code" = 'aurora' AND "token_endpoint_auth_method" = 'NONE';
   ```

   The boot then stores the hash of `OAUTH_APPLICATION_SECRET`. Without this step every web sign-in fails. Check first that no satellite or integration uses `aurora` as a public client.
6. Upgrade a hub before its satellites, so the request budget of confidential clients is active.
7. Deploy the backend and the frontend together. Every user signs in again.

**Rollback**: deploy the previous version and set `aurora` back to `NONE` with a null secret. The new table can stay. Every user signs in again.

# Install a framework solution from its repository

A project that locks a framework solution by bare name (`- business-partner-portal`, as ACME does) is in a deadlock once the CLI stops shipping it: `catalyst upgrade` refuses the plain name, and `catalyst add <package> --from <url>` refuses because the lockfile `cliVersion` differs from the running CLI. Break it once by editing the lockfile by hand.

1. On a clean `main` with `aurora/scaffold` present, replace the bare entry of `aurora.lock.yaml` with a `source` entry (the URL is the `repository` of the package's manifest):

   ```yaml
   packages:
     - name: business-partner-portal
       source: <repository-url>
   ```

2. Commit it: `git commit -am "chore(scaffold): lock business-partner-portal with its source"`.
3. Run `catalyst upgrade`. It fetches the repository at the tag equal to the running CLI version, renders the package from that clone like a shipped one, writes `blueprint/packages/<name>.yaml` and merges; the merge carries the ordinary upgrade delta. If the tag does not exist, the command stops before changing anything and names the entry, the URL and the tag.
4. Resolve conflicts, if any, as in "Path A" step 5, then run the post-merge steps the command prints.
5. Push both branches: `git push origin main aurora/scaffold`.

# Sheets (Google Sheets Sync)

Bidirectional sync between Aurora YAML schemas and Google Sheets. Each bounded context maps to a spreadsheet where module schemas can be collaboratively edited.

## Prerequisites

### 1. Google Service Account

Create a service account in Google Cloud Console with Google Sheets API enabled, then base64-encode the JSON key:

```bash
base64 -i service-account.json
```

Add it to your `.env`:

```env
GOOGLE_SERVICE_ACCOUNT=eyJ0eXBlIjoic2VydmljZV9hY2NvdW50Ii...
```

Share each spreadsheet with the service account email (with Editor access).

### 2. Config

Add a `sheets` section to `aurora.yaml`:

```yaml
sheets:
  bounded_contexts:
    iam:
      spreadsheet_id: 'YOUR_SPREADSHEET_ID'
      description: 'Identity and Access Management'
    common:
      spreadsheet_id: 'YOUR_SPREADSHEET_ID'
      description: 'Common module schemas'
```

YAML schemas are expected in `./blueprint/{bounded_context}/*.module.yaml`.

## Usage

```bash
# List configured bounded contexts
catalyst sheets list

# Validate connection to a spreadsheet
catalyst sheets validate --bc iam

# Push YAML schemas to Google Sheets
catalyst sheets push --bc iam
catalyst sheets push --all
catalyst sheets push --all --dry-run

# Pull from Google Sheets to YAML files
catalyst sheets pull --bc iam
catalyst sheets pull --all
catalyst sheets pull --all --no-backup

# Show differences between YAML and Sheets
catalyst sheets diff --bc iam
catalyst sheets diff --all --summary
```

Without `--bc` or `--all`, commands prompt interactively for the bounded context.

# Deploy

Trigger CI/CD pipelines by pushing source branches to `environments/{env}`. The GitHub Actions workflow is configured to run on `push` to `environments/**`.

Each environment in `aurora.yaml` has an optional `source` field (defaults to `main`) that specifies which branch to push:

```yaml
environments:
  dev:
    source: main # pushes main → environments/dev
  prod:
    source: qa # promotes qa → environments/prod
```

## Usage

```bash
# Deploy all environments
catalyst deploy

# Deploy only dev
catalyst deploy --env dev

# Dry run — show what would be pushed without executing
catalyst deploy --dry-run

# Custom config path
catalyst deploy --env prod -c ../aurora.yaml
```

Internally, the command runs `git push origin {source}:environments/{env}` for each resolved environment.

# Provision Setup

`catalyst provision` prepares a Coolify server and its applications from `aurora.yaml` (`deployment.provider: coolify`). Copy `aurora.example.yaml` to `aurora.yaml` in your project, fill in your values, and follow "Deploy to Coolify" below for the prerequisites and the environment variables each step reads.

## Usage

```bash
# Provision all environments
catalyst provision

# Provision only dev
catalyst provision --env dev

# Also upgrade every installed package (can restart Docker, Coolify and the applications)
catalyst provision --env dev --full-upgrade

# Read-only drift check
catalyst provision audit --env dev
```

GitHub secrets and variables are prefixed with the upper-case environment name, with `-` replaced by `_` (e.g., `PROD_DEPLOY_SSH_KEY`, `PROD_DEPLOY_SSH_HOST`; the environment `pre-prod` gives `PRE_PROD_DEPLOY_SSH_KEY`).

# Deploy to Coolify

This guide takes a project from `catalyst new` and `catalyst add identity` to a frontend and a backend running on a Coolify server that `catalyst provision` prepares. It uses the `coolify` provider.

**CLI version.** The guide needs the release of the CLI that includes the `catalyst provision` application layer for the `coolify` provider. `catalyst --version` prints the installed release; the install line in "Usage" above installs the latest published one.

What `provision` leaves on the server, per environment: a Coolify project and environment, PostgreSQL (if `back.database` is declared), Redis (if `back.redis: true`), the two applications (backend on port 3000, frontend on port 80), their variables, a persistent volume for uploads, and the deploy trigger. Your GitHub Actions workflow builds the images and starts each deployment; nothing else deploys.

## Prerequisites

- **A server**: Ubuntu 24.04 or 26.04 LTS with at least 2 CPU, 2 GB RAM and 10 GB free disk, reachable over SSH with a key. `provision` hardens it, installs Docker and Coolify at the pinned version, and keeps the Coolify dashboard closed (see `ansible/README.md`).
- **A GitHub repository** for the project, holding the `project.repo` you declare. The workflow pushes the images to `ghcr.io/<owner>/<repo>/{backend,frontend}` (lowercased).
- **On the laptop**: `gh` (logged in: `gh auth login`), `sops`, `age`, and the OpenSSH client.
- **A registry token**: a *classic* personal access token with `read:packages`, exported as `CATALYST_GHCR_TOKEN`. Fine-grained tokens are not accepted by GHCR. The server keeps ONE `ghcr.io` login for every project on it, so a later project's `provision` with its own token replaces it: projects that share a server need a token that can read the packages of all of them. The server logs in to `ghcr.io` with it so Coolify can pull the private images. GHCR ignores the username: the CLI passes the owner of `project.repo`, and any value works with the token.
- **Domains (optional)**: see "Domains and DNS" below.
- **An age key and `.sops.yaml`.** The scaffold ships neither. The runtime variables of the backend live encrypted in the repository and are decrypted on your laptop by `provision`:

  ```bash
  mkdir -p backend/.keys
  age-keygen -o backend/.keys/age.txt      # prints the public key (age1...)
  ```

  Create `backend/.sops.yaml` with that public key as the recipient:

  ```yaml
  creation_rules:
    - age: age1xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
  ```

  `backend/.keys/` is gitignored. Keep a copy of the private key outside the repository: without it nobody can decrypt the file.

## Reachability: how the workflow reaches the server

The workflow's deploy step connects to the server over SSH, and where it runs decides what must be reachable:

- **`runner` undeclared (the default).** The deploy step runs on a hosted runner, so the server's SSH port must be reachable from the internet; a server that is not needs `runner: true`.
- **`runner: true` (a server reachable only through a VPN).** `provision` installs a self-hosted runner on the server and the deploy step runs there. The server needs outbound HTTPS to `github.com`, `api.github.com`, `*.actions.githubusercontent.com`, `results-receiver.actions.githubusercontent.com`, `*.blob.core.windows.net`, `objects.githubusercontent.com`, `objects-origin.githubusercontent.com`, `github-releases.githubusercontent.com`, `github-registry-files.githubusercontent.com`, `release-assets.githubusercontent.com`, `ghcr.io` and `pkg-containers.githubusercontent.com`, and no inbound port. The list follows [GitHub's "Accessible domains by function"](https://docs.github.com/en/actions/reference/runners/self-hosted-runners); GitHub may change it. The `gh` you run `provision` with needs admin rights on `project.repo` for an environment that declares `runner: true`, and again when you remove one: GitHub allows managing self-hosted runners only to repository administrators. A project that never declared `runner` needs no more than the write access `provision` already used: the runner API is called only when the environment's `<ENV>_DEPLOY_RUNNER` variable exists.

The key the deploy step uses can only start a deployment (see "The deploy trigger").

### The self-hosted runner

With `runner: true`, `provision` installs the official `actions/runner` release (a version the CLI pins and verifies by checksum) for the deploy identity `<project>.<env>`, registers it in `project.repo` with the name and label `<project>-<env>`, and runs it as a systemd service that starts at boot. It then sets the GitHub variable `<ENV>_DEPLOY_RUNNER` to `["self-hosted","<project>-<env>"]`. Switching `runner` off (or removing it) and running `provision` again stops the service, removes its account and directory from the server, deregisters it from GitHub and deletes the variable: the next deploy job runs on `ubuntu-latest` again. Environments outside the run are never touched. The runner updates itself from GitHub: the version the CLI pins is only the install version. After declaring or removing `runner`, run `catalyst upgrade` to receive the current workflow if the project declares the pipeline set in `aurora.lock.yaml` (an earlier single-job-per-half workflow ignores `<ENV>_DEPLOY_RUNNER`); a project that holds the files without declaring the set adopts it first, as in "Adopt existing pipeline files".

Each half of the workflow is two jobs. The build job (checkout, install, tests, image build and push) always runs on a hosted runner. The deploy job holds only the SSH deploy step, takes no repository permission, and runs on the runners that `<ENV>_DEPLOY_RUNNER` names, or on `ubuntu-latest` when the variable is absent. The runner therefore runs no third-party code.

Security posture of the runner. A self-hosted runner sits inside the server's network: GitHub's own guidance is that it can be persistently compromised by untrusted code in a workflow.

- It runs only the deploy step: the same `ssh` call, with the same deploy key and forced command as a hosted runner, so it gains no privilege over Coolify.
- Its account is one per deploy identity, with a locked password and no sudo rights, and outside the `docker` group (control of the Docker daemon is root-equivalent). It cannot read the deploy token file, Coolify's files or any application's runtime variables.
- It opens no inbound port: it long-polls GitHub over outbound HTTPS.
- The runner is registered on the repository, so a workflow on any branch can target its label. Anyone with write access to the repository can therefore run a job on the server, inside the VPN; that is the same group that can already read the deploy key from a workflow on any branch. Branch protection on `environments/**` controls who deploys, not who reaches the runner: grant write access to `project.repo` only to people you would give a shell on the server.
- The server side (files, owners, modes, the registration token) is in `ansible/README.md`, "Runner contract".

## `aurora.yaml`

Every key the Coolify provider reads, in one file:

```yaml
project:
  name: my-project               # name of the Coolify project; matches ^[a-z][a-z0-9-]*$
  repo: my-org/my-project         # GitHub repository: images and deploy secrets

deployment:
  provider: coolify
  dns:                            # optional: without it the CLI never touches DNS
    provider: ionos
  host:
    automatic_reboot: "04:00"     # HH:MM server time, or false
    docker_address_pool: 172.30.0.0/16
  coolify:
    version: "4.4.6"              # exact version, never "latest"
    admin:
      username: admin
      email: ops@my-domain.com

server:
  host: 203.0.113.10              # also the host the deploy step connects to; an IPv4 address with dns.provider
  ssh:
    user: root
    private_key: ~/.ssh/project.pem   # an OpenSSH key
    port: 22                      # optional, default 22

environments:                     # names match ^[a-z][a-z0-9-]*$
  prod:
    source: main                  # branch pushed to environments/prod by `catalyst deploy`
    back:                         # back and front are both required
      domain: api.my-domain.com   # optional: absent = Coolify generates a domain
      dns_zone: my-domain.com     # only with deployment.dns.provider, one per domain
      dir: backend                # optional, default "backend"
      dot_env_enc: .env.prod.enc  # optional, default .env.<env>.enc, relative to dir
      database: { type: postgresql, name: prod_db, user: prod_user }   # absent = no database
      redis: true                 # optional, absent = no Redis
    runner: true                  # optional, default false: a self-hosted runner on this server runs the deploy jobs (a server behind a VPN)
    front:
      domain: app.my-domain.com
      dns_zone: my-domain.com
      env_configuration: prod     # Angular configuration, default = the environment name
```

`runner` sits on the environment, beside `source`, `back` and `front`, and must be `true` or `false`.

A resource is created only when its declaration exists: the CLI never reads the installed packages or the git remote to decide. `back.database.type` must be `postgresql`. A `dns_zone` without `deployment.dns.provider` is an error. Every problem is reported in one message before any remote action. Each environment may override `server:`; environments that share a host and port share one server.

## Environment variables the CLI reads

| Variable | Needed when |
| --- | --- |
| `CATALYST_GHCR_TOKEN` | The server has no `ghcr.io` credential yet (always on a fresh server) |
| `SOPS_AGE_KEY_FILE` | Your age key is not at `<back.dir>/.keys/age.txt` |
| `IONOS_API_KEY` | `deployment.dns.provider: ionos` is declared and at least one `domain` is (read only then: case 1) |
| `CATALYST_SUDO_PASSWORD` | The SSH user is not root and its sudo asks for a password |
| `CATALYST_COOLIFY_ADMIN_PASSWORD` | The Coolify admin account does not exist yet |

`runner: true` needs no variable of yours: `provision` asks `gh` for a one-hour registration token right before each server's run and passes it on the standard input.

They are never written to `aurora.yaml`, a file or a log. `gh` must be authenticated; its token is `gh`'s own.

## The encrypted file

`provision` decrypts `<back.dir>/<dot_env_enc>` in memory and stores its variables as the backend's Coolify variables, together with the ones it derives: `OAUTH_PRIVATE_KEY`/`OAUTH_PUBLIC_KEY` (the environment's own pair, see [The OAuth key pair of each environment](#the-oauth-key-pair-of-each-environment)), `DATABASE_HOST/PORT/USER/PASSWORD/SCHEMA` when `back.database` is declared, and `REDIS_HOST/PORT/PASSWORD` when `back.redis: true`. The application holds exactly that union: a variable added by hand in the Coolify dashboard is removed on the next run.

Declaring a variable the CLI derives for that environment in the file is an error naming the key and the file. Without `back.database`, `DATABASE_*` are yours (an external database).

**Reporting role.** When the file declares both `REPORTS_DATABASE_USER` and `REPORTS_DATABASE_PASSWORD` and the environment declares `back.database`, `provision` creates or aligns that role in the environment's Coolify PostgreSQL (`docker exec -i <container> psql`, the SQL on standard input only; the server receives a SCRAM-SHA-256 verifier computed locally, never the plaintext password, which must be printable ASCII): `LOGIN` with that password, `CONNECT` on the database, `USAGE` on schema `public`, `SELECT` on its tables and, through `ALTER DEFAULT PRIVILEGES FOR ROLE <database user>`, on the tables later migrations create. It grants nothing else and never another role, which is what the backend's `ReportPreflightService` requires to boot in production. A second run reports no change. Declaring only one of the two variables, a role equal to the `back.database.user`, any `REPORTS_DATABASE_HOST` (provision derives the host from the PostgreSQL resource it manages), or a `REPORTS_DATABASE_PORT` / `REPORTS_DATABASE_SCHEMA` different from the main connection's (`5432` and `back.database.name`) is an error before any remote call, since that role lives in another database and is yours to create; declaring neither runs no role SQL. Without `back.database` the database is yours and so is the role.

Put these in `backend/.env.prod` and encrypt it (from `backend/`):

```bash
cd backend
# edit .env.prod, then:
catalyst env encrypt --env prod --config ../aurora.yaml   # writes .env.prod.enc; commit it, never .env.prod
```

| Variable | Value |
| --- | --- |
| `APP_CORS_ORIGIN` | The frontend's public URL, e.g. `https://app.my-domain.com`. In case 3 it is `http://`, see "Domains and DNS". Required: the session cookie of the web application is accepted only from these origins |
| `OAUTH_APPLICATION_CODE` | Required: the code with which the backend identifies itself. `aurora` with `local-provider` (the boot stops without it). With `aurora-hub`, the code that the hub gave the application |
| `OAUTH_APPLICATION_SECRET` | Required with `local-provider` (the boot stops without it): a secret of this environment, for example from `openssl rand -hex 32`. With `aurora-hub`, the secret that the hub gave the application |
| `OAUTH_SIGN_IN_FRONTEND_URL` | With `local-provider`, the frontend's public URL: the sign-in form and the callback of the web application live there. It defaults to `http://localhost:4200` |
| `OAUTH_BROWSER_SESSION_COOKIE_SECURE` | Leave it unset in cases 1 and 2: the session cookie of the web application is `Secure` by default. Case 3 serves HTTP only: set `false` there, or nobody can sign in |
| `TRUST_PROXY` | `1` (Traefik is one hop) |
| `DATABASE_MIGRATE_ON_BOOT` | `true` (migrations run at boot) |
| `NODE_ENV` | `production` |
| `MAILER_ENABLED` and the other `MAILER_*` settings | `identity` does not boot without a working mailer (`MAILER_SECURE=true` for port 465). For a test, see "A mailer for testing" |
| `OAUTH_STRATEGY` | `local-provider` for a project with `identity`. Accepted values: `none`, `aurora-hub`, `local-provider`; any other value stops the boot. Unset or empty means `none`, which refuses every sign-in (`token issuance disabled while OAUTH_STRATEGY=none`) |
| `OAUTH_SESSION_COOKIE_SECURE` | `true` in cases 1 and 2 (HTTPS), so the session cookie carries the `Secure` attribute. It defaults to `false`, and then the cookie has no `Secure` attribute even over HTTPS. Case 3 serves HTTP only: leave it `false` there, because a browser drops a `Secure` cookie received over plain HTTP and nobody could sign in. (`OAUTH_SESSION_COOKIE_SAME_SITE=none` forces `Secure` whatever this says, so do not use it in case 3.) |
| `BOOTSTRAP_SEED` | `true` for the first deployment. In production the bootstrap seeders (OAuth application, Administrator role, admin account and user) run only with this value |
| `BOOTSTRAP_ADMIN_EMAIL` | The first user's email (the login) |
| `BOOTSTRAP_ADMIN_PASSWORD` | The first user's password. A secret: it lives only in the encrypted file. When unset the seeder uses the default `admin1234`, a value that is public, so always set it |
| `LOGGER_ERROR_LOG_PATH`, `LOGGER_CONSOLE_LOG_PATH` | Under the image's log directory: `/app/backend/logs/error.log` and `/app/backend/logs/console.log`. The backend does not boot without them |
| `APP_TIMEZONE` | Your time zone |

**The first user.** The seeder creates the admin only on a system with no accounts, and only when `BOOTSTRAP_SEED=true` (outside production it runs without the variable). On later boots it creates nothing and never changes the password; it only completes the Administrator role's permissions. A system that already has accounts but no bootstrap admin does not get one back. After the first deployment `BOOTSTRAP_SEED` can be removed from the encrypted file. The email and password are read when the process starts, so set both before the first deploy: they cannot be changed from the variables afterwards, so change the password through the application.

### The OAuth key pair of each environment

Each environment has its own pair in `<back.dir>/.keys/`, beside the age key: `oauth-private.<env>.key` and `oauth-public.<env>.key`. The pair signs the tokens and encrypts the stored secrets, so replacing it signs everybody out and makes those secrets undecryptable. `provision` never uses the pair of another environment, the files without a suffix (`oauth-private.key`, `oauth-public.key`, the pair of your local backend) or a pair outside `.keys/`:

| Files of the environment | The backend application holds `OAUTH_PRIVATE_KEY` | `provision` |
| --- | --- | --- |
| Both exist | Yes or no | Uploads them |
| One or both are missing | Yes | Stops without writing a file or a variable, and names the missing files |
| Both are missing | No | Generates a pair into those files and uploads it |
| Only one is missing | No | Stops: the file that exists would end up beside a key it does not match |

To create the pair of a new environment before its first `provision`, for example to keep a copy in a safe place, run `catalyst keys --env <env>` (`-c ../aurora.yaml` from another directory). It writes the two files above and never overwrites one. Do not run it for an environment that already uses a pair: `provision` would upload the new one over it.

#### Moving a project to these names

A project provisioned by a version that read `<back.dir>/oauth-private.key` and `<back.dir>/oauth-public.key` must move its pair once, into `<back.dir>/.keys/` with the name of its environment. Do not guess which environment a pair belongs to; compare its `kid`, the identifier of the key:

1. Read the `kid` that the environment uses now. It needs `OAUTH_STRATEGY=local-provider`; with any other value the list of keys is empty.

   ```bash
   curl -s https://<backend-domain>/.well-known/jwks.json
   ```

2. Compute the `kid` of the pair on your laptop, from its public key:

   ```bash
   node -e 'const c=require("node:crypto"),f=require("node:fs");console.log(c.createHash("sha256").update(c.createPublicKey(f.readFileSync(process.argv[1])).export({format:"pem",type:"spki"})).digest("hex").slice(0,16))' backend/oauth-public.key
   ```

3. If both are equal, the pair is the one of that environment. Copy it to the new names:

   ```bash
   cp -p backend/oauth-private.key backend/.keys/oauth-private.<env>.key
   cp -p backend/oauth-public.key backend/.keys/oauth-public.<env>.key
   ```

4. Repeat the steps for every environment. Two environments that return the same `kid` share the pair: copy it to the names of both. When no pair on any laptop matches, the running backend container still holds it, in `/app/backend/.keys/` unless the encrypted file overrides the paths. Copy it from there **before the next deployment**, which replaces the container.
5. When every environment has its pair, delete `backend/oauth-private.key` and `backend/oauth-public.key`. Keep the files of the same names in `backend/.keys/`: they are the pair of your local backend.

### A mailer for testing

For a throwaway deployment, run a mail sink on the server, on the `coolify` Docker network, so that the backend reaches it by name:

```bash
docker run -d --name mailpit --restart unless-stopped --network coolify axllent/mailpit
```

Then set in `backend/.env.prod`:

```
MAILER_ENABLED=true
MAILER_HOST=mailpit
MAILER_PORT=1025
MAILER_SECURE=false
MAILER_IGNORE_TLS=true
```

Mailpit accepts every message and delivers none. It is for testing only: use a real SMTP service in any environment whose users must receive mail.

## The frontend's backend URL

`environment.api` in the frontend's environment file for the configuration of the environment (`frontend/src/environments/environment.prod.ts` for `prod`) is an object with two absolute URLs, fixed at build time (the workflow never computes them):

```ts
api: {
  graphql: 'https://api.my-domain.com/graphql',   // the backend's public URL + /graphql
  rest: 'https://api.my-domain.com/api',          // the backend's public URL + /api
},
```

## Domains and DNS

The frontend and its backend must be same-site (the same registrable domain and scheme), because the session cookie is `SameSite=Strict`: two subdomains of one domain work, two different domains do not.

The three cases are decided by what you declare:

1. **`domain` and `deployment.dns.provider: ionos`.** `provision` upserts an `A` record `<domain>` → `server.host` in `dns_zone`, before it sets the domain on the application, so Traefik can obtain the Let's Encrypt certificate. Requires `IONOS_API_KEY`.
2. **`domain`, no DNS provider.** You create the DNS records yourself; the CLI sets the domain on the application.
3. **No `domain`.** Coolify generates the public domain: `http://<application uuid>.<server public IPv4>.sslip.io`. It is stable across `provision` runs and redeployments, and it is served over **plain HTTP only**: Coolify defines no HTTPS router and no Let's Encrypt certificate for it, so `https://` on that host serves Traefik's untrusted default certificate. Case 3 therefore suits a test or an internal tool; HTTPS needs a declared domain (case 1 or 2). The URLs exist only after the first `provision`: follow "Case 3: the URLs come second" below.

In cases 1 and 2 write `https://<back.domain>` and `https://<front.domain>` in `environment.api` (with `/graphql` and `/api`) and in `APP_CORS_ORIGIN` before the first deploy. In case 3 write the `http://` URLs that `provision` prints.

## Commands, in order

```bash
catalyst new my-project && cd my-project && catalyst add identity   # once
pnpm db:generate --name init   # the backend's first migration, which the add identity banner requires
# declare aurora.yaml, create the age key and .sops.yaml, write backend/.env.prod
catalyst pipeline          # GitHub is the only CI platform, so it asks only for the hosting platform: choose coolify (Dockerfiles + the workflow); the merge commits them
(cd backend && catalyst env encrypt --env prod --config ../aurora.yaml)
git add -A && git commit -m "chore: encrypt the prod environment"
git remote add origin git@github.com:my-org/my-project.git   # the repository declared in project.repo
git push -u origin main
export CATALYST_GHCR_TOKEN=ghp_...
catalyst provision --env prod
catalyst deploy --env prod  # pushes <source> to environments/prod; the workflow does the rest
```

### Case 3: the URLs come second

With a declared domain (cases 1 and 2) the commands above are the whole flow. With no `domain` the public URLs exist only after the applications do, so `provision` runs twice and the second run sits before the deploy:

1. `catalyst provision --env prod`, which prints each application's public URL;
2. write the backend URL into `environment.api` (`/graphql` and `/api` appended) and the frontend URL into `APP_CORS_ORIGIN` in `backend/.env.prod`, both `http://`;
3. `catalyst env encrypt`, then commit and push;
4. `catalyst provision --env prod` again, which applies the variable (`variable APP_CORS_ORIGIN updated`);
5. `catalyst deploy --env prod`.

`provision` is idempotent: run it again after any change to `aurora.yaml` or the encrypted file. A second run against an unchanged state reports zero changes. A change to an application that was already deployed (a variable, or a field such as its domain) is reported with a line that names the application (`<env>-backend`, `<env>-frontend`): it applies at that application's next deployment, which is a push to `environments/<env>` that changes its folder (`backend/` or `frontend/`) or a redeploy from the Coolify dashboard. `provision` never deploys, and `catalyst deploy` alone does not redeploy an application when nothing changed in its folder. `catalyst provision audit` compares the server with the declarations without changing anything.

## The deploy trigger

`provision` creates a `catalyst-deploy` account on the server. Its only entry per project and environment (the deploy identity `<project>.<env>`, so two projects on one server never overwrite each other) is a restricted key (`restrict,command=…`): any connection runs one forced command that accepts exactly `backend` or `frontend`, starts the Coolify deployment of that application and waits for its result. It has no shell, no forwarding, no sudo and no Docker access. The Coolify token it uses lives on the server (`0400`), never in GitHub. Provisioning a project leaves the entries, files and tokens of the other projects on that server untouched. An entry of the earlier environment-only format belongs to no project: the next `provision` removes it (the audit reports it until then), and the project that held it must run `provision` again to get a new key, since its old one stops logging in.

GitHub holds, per environment `<ENV>` (upper case, `-` as `_`): the secret `<ENV>_DEPLOY_SSH_KEY`, and the variables `<ENV>_DEPLOY_SSH_HOST`, `<ENV>_DEPLOY_SSH_PORT`, `<ENV>_DEPLOY_SSH_KNOWN_HOSTS` (the server's host keys, read over the connection `provision` already trusts), `<ENV>_DEPLOY_SSH_KEY_FINGERPRINT`, `<ENV>_FRONT_ENV_CONFIGURATION` and, with `runner: true`, `<ENV>_DEPLOY_RUNNER` (the JSON list of runner labels the deploy jobs run on). The workflow checks the host key strictly (`StrictHostKeyChecking=yes`).

**Rotating the deploy key**: delete the GitHub secret `<ENV>_DEPLOY_SSH_KEY` and run `catalyst provision`. A new key pair is generated in memory, the server's entry is replaced (the old key stops working at once) and the new private half is written to GitHub.

## Backups

`provision` can leave scheduled, off-server copies of an environment: its database and its uploaded files. A timer on the server takes each copy, uploads it to a destination you declare, checks it, and deletes the copies older than the retention you declare. `catalyst backup` lists copies, takes one on demand and restores one. Backups need `deployment.provider: coolify`.

A copy holds what the CLI created for that environment: the database when `back.database` is declared (a `pg_dump` in PostgreSQL's custom format), and the two uploads volumes always. An environment without `back.database` is valid: its copies hold the volumes only. Every copy is full: there are no incremental copies.

The database and the files are copied seconds apart, not as one atomic snapshot. A file uploaded between the dump and the archive can exist without its row, or the reverse. A file that changes or disappears while its volume is archived is logged as a warning and does not fail the run.

### Declaring them

One destination per project, one schedule and retention per environment:

```yaml
deployment:
  provider: coolify
  backups:
    destination:
      type: sftp              # s3 | azure | gcs | sftp | ftps
      host: backups.example.com
      port: 22
      user: my-project
      host_key: "backups.example.com ssh-ed25519 AAAAC3Nz…"   # sftp only, required
      path: /copies           # base folder (sftp, ftps) or prefix inside the bucket or container
      encryption: true        # optional, default false
environments:
  prod:
    back:
      database: { type: postgresql, name: prod_db, user: prod_user }   # optional
    backups:                  # without this block the environment has no backups
      schedule: "*-*-* 03:00:00"
      retention_days: 30
```

The fields of each type. Every field listed is required; `encryption` is optional:

| `type` | Fields | Secrets (environment variables of `catalyst provision`) |
| --- | --- | --- |
| `s3` | `endpoint`, `bucket`, `region`, `path` | `CATALYST_BACKUP_S3_ACCESS_KEY`, `CATALYST_BACKUP_S3_SECRET_KEY` |
| `azure` | `account`, `container`, `path` | `CATALYST_BACKUP_AZURE_KEY` |
| `gcs` | `bucket`, `path` | `CATALYST_BACKUP_GCS_CREDENTIALS_FILE`: the path to a service-account JSON file, which the CLI reads |
| `sftp` | `host`, `port`, `user`, `host_key`, `path` | exactly one of `CATALYST_BACKUP_SFTP_PASSWORD` or `CATALYST_BACKUP_SFTP_KEY_FILE` (the path to a private key, which the CLI reads) |
| `ftps` | `host`, `port`, `user`, `path` | `CATALYST_BACKUP_FTPS_PASSWORD` |

With `encryption: true`, `CATALYST_BACKUP_ENCRYPTION_PASSWORD` is also required. Only the variables of the declared type are read, and only when a selected environment declares `backups`. A missing variable, an unreadable file, a credentials file that is not JSON, or both SFTP variables set stops `provision` before any remote action, naming the variable and the type. `catalyst backup list`, `run` and `restore` read none of them. The secrets are never written to `aurora.yaml`, and they travel only on the standard input of the server's process.

`port` is an integer from 1 to 65535. `path` for `s3`, `azure` and `gcs` is a prefix inside the bucket or container.

**A dedicated credential.** Create the credential for this use only, limited to the destination folder or bucket, with write, read, list and delete rights. Delete is needed because retention removes old copies. Root on the server can read the destination credentials (they sit in a root-only file), which is why a credential limited to one folder matters.

### SFTP or FTPS

Prefer SFTP. It uses one port that works behind firewalls and NAT, and the server's host key is pinned in `aurora.yaml`. FTPS needs a passive port range open and a TLS certificate that the server's CA store trusts (rclone verifies it, and explicit TLS on the declared port is the only mode).

**The SFTP `host_key`.** It is the line `ssh-keyscan` prints for the destination, which you verify once:

```bash
ssh-keyscan -q -p 22 backups.example.com > host_key.txt   # -q drops the version comments; add -t ed25519 to get one key type
ssh-keygen -lf host_key.txt                                # prints the fingerprint
```

Compare that fingerprint with the one your destination's provider publishes. Paste the line as `host_key`: one line, `<host> <key type> <base64 key>`, with `[<host>]:<port>` instead of `<host>` when the port is not 22. The key type is `ssh-ed25519`, `ecdsa-sha2-nistp256`, `ecdsa-sha2-nistp384`, `ecdsa-sha2-nistp521` or `ssh-rsa` (an RSA key is verified with `rsa-sha2-512` and `rsa-sha2-256` signatures, which every current OpenSSH server offers). A missing or malformed `host_key` is reported with the other declaration errors before any credential is read.

The server connects only to a host that presents that key. When the destination's host key changes (a reinstall, a key rotation), every copy fails before uploading anything and the journal records the host-key error, until you verify the new key and update `host_key`, then run `catalyst provision`.

### Encryption

With `encryption: true` every file of the copy is encrypted on the server, with rclone's crypt, before it leaves it. The folder and file names stay readable at the destination (project, environment, date, id, volume names); the contents do not.

> **Losing `CATALYST_BACKUP_ENCRYPTION_PASSWORD` loses every encrypted copy.** Nothing can recover them. Keep the password in a password manager, outside the repository and outside this server.

With `encryption: true`, rclone's authenticated encryption also makes a forged or altered file at the destination fail at download or verification. Without encryption, a restore trusts the destination's content: anyone with write access to the destination could plant a copy whose SQL then runs on restore. Keep the destination credential limited to this purpose.

**Switching `encryption` on an existing destination.** The mode applies to the copies taken from then on. Copies written in the previous mode are not listed by `catalyst backup list` and cannot be restored with the current mode (to restore one, switch `encryption` back and run `catalyst provision`). Retention keeps deleting them: it decides by the age in the folder name, whichever mode wrote the copy.

### How a copy is verified

After the upload the job checks the copy against the local files. Where the destination reports a hash, it compares sizes and hashes: S3, Azure, GCS and SFTP with a shell do. Otherwise (FTPS, and SFTP without a shell, as hosted SFTP accounts usually are) it downloads the copy once and compares the bytes. The download is streamed and compared in memory, and nothing is written to disk. Its cost is a transfer equal to the copy's size on every run, which counts against the destination's bandwidth or egress. With encryption the same rule applies to the encrypted files.

### Schedule and retention

`schedule` is a systemd calendar expression in the server's time, on one line. `retention_days` is an integer of at least 1.

| `schedule` | Runs |
| --- | --- |
| `"*-*-* 03:00:00"` | every day at 03:00 |
| `daily` | every day at 00:00 |
| `"Mon *-*-* 02:30:00"` | every Monday at 02:30 |
| `"*-*-* 00/6:00:00"` | every six hours |

`provision` validates the expression on the server with `systemd-analyze calendar` before it writes any timer, and an invalid one (`every night`) stops the run naming the environment and the expression. After each successful run the job deletes the copies of that environment whose folder-name date is older than `retention_days`, and only folders that match the copy layout: a folder you create by hand at the destination is never touched.

### Setting up, and the first copy

```bash
export CATALYST_BACKUP_SFTP_PASSWORD=...         # the secrets of the declared type
catalyst provision --env prod                    # timers, destination configuration, settings
catalyst backup run --env prod                   # the first copy, now
catalyst backup list --env prod
```

`provision` takes no copy. A second `provision` with unchanged declarations and secrets reports no backup change. Removing an environment's `backups` block and running `provision` removes its timer and leaves the copies. The destination configuration and the settings written on the server stay until you remove them by hand (`/etc/catalyst/backup/`).

### The commands

```bash
catalyst backup list --env prod                         # ID, date (UTC), size, contents; newest first
catalyst backup run --env prod                          # the same job as the timer; prints the new id
catalyst backup restore --env prod --copy 7k2m9qx4ab    # restores that copy
```

Each needs `--env`, an environment that declares `backups`, and a `coolify` provider. A copy id is 10 characters of `23456789abcdefghjkmnpqrstuvwxyz`; `restore` rejects any other value before it contacts the server. `list` shows the contents of each copy: `db+files`, or `files` for an environment without a database. A run that is still in progress, a scheduled one included, makes a second run of the same environment exit non-zero.

**`restore` replaces data, with no confirmation prompt.** It restores what the copy contains into the same environment, in this order:

1. downloads the copy to a temporary directory on the server (never through your laptop) and verifies it;
2. stops the backend;
3. replaces the database with the dump, in one transaction, through Coolify's database import (a copy without a dump leaves the database untouched). If the import fails, the database is as it was and the volumes are untouched;
4. makes each uploads volume exactly as in the copy: files that are not in the copy are removed;
5. starts the backend.

An unknown or malformed id changes nothing. If a step after the stop fails, the restore still starts the backend, removes the temporary directory and exits non-zero naming the step. No scheduled or on-demand copy of that environment runs during a restore. Running it again with the same copy is safe. Coolify's import refuses dumps over 10 GiB, so a larger database cannot be restored this way. A failed import is reported with its status; the `pg_restore` messages are in the Coolify dashboard. Starting the backend is a Coolify deployment, which pulls the image again: the server's registry credential must still be valid, or the restore ends with `start failed` and the backend stopped. The cause is in that deployment's log in the Coolify dashboard; after a new `CATALYST_GHCR_TOKEN` and `catalyst provision`, run the restore again.

### Where to look

- Failures of scheduled runs are in the server's journal: `journalctl -u 'catalyst-backup@*'`. A successful run writes no error line. `catalyst backup run` and `restore` show their failure, and the failed step, in the CLI. When only the retention fails, the new copy is complete and listed: `backup run` says so and exits non-zero.
- `catalyst provision audit` prints, per environment that declares `backups`, the UTC time and id of its last successful copy, or that it has none yet. It reads that from the server and never contacts the destination, and it does not change the audit's exit code. An old date is how a failing schedule shows.
- The audit also reports drift in the timers and in the SFTP host-key file.
- The server's side (the role, the script, its exit codes and the files it keeps) is in `ansible/README.md`, "Backup contract".

## Security notes

- The decrypted variables exist only in the memory of the CLI and, encrypted, in Coolify's database. Coolify also writes them **in clear to `/data/coolify/applications/<uuid>/.env`** at each deployment (readable by root and Coolify only), and `docker inspect` shows them.
- The OAuth key contents reach the container as variables; the image's entrypoint writes them to `0600` files and removes them from the environment before the backend starts, so the backend process never holds them.
- The age key and the OAuth key files stay on your laptop (gitignored).
- Nothing secret is placed in an argument list, a log or an error message: values travel on standard input.

# License

[Apache License 2.0](LICENSE)
