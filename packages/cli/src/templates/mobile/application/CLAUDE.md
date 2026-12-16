You work in `aurora-mobile`: an Ionic 9 and Capacitor 9 application on Angular 22 (zoneless,
standalone components, signals) that signs users in through the system browser and runs guided
processes for operators. Before changing anything here, read
[`.claude/skills/catalyst-mobile/SKILL.md`](../.claude/skills/catalyst-mobile/SKILL.md): it holds
the recipes (process, page, port, permission, GraphQL operation, translation, palette, style), how
to run on a device and the device gotchas. Environment configuration (OAuth application, CORS
origins, association files, theme rules) is in [`README.md`](README.md); do not repeat it elsewhere.

## Commands

Run from the repository root.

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
src/app/app.config.ts           binds ports to adapters, lists the processes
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
- `mobile/` is not part of a generated project: the packager does not copy it.
