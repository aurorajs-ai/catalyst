# aurora-catalyst-cli

A new CLI generated with oclif

[![oclif](https://img.shields.io/badge/cli-oclif-brightgreen.svg)](https://oclif.io)
[![Version](https://img.shields.io/npm/v/aurora-catalyst-cli.svg)](https://npmjs.org/package/aurora-catalyst-cli)
[![Downloads/week](https://img.shields.io/npm/dw/aurora-catalyst-cli.svg)](https://npmjs.org/package/aurora-catalyst-cli)

<!-- toc -->
* [aurora-catalyst-cli](#aurora-catalyst-cli)
* [Usage](#usage)
* [Commands](#commands)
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
* [Global passwords (used as fallback for all environments)](#global-passwords-used-as-fallback-for-all-environments)
* [Per-environment passwords (take priority over global)](#per-environment-passwords-take-priority-over-global)
* [DEV_FTP_PASSWORD=dev-ftp-pass](#dev_ftp_passworddev-ftp-pass)
* [PROD_FTP_PASSWORD=prod-ftp-pass](#prod_ftp_passwordprod-ftp-pass)
* [DEV_DB_PASSWORD=dev-db-pass](#dev_db_passworddev-db-pass)
* [PROD_DB_PASSWORD=prod-db-pass](#prod_db_passwordprod-db-pass)
* [1. Generate key (one time per machine)](#1-generate-key-one-time-per-machine)
* [2. Copy to server (will ask for root password)](#2-copy-to-server-will-ask-for-root-password)
* [3. Verify](#3-verify)
* [Provision all environments (passwords from .env)](#provision-all-environments-passwords-from-env)
* [Provision only dev](#provision-only-dev)
* [Provision only prod backend](#provision-only-prod-backend)
* [Provision only frontend (all environments)](#provision-only-frontend-all-environments)
* [Skip DNS and CI/CD (applies to all plans)](#skip-dns-and-cicd-applies-to-all-plans)
* [Pass passwords inline (overrides .env)](#pass-passwords-inline-overrides-env)
<!-- tocstop -->

# Usage

<!-- usage -->
```sh-session
$ npm install -g @aurorajs.dev/catalyst-cli
$ catalyst COMMAND
running command...
$ catalyst (--version)
@aurorajs.dev/catalyst-cli/1.0.2 darwin-arm64 node-v24.14.0
$ catalyst --help [COMMAND]
USAGE
  $ catalyst COMMAND
...
```
<!-- usagestop -->

# Commands

<!-- commands -->
* [`catalyst add SCOPE`](#catalyst-add-scope)
* [`catalyst ai setup`](#catalyst-ai-setup)
* [`catalyst autocomplete [SHELL]`](#catalyst-autocomplete-shell)
* [`catalyst deploy`](#catalyst-deploy)
* [`catalyst env decrypt`](#catalyst-env-decrypt)
* [`catalyst env encrypt`](#catalyst-env-encrypt)
* [`catalyst generate SCOPE ELEMENT`](#catalyst-generate-scope-element)
* [`catalyst help [COMMAND]`](#catalyst-help-command)
* [`catalyst keys`](#catalyst-keys)
* [`catalyst new NAME`](#catalyst-new-name)
* [`catalyst origin accept [PATHSPEC]`](#catalyst-origin-accept-pathspec)
* [`catalyst origin diff [PATHSPEC]`](#catalyst-origin-diff-pathspec)
* [`catalyst origin ignore [PATHSPEC]`](#catalyst-origin-ignore-pathspec)
* [`catalyst origin list [PATHSPEC]`](#catalyst-origin-list-pathspec)
* [`catalyst origin reject [PATHSPEC]`](#catalyst-origin-reject-pathspec)
* [`catalyst origin review`](#catalyst-origin-review)
* [`catalyst pipeline`](#catalyst-pipeline)
* [`catalyst plugins`](#catalyst-plugins)
* [`catalyst plugins add PLUGIN`](#catalyst-plugins-add-plugin)
* [`catalyst plugins:inspect PLUGIN...`](#catalyst-pluginsinspect-plugin)
* [`catalyst plugins install PLUGIN`](#catalyst-plugins-install-plugin)
* [`catalyst plugins link PATH`](#catalyst-plugins-link-path)
* [`catalyst plugins remove [PLUGIN]`](#catalyst-plugins-remove-plugin)
* [`catalyst plugins reset`](#catalyst-plugins-reset)
* [`catalyst plugins uninstall [PLUGIN]`](#catalyst-plugins-uninstall-plugin)
* [`catalyst plugins unlink [PLUGIN]`](#catalyst-plugins-unlink-plugin)
* [`catalyst plugins update`](#catalyst-plugins-update)
* [`catalyst provision`](#catalyst-provision)
* [`catalyst sheets diff`](#catalyst-sheets-diff)
* [`catalyst sheets list`](#catalyst-sheets-list)
* [`catalyst sheets pull`](#catalyst-sheets-pull)
* [`catalyst sheets push`](#catalyst-sheets-push)
* [`catalyst sheets validate`](#catalyst-sheets-validate)

## `catalyst add SCOPE`

Add an Aurora package to an existing project.

```
USAGE
  $ catalyst add SCOPE [-f] [-v]

ARGUMENTS
  SCOPE  (back|front) Scope where the command will act.

FLAGS
  -f, --force    Overwrite files that already exist (default: skip existing files).
  -v, --verbose  Report all steps on screen.

DESCRIPTION
  Add an Aurora package to an existing project.

EXAMPLES
  $ catalyst add back

  $ catalyst add front

  $ catalyst add back --force
```

_See code: [src/commands/add/index.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/add/index.ts)_

## `catalyst ai setup`

Generate AI provider instruction files and skill symlinks from .ai/ source of truth.

```
USAGE
  $ catalyst ai setup [--all] [--dry-run] [-f] [-p claude|codex|copilot|gemini|opencode...] [-t <value>]

FLAGS
  -f, --force                 Overwrite existing files without confirmation
  -p, --provider=<option>...  Provider(s) to configure (repeatable)
                              <options: claude|codex|copilot|gemini|opencode>
  -t, --target=<value>        Generate only for a specific target directory
      --all                   Configure all available providers
      --dry-run               Show what would be generated without writing files

DESCRIPTION
  Generate AI provider instruction files and skill symlinks from .ai/ source of truth.

EXAMPLES
  $ catalyst ai setup --all

  $ catalyst ai setup --provider claude

  $ catalyst ai setup --provider claude --provider opencode

  $ catalyst ai setup --provider claude --target backend

  $ catalyst ai setup --all --dry-run

  $ catalyst ai setup --all --force
```

_See code: [src/commands/ai/setup.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/ai/setup.ts)_

## `catalyst autocomplete [SHELL]`

Display autocomplete installation instructions.

```
USAGE
  $ catalyst autocomplete [SHELL] [-r]

ARGUMENTS
  [SHELL]  (zsh|bash|powershell) Shell type

FLAGS
  -r, --refresh-cache  Refresh cache (ignores displaying instructions)

DESCRIPTION
  Display autocomplete installation instructions.

EXAMPLES
  $ catalyst autocomplete

  $ catalyst autocomplete bash

  $ catalyst autocomplete zsh

  $ catalyst autocomplete powershell

  $ catalyst autocomplete --refresh-cache
```

_See code: [@oclif/plugin-autocomplete](https://github.com/oclif/plugin-autocomplete/blob/v3.2.45/src/commands/autocomplete/index.ts)_

## `catalyst deploy`

Trigger deploy by pushing source branches to environments/{env}.

```
USAGE
  $ catalyst deploy [-c <value>] [--dry-run] [--env <value>]

FLAGS
  -c, --config=<value>  [default: ./aurora.yaml] Path to aurora.yaml config file
      --dry-run         Show what would be pushed without executing
      --env=<value>     Deploy only this environment (e.g. dev, qa, prod)

DESCRIPTION
  Trigger deploy by pushing source branches to environments/{env}.

EXAMPLES
  $ catalyst deploy

  $ catalyst deploy --env dev

  $ catalyst deploy --dry-run

  $ catalyst deploy --env prod -c ../aurora.yaml
```

_See code: [src/commands/deploy/index.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/deploy/index.ts)_

## `catalyst env decrypt`

Decrypt .env.{env}.enc files using SOPS (age). Reads environments from aurora.yaml.

```
USAGE
  $ catalyst env decrypt [-c <value>] [--env <value>] [--key-file <value>]

FLAGS
  -c, --config=<value>    [default: ./aurora.yaml] Path to aurora.yaml config file
      --env=<value>       Decrypt only this environment (e.g. dev, qa, prod)
      --key-file=<value>  [default: .keys/age.txt, env: SOPS_AGE_KEY_FILE] Path to age key file

DESCRIPTION
  Decrypt .env.{env}.enc files using SOPS (age). Reads environments from aurora.yaml.

EXAMPLES
  $ catalyst env decrypt

  $ catalyst env decrypt --env prod

  $ catalyst env decrypt --key-file .keys/custom.txt
```

_See code: [src/commands/env/decrypt.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/env/decrypt.ts)_

## `catalyst env encrypt`

Encrypt .env.{env} files using SOPS (age). Reads environments from aurora.yaml.

```
USAGE
  $ catalyst env encrypt [-c <value>] [--env <value>] [--key-file <value>]

FLAGS
  -c, --config=<value>    [default: ./aurora.yaml] Path to aurora.yaml config file
      --env=<value>       Encrypt only this environment (e.g. dev, qa, prod)
      --key-file=<value>  [default: .keys/age.txt, env: SOPS_AGE_KEY_FILE] Path to age key file

DESCRIPTION
  Encrypt .env.{env} files using SOPS (age). Reads environments from aurora.yaml.

EXAMPLES
  $ catalyst env encrypt

  $ catalyst env encrypt --env dev

  $ catalyst env encrypt --key-file .keys/custom.txt
```

_See code: [src/commands/env/encrypt.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/env/encrypt.ts)_

## `catalyst generate SCOPE ELEMENT`

Generate a module's source code from its YAML definition.

```
USAGE
  $ catalyst generate SCOPE ELEMENT -n <value> [-f] [--no-review | --review] [-g] [-w] [--target <value>] [-t]
    [-v]

ARGUMENTS
  SCOPE    (back|front) Scope where the command will act.
  ELEMENT  (module) Type of element to generate.

FLAGS
  -f, --force               Overwrite existing files.
  -g, --noGraphQLTypes      Skip GraphQL type generation.
  -n, --name=<value>        (required) Bounded context and module (e.g. "iam/account").
  -t, --tests               Generate e2e test files.
  -v, --verbose             Report all steps on screen.
  -w, --overwriteInterface  Overwrite front-end interfaces.
      --no-review           Skip the interactive review of generated `.origin` files.
      --review              Force the interactive review of generated `.origin` files.
      --target=<value>      Output subdirectory (default: "backend" for back, "frontend" for front).

DESCRIPTION
  Generate a module's source code from its YAML definition.

EXAMPLES
  $ catalyst generate back module --name=iam/account

  $ catalyst generate front module --name=iam/account

  $ catalyst generate back module --name=iam/account --tests --force

  $ catalyst generate back module --name=iam/account --target=api
```

_See code: [src/commands/generate/index.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/generate/index.ts)_

## `catalyst help [COMMAND]`

Display help for catalyst.

```
USAGE
  $ catalyst help [COMMAND...] [-n]

ARGUMENTS
  [COMMAND...]  Command to show help for.

FLAGS
  -n, --nested-commands  Include all nested commands in the output.

DESCRIPTION
  Display help for catalyst.
```

_See code: [@oclif/plugin-help](https://github.com/oclif/plugin-help/blob/6.2.44/src/commands/help.ts)_

## `catalyst keys`

Generate RSA private key and public key (defaults to ./backend/.keys)

```
USAGE
  $ catalyst keys [-o <value>]

FLAGS
  -o, --out=<value>  Output directory for the key files (default: backend/.keys)

DESCRIPTION
  Generate RSA private key and public key (defaults to ./backend/.keys)

EXAMPLES
  $ catalyst keys

  $ catalyst keys --out ./keys
```

_See code: [src/commands/keys/index.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/keys/index.ts)_

## `catalyst new NAME`

Create a new Aurora monorepo project.

```
USAGE
  $ catalyst new NAME [-f]

ARGUMENTS
  NAME  Name of the project to create.

FLAGS
  -f, --force  Overwrite existing directory.

DESCRIPTION
  Create a new Aurora monorepo project.

EXAMPLES
  $ catalyst new my-project

  $ catalyst new my-project --force
```

_See code: [src/commands/new/index.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/new/index.ts)_

## `catalyst origin accept [PATHSPEC]`

Adopt the codegen proposal: replace current with `.origin` and delete `.origin`.

```
USAGE
  $ catalyst origin accept [PATHSPEC] [--json]

ARGUMENTS
  [PATHSPEC]  Optional file or directory. Defaults to recursive cwd scan.

FLAGS
  --json  Emit machine-readable JSON instead of human text.

DESCRIPTION
  Adopt the codegen proposal: replace current with `.origin` and delete `.origin`.

EXAMPLES
  $ catalyst origin accept

  $ catalyst origin accept backend/foo.ts

  $ catalyst origin accept backend/iam/

  $ catalyst origin accept --json
```

_See code: [src/commands/origin/accept.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/origin/accept.ts)_

## `catalyst origin diff [PATHSPEC]`

Print a unified diff of each `.origin` proposal against its current file.

```
USAGE
  $ catalyst origin diff [PATHSPEC] [--json]

ARGUMENTS
  [PATHSPEC]  Optional file or directory. Defaults to recursive cwd scan.

FLAGS
  --json  Emit machine-readable JSON instead of human text.

DESCRIPTION
  Print a unified diff of each `.origin` proposal against its current file.

EXAMPLES
  $ catalyst origin diff

  $ catalyst origin diff backend/foo.ts

  $ catalyst origin diff --json
```

_See code: [src/commands/origin/diff.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/origin/diff.ts)_

## `catalyst origin ignore [PATHSPEC]`

Reject the proposal AND mark the current file as ignored on future regens.

```
USAGE
  $ catalyst origin ignore [PATHSPEC] [--json]

ARGUMENTS
  [PATHSPEC]  Optional file or directory. Defaults to recursive cwd scan.

FLAGS
  --json  Emit machine-readable JSON instead of human text.

DESCRIPTION
  Reject the proposal AND mark the current file as ignored on future regens.

EXAMPLES
  $ catalyst origin ignore

  $ catalyst origin ignore backend/foo.ts

  $ catalyst origin ignore backend/iam/

  $ catalyst origin ignore --json
```

_See code: [src/commands/origin/ignore.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/origin/ignore.ts)_

## `catalyst origin list [PATHSPEC]`

List `.origin` files emitted by `catalyst generate`.

```
USAGE
  $ catalyst origin list [PATHSPEC] [--json]

ARGUMENTS
  [PATHSPEC]  Optional file or directory. Defaults to recursive cwd scan.

FLAGS
  --json  Emit machine-readable JSON instead of human text.

DESCRIPTION
  List `.origin` files emitted by `catalyst generate`.

EXAMPLES
  $ catalyst origin list

  $ catalyst origin list backend/

  $ catalyst origin list backend/foo.ts

  $ catalyst origin list --json
```

_See code: [src/commands/origin/list.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/origin/list.ts)_

## `catalyst origin reject [PATHSPEC]`

Reject the codegen proposal: delete `.origin` and keep the current file as-is.

```
USAGE
  $ catalyst origin reject [PATHSPEC] [--json]

ARGUMENTS
  [PATHSPEC]  Optional file or directory. Defaults to recursive cwd scan.

FLAGS
  --json  Emit machine-readable JSON instead of human text.

DESCRIPTION
  Reject the codegen proposal: delete `.origin` and keep the current file as-is.

EXAMPLES
  $ catalyst origin reject

  $ catalyst origin reject backend/foo.ts

  $ catalyst origin reject backend/iam/

  $ catalyst origin reject --json
```

_See code: [src/commands/origin/reject.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/origin/reject.ts)_

## `catalyst origin review`

Interactive walk-through of pending `.origin` files (inquirer + VS Code diff).

```
USAGE
  $ catalyst origin review

DESCRIPTION
  Interactive walk-through of pending `.origin` files (inquirer + VS Code diff).

EXAMPLES
  $ catalyst origin review
```

_See code: [src/commands/origin/review.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/origin/review.ts)_

## `catalyst pipeline`

Generate a deploy workflow from templates (interactive).

```
USAGE
  $ catalyst pipeline [-f]

FLAGS
  -f, --force  Overwrite existing workflow file

DESCRIPTION
  Generate a deploy workflow from templates (interactive).

EXAMPLES
  $ catalyst pipeline

  $ catalyst pipeline --force
```

_See code: [src/commands/pipeline/index.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/pipeline/index.ts)_

## `catalyst plugins`

List installed plugins.

```
USAGE
  $ catalyst plugins [--json] [--core]

FLAGS
  --core  Show core plugins.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  List installed plugins.

EXAMPLES
  $ catalyst plugins
```

_See code: [@oclif/plugin-plugins](https://github.com/oclif/plugin-plugins/blob/5.4.61/src/commands/plugins/index.ts)_

## `catalyst plugins add PLUGIN`

Installs a plugin into catalyst.

```
USAGE
  $ catalyst plugins add PLUGIN... [--json] [-f] [-h] [-s | -v]

ARGUMENTS
  PLUGIN...  Plugin to install.

FLAGS
  -f, --force    Force npm to fetch remote resources even if a local copy exists on disk.
  -h, --help     Show CLI help.
  -s, --silent   Silences npm output.
  -v, --verbose  Show verbose npm output.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Installs a plugin into catalyst.

  Uses npm to install plugins.

  Installation of a user-installed plugin will override a core plugin.

  Use the CATALYST_NPM_LOG_LEVEL environment variable to set the npm loglevel.
  Use the CATALYST_NPM_REGISTRY environment variable to set the npm registry.

ALIASES
  $ catalyst plugins add

EXAMPLES
  Install a plugin from npm registry.

    $ catalyst plugins add myplugin

  Install a plugin from a github url.

    $ catalyst plugins add https://github.com/someuser/someplugin

  Install a plugin from a github slug.

    $ catalyst plugins add someuser/someplugin
```

## `catalyst plugins:inspect PLUGIN...`

Displays installation properties of a plugin.

```
USAGE
  $ catalyst plugins inspect PLUGIN...

ARGUMENTS
  PLUGIN...  [default: .] Plugin to inspect.

FLAGS
  -h, --help     Show CLI help.
  -v, --verbose

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Displays installation properties of a plugin.

EXAMPLES
  $ catalyst plugins inspect myplugin
```

_See code: [@oclif/plugin-plugins](https://github.com/oclif/plugin-plugins/blob/5.4.61/src/commands/plugins/inspect.ts)_

## `catalyst plugins install PLUGIN`

Installs a plugin into catalyst.

```
USAGE
  $ catalyst plugins install PLUGIN... [--json] [-f] [-h] [-s | -v]

ARGUMENTS
  PLUGIN...  Plugin to install.

FLAGS
  -f, --force    Force npm to fetch remote resources even if a local copy exists on disk.
  -h, --help     Show CLI help.
  -s, --silent   Silences npm output.
  -v, --verbose  Show verbose npm output.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Installs a plugin into catalyst.

  Uses npm to install plugins.

  Installation of a user-installed plugin will override a core plugin.

  Use the CATALYST_NPM_LOG_LEVEL environment variable to set the npm loglevel.
  Use the CATALYST_NPM_REGISTRY environment variable to set the npm registry.

ALIASES
  $ catalyst plugins add

EXAMPLES
  Install a plugin from npm registry.

    $ catalyst plugins install myplugin

  Install a plugin from a github url.

    $ catalyst plugins install https://github.com/someuser/someplugin

  Install a plugin from a github slug.

    $ catalyst plugins install someuser/someplugin
```

_See code: [@oclif/plugin-plugins](https://github.com/oclif/plugin-plugins/blob/5.4.61/src/commands/plugins/install.ts)_

## `catalyst plugins link PATH`

Links a plugin into the CLI for development.

```
USAGE
  $ catalyst plugins link PATH [-h] [--install] [-v]

ARGUMENTS
  PATH  [default: .] path to plugin

FLAGS
  -h, --help          Show CLI help.
  -v, --verbose
      --[no-]install  Install dependencies after linking the plugin.

DESCRIPTION
  Links a plugin into the CLI for development.

  Installation of a linked plugin will override a user-installed or core plugin.

  e.g. If you have a user-installed or core plugin that has a 'hello' command, installing a linked plugin with a 'hello'
  command will override the user-installed or core plugin implementation. This is useful for development work.


EXAMPLES
  $ catalyst plugins link myplugin
```

_See code: [@oclif/plugin-plugins](https://github.com/oclif/plugin-plugins/blob/5.4.61/src/commands/plugins/link.ts)_

## `catalyst plugins remove [PLUGIN]`

Removes a plugin from the CLI.

```
USAGE
  $ catalyst plugins remove [PLUGIN...] [-h] [-v]

ARGUMENTS
  [PLUGIN...]  plugin to uninstall

FLAGS
  -h, --help     Show CLI help.
  -v, --verbose

DESCRIPTION
  Removes a plugin from the CLI.

ALIASES
  $ catalyst plugins unlink
  $ catalyst plugins remove

EXAMPLES
  $ catalyst plugins remove myplugin
```

## `catalyst plugins reset`

Remove all user-installed and linked plugins.

```
USAGE
  $ catalyst plugins reset [--hard] [--reinstall]

FLAGS
  --hard       Delete node_modules and package manager related files in addition to uninstalling plugins.
  --reinstall  Reinstall all plugins after uninstalling.
```

_See code: [@oclif/plugin-plugins](https://github.com/oclif/plugin-plugins/blob/5.4.61/src/commands/plugins/reset.ts)_

## `catalyst plugins uninstall [PLUGIN]`

Removes a plugin from the CLI.

```
USAGE
  $ catalyst plugins uninstall [PLUGIN...] [-h] [-v]

ARGUMENTS
  [PLUGIN...]  plugin to uninstall

FLAGS
  -h, --help     Show CLI help.
  -v, --verbose

DESCRIPTION
  Removes a plugin from the CLI.

ALIASES
  $ catalyst plugins unlink
  $ catalyst plugins remove

EXAMPLES
  $ catalyst plugins uninstall myplugin
```

_See code: [@oclif/plugin-plugins](https://github.com/oclif/plugin-plugins/blob/5.4.61/src/commands/plugins/uninstall.ts)_

## `catalyst plugins unlink [PLUGIN]`

Removes a plugin from the CLI.

```
USAGE
  $ catalyst plugins unlink [PLUGIN...] [-h] [-v]

ARGUMENTS
  [PLUGIN...]  plugin to uninstall

FLAGS
  -h, --help     Show CLI help.
  -v, --verbose

DESCRIPTION
  Removes a plugin from the CLI.

ALIASES
  $ catalyst plugins unlink
  $ catalyst plugins remove

EXAMPLES
  $ catalyst plugins unlink myplugin
```

## `catalyst plugins update`

Update installed plugins.

```
USAGE
  $ catalyst plugins update [-h] [-v]

FLAGS
  -h, --help     Show CLI help.
  -v, --verbose

DESCRIPTION
  Update installed plugins.
```

_See code: [@oclif/plugin-plugins](https://github.com/oclif/plugin-plugins/blob/5.4.61/src/commands/plugins/update.ts)_

## `catalyst provision`

Provision Aurora project infrastructure (DNS + Hosting + CI/CD secrets).

```
USAGE
  $ catalyst provision [-c <value>] [--db-password <value>] [--env <value>] [--ftp-password <value>]
    [--plesk-ssh-user <value>] [--skip-cicd] [--skip-dns] [--skip-hosting] [--skip-ssh] [--target back|front]

FLAGS
  -c, --config=<value>          [default: ./aurora.yaml] Path to aurora.yaml config file
      --db-password=<value>     [env: DB_PASSWORD] Global DB password (fallback). Per-env: DEV_DB_PASSWORD,
                                PROD_DB_PASSWORD, etc.
      --env=<value>             Provision only this environment (e.g. dev, qa, prod)
      --ftp-password=<value>    [env: FTP_PASSWORD] Global FTP password (fallback). Per-env: DEV_FTP_PASSWORD,
                                PROD_FTP_PASSWORD, etc.
      --plesk-ssh-user=<value>  [default: root, env: PLESK_SSH_USER] SSH user for Plesk server commands
      --skip-cicd               Skip CI/CD secrets/variables setup
      --skip-dns                Skip DNS record creation
      --skip-hosting            Skip Plesk hosting setup
      --skip-ssh                Skip SSH key generation and installation
      --target=<option>         Provision only this target (back or front)
                                <options: back|front>

DESCRIPTION
  Provision Aurora project infrastructure (DNS + Hosting + CI/CD secrets).

EXAMPLES
  $ catalyst provision --ftp-password s3cret

  $ catalyst provision --env dev --target back

  $ catalyst provision --skip-dns --skip-cicd

  FTP_PASSWORD=x aurora provision          # global password for all envs

  DEV_FTP_PASSWORD=x PROD_FTP_PASSWORD=y aurora provision  # per-env passwords
```

_See code: [src/commands/provision/index.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/provision/index.ts)_

## `catalyst sheets diff`

Show differences between Aurora YAML schemas and Google Sheets.

```
USAGE
  $ catalyst sheets diff [--all | --bc <value>] [-c <value>] [--summary]

FLAGS
  -c, --config=<value>  [default: ./aurora.yaml] Path to aurora.yaml config file
      --all             Diff all bounded contexts
      --bc=<value>      Bounded context name
      --summary         Show only summary

DESCRIPTION
  Show differences between Aurora YAML schemas and Google Sheets.

EXAMPLES
  $ catalyst sheets diff --bc iam

  $ catalyst sheets diff --all

  $ catalyst sheets diff --all --summary
```

_See code: [src/commands/sheets/diff.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/sheets/diff.ts)_

## `catalyst sheets list`

List configured bounded contexts for Google Sheets sync.

```
USAGE
  $ catalyst sheets list [-c <value>]

FLAGS
  -c, --config=<value>  [default: ./aurora.yaml] Path to aurora.yaml config file

DESCRIPTION
  List configured bounded contexts for Google Sheets sync.

EXAMPLES
  $ catalyst sheets list
```

_See code: [src/commands/sheets/list.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/sheets/list.ts)_

## `catalyst sheets pull`

Pull schemas from Google Sheets to Aurora YAML files.

```
USAGE
  $ catalyst sheets pull [--all | --bc <value>] [-c <value>] [--dry-run] [--no-backup] [-v]

FLAGS
  -c, --config=<value>  [default: ./aurora.yaml] Path to aurora.yaml config file
  -v, --verbose         Show detailed output
      --all             Pull all bounded contexts
      --bc=<value>      Bounded context name
      --dry-run         Preview without making changes
      --no-backup       Skip creating backup before pull

DESCRIPTION
  Pull schemas from Google Sheets to Aurora YAML files.

EXAMPLES
  $ catalyst sheets pull --bc iam

  $ catalyst sheets pull --all

  $ catalyst sheets pull --all --no-backup

  $ catalyst sheets pull --bc iam --dry-run
```

_See code: [src/commands/sheets/pull.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/sheets/pull.ts)_

## `catalyst sheets push`

Push Aurora YAML schemas to Google Sheets.

```
USAGE
  $ catalyst sheets push [--all | --bc <value>] [-c <value>] [--dry-run] [-v]

FLAGS
  -c, --config=<value>  [default: ./aurora.yaml] Path to aurora.yaml config file
  -v, --verbose         Show detailed output
      --all             Push all bounded contexts
      --bc=<value>      Bounded context name
      --dry-run         Preview without making changes

DESCRIPTION
  Push Aurora YAML schemas to Google Sheets.

EXAMPLES
  $ catalyst sheets push

  $ catalyst sheets push --bc iam

  $ catalyst sheets push --all

  $ catalyst sheets push --bc iam --dry-run
```

_See code: [src/commands/sheets/push.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/sheets/push.ts)_

## `catalyst sheets validate`

Validate connection and format of a Google Sheet.

```
USAGE
  $ catalyst sheets validate [--bc <value>] [-c <value>]

FLAGS
  -c, --config=<value>  [default: ./aurora.yaml] Path to aurora.yaml config file
      --bc=<value>      Bounded context name

DESCRIPTION
  Validate connection and format of a Google Sheet.

EXAMPLES
  $ catalyst sheets validate --bc iam
```

_See code: [src/commands/sheets/validate.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.2/src/commands/sheets/validate.ts)_
<!-- commandsstop -->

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

YAML schemas are expected in `./cliter/{bounded_context}/*.aurora.yaml`.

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

## Prerequisites

### 1. Environment variables

Create a `.env` file in your project root (next to `aurora.yaml`):

```env
IONOS_API_KEY=prefix.secret
PLESK_API_KEY=your-plesk-api-key
PLESK_HOST=plesk.yourserver.com
PLESK_SSH_KEY=~/.ssh/plesk.yourserver.com
PLESK_SSH_USER=root

# Global passwords (used as fallback for all environments)
FTP_PASSWORD=your-ftp-password
DB_PASSWORD=your-db-password

# Per-environment passwords (take priority over global)
# DEV_FTP_PASSWORD=dev-ftp-pass
# PROD_FTP_PASSWORD=prod-ftp-pass
# DEV_DB_PASSWORD=dev-db-pass
# PROD_DB_PASSWORD=prod-db-pass
```

### 2. SSH access to Plesk server

The deploy key installation on the Plesk server requires SSH access. If SSH is not available, the CLI will show a warning with the public key to install manually — it does not block the deployment.

To set up SSH access, generate a key named after the server and copy it:

```bash
# 1. Generate key (one time per machine)
ssh-keygen -t ed25519 -C "aurora-cli@PLESK_HOST" -f ~/.ssh/PLESK_HOST -N ""

# 2. Copy to server (will ask for root password)
ssh-copy-id -i ~/.ssh/PLESK_HOST.pub root@PLESK_HOST

# 3. Verify
ssh -i ~/.ssh/PLESK_HOST root@PLESK_HOST "echo OK"
```

Replace `PLESK_HOST` with your actual server hostname (e.g., `s14.beopen.cloud`).

Then add the key path to your `.env`:

```env
PLESK_SSH_KEY=~/.ssh/PLESK_HOST
```

### 3. Project config

Copy `aurora.example.yaml` to `aurora.yaml` in your project and fill in your values.

## Usage

```bash
# Provision all environments (passwords from .env)
catalyst provision

# Provision only dev
catalyst provision --env dev

# Provision only prod backend
catalyst provision --env prod --target back

# Provision only frontend (all environments)
catalyst provision --target front

# Skip DNS and CI/CD (applies to all plans)
catalyst provision --skip-dns --skip-cicd

# Pass passwords inline (overrides .env)
catalyst provision --ftp-password s3cret --db-password dbpass
```

GitHub secrets and variables are prefixed with `ENV_TARGET_` (e.g., `DEV_BACK_SSH_PRIVATE_KEY`, `PROD_FRONT_SERVER_HOST`).
