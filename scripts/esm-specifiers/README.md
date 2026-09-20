# `esm-specifiers`

One-purpose codemod for `migrate-backend-to-nestjs-12-esm`: gives every relative and
path-aliased specifier in `backend/src`, `backend/test` and `packages/core-back/src` its
explicit ESM suffix — `.js` for a file target, `/index.js` for a directory carrying an
`index.ts`. Node's own ESM loader requires the explicit form once a package sets
`"type": "module"`; this script performs that one rewrite, mechanically, over the whole tree.

## What it rewrites

`import ... from '...'`, `export ... from '...'` (including `export * from`), a dynamic
`import('...')` with a string literal, `jest.mock('...')` / `vi.mock('...')`,
`jest.requireActual('...')` / `vi.importActual('...')`, and `jest.requireMock('...')` /
`vi.importMock('...')` — including the generic form `vi.importMock<typeof import('...')>('...')`,
whether the generic sits on the same line as the call or spans several. `import type` is covered
by the same `from` clause as a value import.

It does **not** touch a bare package specifier (`@nestjs/common`, `rxjs`, `dayjs`), an
already-explicit one (already ends in `.js`), or a plain `require(...)` call — those are
handled elsewhere (a bare specifier resolves through the package's own `exports` map; a
deferred `require(...)` is converted in a later step of the same change, not by this script).

## Inputs — reading, not inferring

Two, and only two:

1. The `paths` map of the target tsconfig, read once per run and resolved relative to the
   tsconfig's own directory (this repo declares no `baseUrl`).
2. The file system: a candidate that resolves to `<path>.ts` is a file; one that resolves to
   `<path>/index.ts` is a barrel directory.

An unresolvable specifier is never guessed at. It is collected with its file and line and the
whole run refuses to write anything while any remain — a partially rewritten tree from a failed
run would look like a working one.

## Usage

```bash
pnpm esm:specifiers <tsconfig> <dir...> [--check]

# example
pnpm esm:specifiers backend/tsconfig.json backend/src backend/test
pnpm esm:specifiers packages/core-back/tsconfig.json packages/core-back/src
```

`--check` reports what would change (or what is unresolvable) without writing, and exits
non-zero if either list is non-empty. It is how a CI step or a pre-PR sweep verifies the tree
needs no further pass, without depending on `git status` reading the codemod's own mind.

## Re-running after a rebase

`main` keeps receiving dispatched backend work while the branch that introduced this script is
open. Catching up is: rebase, resolve conflicts by taking `main`'s version of the conflicting
file whole, re-run `pnpm esm:specifiers` on the affected package, then rebuild. The script is
idempotent — running it twice over an already-rewritten tree changes nothing — so re-running it
after every rebase is always safe.

## What this must not become

This is one script for one job, not a codemod framework. It has no plugin system, no
configuration file beyond the tsconfig it already reads, and no generalisation to specifier
shapes this migration does not produce. It stays committed after the migration lands — a
reviewer needs it to trust the size of the diff it produced, and it must still run after the
last rebase before merge — but a second, unrelated rewrite need is a reason to write a second,
equally narrow script, never to extend this one.
