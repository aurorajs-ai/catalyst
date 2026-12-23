You work in `aurora-mobile`: an Ionic 9 and Capacitor 9 application on Angular 22 (zoneless,
standalone components, signals) that signs users in through the system browser and runs guided
processes. Before changing anything here, read
[`.claude/skills/catalyst-mobile/SKILL.md`](../.claude/skills/catalyst-mobile/SKILL.md): it holds
the recipes (process, page, port, permission, GraphQL operation, translation, palette, style), how
to run on a device and the device gotchas. Environment configuration (OAuth application, CORS
origins, association files, theme rules) is in [`README.md`](README.md); do not repeat it elsewhere.

## One folder, two places

`mobile/` lives in the aurora-catalyst repository and in every project created with
`catalyst new --mobile`, where `catalyst upgrade` keeps it current. A line holds in both unless it
says otherwise. In both, the OAuth application code is `aurora-mobile`, a public application
registered by hand ([`README.md`](README.md), "Configure an environment"). What differs:

- Only in the aurora-catalyst repository: the example process under `src/app/processes/operator/`, a
  committed `src/app/aurora.types.ts`, `pnpm theme:adapt` and `.github/workflows/mobile-tests.yml`.
- Only in a project: an empty `project-processes.ts` (the project registers its own processes), a
  `src/app/aurora.types.ts` that `graphql:types` generates before `start`, `build` and `test`. The
  application name and identifier are the ones given to `catalyst new`; on Android only
  `applicationId` is the project's, while `namespace` and the Java package keep the framework's, so
  no folder is renamed.

Before the first native build of a new project, in this order: `pnpm install`,
`catalyst add identity` (the GraphQL types need its schema), `pnpm mobile:build`, then
`pnpm --filter aurora-mobile cap sync`. The template carries the native dependency paths of the
versions it was built with, which a new project may resolve differently, and omits the iOS symlink;
`cap sync` regenerates both ([`README.md`](README.md), "Run it").

## Commands

Run from the repository or project root.

| Task                                                                  | Command                                               |
| --------------------------------------------------------------------- | ----------------------------------------------------- |
| Serve in a browser (prints its port and the backend port it talks to) | `pnpm mobile:dev`                                     |
| Unit tests                                                            | `pnpm mobile:test`                                    |
| One spec file or folder                                               | `pnpm --filter aurora-mobile test --include '<glob>'` |
| Web bundle                                                            | `pnpm mobile:build`                                   |
| GraphQL types (reads `backend/src/**/*.graphql`, needs no backend)    | `pnpm --filter aurora-mobile graphql:types`           |
| Regenerate palettes from the web application                          | `pnpm theme:mobile`                                   |
| Theme tests (contrast, drift, no fixed shape values)                  | `pnpm test:theme`                                     |
| Sync native projects after a plugin change                            | `pnpm --filter aurora-mobile cap sync`                |

The sign-in page is the web application, so a sign-in needs `pnpm dev` (backend and web) too. Device
commands (`cap run android|ios`, `adb reverse`) are in the skill.

## Structure

```
src/@aurora/modules/<module>/   framework: account, authentication, graphql, lang, photo, processes, theme, unsaved-changes
src/app/processes/<profile>/<process>/   one process: descriptor, routes, data-access, features
src/app/app.config.ts           binds the framework ports to adapters; reads the processes from the file below
src/app/processes/project-processes.ts   the one file that names the processes: descriptors, routes, API bindings
src/environments/  src/i18n/  src/themes/
android/  ios/                  native projects, committed
```

## Hard rules

- A platform difference is a port with a browser adapter. Pages never call a Capacitor plugin.
- A page never reads `route.snapshot` once: Ionic keeps pages alive. Read on `ionViewWillEnter`, key
  state by the route id.
- Permissions come from the account on the server, never from OAuth scopes. The account also sets
  the language (`AppLanguage`); the device language returns at sign-out.
- Shape comes from `var(--au-*)` tokens; text in the brand colour uses `--au-color-primary-text`. No
  fixed radius, shadow, border width or height in a component.
- Never edit `src/themes/palettes.generated.*` or `src/app/aurora.types.ts`: regenerate them.
- Every translation key exists in `src/i18n/en.json` and `src/i18n/es.json`.
- `cap run --url` modifies `android/app/src/main/AndroidManifest.xml` and adds
  `network_security_config.xml`: revert them and run `cap sync` before a commit.
- Register a process only in `src/app/processes/project-processes.ts`; `app.config.ts` and
  `app.routes.ts` never name one. In a project that file is the project's, so `catalyst upgrade`
  merges it with the template instead of overwriting it.
