# Design

## Context

See proposal.md for the motivation. Facts that shape the approach:

- `renderScaffold` copies the root, `backend/` and `frontend/` verbatim. `new` calls it directly; `upgrade`, `add` and `pipeline` reach it through `renderProject`. All renders must be a pure function of the templates, the lockfile and the project name.
- A file missing from a render is deleted by the vendor-branch merge if the project never changed it. A render that forgets the mobile choice would delete `mobile/`.
- `parseProjectLockfile` rejects unknown fields. `pipeline` is the precedent of an optional choice.
- The packager removes every mobile trace from the root template (`monorepo.mjs`), and unit tests pin it.
- `fast-glob` follows `mobile/ios/App/CapApp-SPM/symlinks/capacitor-ios`, which adds 111 files of `node_modules`. `cap sync` regenerates that link, and `copyDirRecursive` cannot copy a dangling one.
- `npm pack` keeps the executable bit of `gradlew` (measured).
- The `identity` seeder creates one public OAuth application, `aurora`, whose redirect is `<web origin>/auth/callback`. The backend ignores the port of an `http` loopback registration (BR-OAUTH-AUTHCODE-008), and the mobile local return address is `http://localhost:8299/auth/callback`.

## Goals / Non-Goals

**Goals:**
- Leave the base template and the render of a project without mobile byte-identical.
- Keep one source for every file: this repository. Nothing under `templates/mobile/` is edited by hand.

**Non-Goals:**
- A general mechanism for optional scaffold parts. There is one optional part.
- A mobile half for packages.

## Decisions

### D1. A template copied over the base one

```
packages/cli/src/templates/mobile/
  application/   -> <project>/mobile/
  monorepo/      -> <project>/        (replaces or adds root files)
```

`monorepo/` holds only the root files that differ or exist only with mobile: `package.json`, `pnpm-workspace.yaml`, `CLAUDE.md`, `.claude/skills/REGISTRY.md`, `.claude/skills/catalyst-mobile/`, `scripts/mobile-dev.ts`, `scripts/theme/{mobile-palettes,color}.ts` and the palette drift, contrast and style tests. The packager derives both versions of the four shared files with the same edit functions, with and without the mobile removal.

Alternatives: the CLI edits the shared files during the render (rejected: it repeats the knowledge of the packager in a second place); an installable package (rejected: packages have only backend and frontend halves, and existing projects are out of scope).

### D2. The choice lives in the lockfile

```yaml
mobile:
  id: com.avvale.orion
  name: Orion
```

Both values are stored because neither can be derived again: the identifier is permanent once the application is published, and a renamed folder must not rename the application. The field is written only when present, so the lockfile of a project without mobile keeps its bytes. The optional `pipeline` parameter of `renderProject` becomes one object with the choices of the lockfile (`pipeline`, `mobile`), so a caller cannot pass one and forget the other.

### D3. Identity through tokens

The packager writes `__MOBILE_APP_ID__` and `__MOBILE_APP_NAME__` in a declared list of files, and fails when a declared file does not hold the expected value. The CLI replaces the tokens and escapes the name for the type of each file (TypeScript, XML, Android string resource, HTML, Markdown). Replacing the literal values of the framework was rejected because one of them must stay: see D4.

### D4. The Android namespace does not change

`namespace` and the Java package stay `dev.aurorajs.mobile`; only `applicationId` is the identifier of the project. Android separates both on purpose, so no directory is renamed. `cap run` reads the identifier and the activity from the built package, not from the Java path (read in `native-run`). This is checked on an emulator before the change closes.

### D5. One file wires the processes of the project

`mobile/src/app/processes/project-processes.ts` exports the descriptors, the routes and the providers. `app.config.ts` and `app.routes.ts` read it and never name a process. In this repository it registers the example; the packager writes the empty version. The packager also drops `processes/operator/` and the `fixture` and `automation` translation blocks, then fails if any reference to them remains.

The shell tests that need a process move beside the example process. The ones that stay use no process, so the same file passes here and in a project.

### D6. GraphQL types are generated in the project

`aurora.types.ts` does not ship, as in the frontend: it would carry types of bounded contexts the project does not have. The mobile scripts generate it before start, build and test. The account query needs the `identity` schema, so the workspace compiles after `catalyst add identity`, the same condition the frontend has.

### D7. Sign-in uses the seeded application

The template sets `applicationCode` to `aurora`. The local return address matches the seeded redirect, so nothing is created. A deployed environment needs its own OAuth application, because a client holds one redirect; `mobile/README.md` already explains it. Seeding a second application was rejected: it changes `identity` for every project to serve only some.

### D8. Test strategy

- `pnpm cli:test`: lockfile contract, command validation, render with and without mobile, upgrade and add on real git repositories. A test renders the real template and checks that no token and no framework identity remain outside the Android namespace.
- `pnpm test:packager`: mobile step, both versions of the shared files, absence of symlinks and of `fixture`.
- `pnpm mobile:test`: shell tests with no process, and the example process tests.
- CI: a second job in `scaffold-build-check.yml`. The drift check also watches `templates/mobile` and `mobile/**` (HR-ARTIFACTS-001).
- Emulator and simulator: install, name, identifier and sign-in, recorded in the pull request.

### D9. Where this is documented

`scripts/packager/README.md` (what belongs in the template and what does not), `packages/cli/README.md` and the `catalyst-cli` skill (the option and the lockfile field), `mobile/CLAUDE.md` (which files reach a project). The `catalyst-mobile` skill must be usable in a project that lacks the example process.

## Risks / Trade-offs

- [A change in a shared root file appears twice in the diff] → Accepted; both copies are generated.
- [Native files hold paths with exact dependency versions, and a new project can resolve others] → The project documentation says to run `cap sync` before the first native build; the emulator check follows those steps.
- [An older CLI rejects the new lockfile field] → Same behaviour as `pipeline`; only projects with mobile are affected.
- [CI does not build the native projects] → The emulator check covers this change; native CI stays out of scope, as in T-497.
