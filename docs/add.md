`catalyst add`
==============

Add an Aurora package to an existing project.

**Required cwd:** run `catalyst add backend` from the **monorepo root** — the
directory that contains the `backend/` workspace folder. Running the command
from inside `backend/` (or from an unrelated directory) produces a clear error
message telling you where to run from.

* [`catalyst add SCOPE`](#catalyst-add-scope)

## `catalyst add SCOPE`

Add an Aurora package to an existing project.

```
USAGE
  $ catalyst add SCOPE [-f] [-v]

ARGUMENTS
  SCOPE  (backend|frontend) Scope where the command will act.

FLAGS
  -f, --force    Overwrite files that already exist (default: skip existing files).
  -v, --verbose  Report all steps on screen.

DESCRIPTION
  Add an Aurora package to an existing project.

  By default `add` skips files that already exist (it never clobbers your
  customizations); pass `--force` to overwrite. Unlike `catalyst generate`,
  `add` has no `.origin` reconciliation.

EXAMPLES
  $ catalyst add back

  $ catalyst add front

  $ catalyst add backend --force
```

_See code: [src/commands/add/index.ts](https://github.com/avvale/aurora-catalyst-cli/blob/v1.0.0/src/commands/add/index.ts)_

## Packages

### Identity (IAM + OAuth) — local-provider mode

Installs the `iam` and `o-auth` bounded contexts together with local-provider
authentication. **The two packages are indivisible**: the `iam-client-reader`
cross-BC bridge binds an iam-owned token to an o-auth adapter, so a standalone
install of either package would leave dangling cross-bounded-context imports.

**What the installer does:**

1. Copies both `packages/iam` and `packages/o-auth` template trees into the
   backend workspace (`src/@api/iam`, `src/@api/o-auth`, `src/@app/iam`,
   `src/@app/o-auth`, `src/@bridges/iam`, `src/@bridges/o-auth`,
   `src/@bridges/providers/`).
2. Installs runtime dependencies: `nestjs-i18n`, `@nestjs/jwt`,
   `@nestjs/passport`, `passport`, `passport-jwt`.
3. Wires `src/@bridges/bridges.module.ts` (the composition root) to the
   golden-reference shape: imports `[OAuthModule, IamModule]`, providers for
   the five cross-BC bridges, exports for the five Symbol tokens only
   (HR-BRIDGES-001 compliant).
4. Authors `src/@bridges/providers/index.ts` barrel re-exporting the five
   bridge provider consts.
5. Sets `OAUTH_STRATEGY = local-provider` in `.env` (idempotent rewrite).
6. Regenerates GraphQL types (`npx ts-node generate-typings`).

**Required post-install steps** (NOT run automatically):

```bash
# 1. Generate RSA keypair for JWT signing
catalyst keys

# 2. Set the generated key paths in .env
OAUTH_PRIVATE_KEY_PATH = <generated-path>/oauth-private.key
OAUTH_PUBLIC_KEY_PATH  = <generated-path>/oauth-public.key

# 3. Seed IAM bounded contexts, permissions, and an initial account
pnpm --filter aurora-back seeder

# 4. Restart the backend
pnpm --filter aurora-back start:dev
```

**Idempotency:** re-running `catalyst add backend` → "Identity (IAM + OAuth)"
is safe — the copy step skips files that already exist (preserving any user
customizations), while imports, module array entries, and the `.env` strategy
line are each written at most once. Pass `--force` to re-copy all BC source
files and overwrite any local edits.
