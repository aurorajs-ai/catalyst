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
  [PACKAGE]  (authorization-code|automation|business-partner-portal|common|fiscal|identity|production-planning|
             queue-manager|reporting|sap-integration|storage-account|tools) Package to add. Omit it to pick one from
             a list. Each package installs every half it declares (backend, frontend).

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

## Packages and prerequisites

The CLI never checks prerequisites: each installer prints them in its banner, and a project that skips
one does not compile. Install in the order below.

| Package | Halves | Install first |
| --- | --- | --- |
| `identity` | back, front | none (IAM + OAuth + Tools) |
| `reporting` | back, front | `identity` |
| `production-planning` | back, front | `identity` |
| `queue-manager` | back, front | `identity` |
| `common` | back, front | `identity` |
| `storage-account` | back | `identity` |
| `automation` | back, front | `identity` |
| `fiscal` | back, front | `identity`, `common` |
| `sap-integration` | back, front | `identity`, `queue-manager` |
| `business-partner-portal` | back, front | `identity`, `queue-manager`, `common`, `storage-account`, `automation`, `fiscal`, `sap-integration` |

The supplier-portal packages (`common`, `storage-account`, `automation`, `fiscal`, `sap-integration`,
`business-partner-portal`) install in the order `common`, `storage-account`, `automation`, `fiscal`,
`sap-integration`, `business-partner-portal`, after `identity` and `queue-manager`.

_See code: [src/commands/add/index.ts](https://github.com/avvale/aurora-catalyst/blob/main/packages/cli/src/commands/add/index.ts)_
