`catalyst add`
==============

Add an Aurora package to an existing project.

* [`catalyst add [PACKAGE]`](#catalyst-add-package)

## `catalyst add [PACKAGE]`

Add an Aurora package to an existing project.

```
USAGE
  $ catalyst add [PACKAGE] [-f] [-v]

ARGUMENTS
  [PACKAGE]  (authorization-code|identity|production-planning|queue-manager|reporting|tools) Package to add. Omit it to
             pick one from a list. Each package installs every half it declares (backend, frontend).

FLAGS
  -f, --force    Overwrite files that already exist (default: skip existing files).
  -v, --verbose  Report all steps on screen.

DESCRIPTION
  Add an Aurora package to an existing project.

EXAMPLES
  $ catalyst add tools

  $ catalyst add identity

  $ catalyst add identity --force

  $ catalyst add
```

_See code: [src/commands/add/index.ts](https://github.com/avvale/aurora-catalyst/blob/main/packages/cli/src/commands/add/index.ts)_
