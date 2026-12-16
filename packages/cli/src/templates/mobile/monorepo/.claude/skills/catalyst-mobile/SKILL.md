---
name: catalyst-mobile
description: >
  Works in `mobile/` (`aurora-mobile`): the Ionic 9 + Capacitor 9 application on Angular 22
  zoneless, with sign-in through the system browser, secure session storage, GraphQL and guided
  processes. Covers adding a process, a page, a port with its adapters, a permission, a GraphQL
  operation with generated types, a translation, a palette or a style; running it in the browser, on
  the Android emulator and on the iOS simulator; testing it. Trigger: any file under `mobile/`,
  `pnpm mobile:*`, `pnpm theme:mobile`, `cap run`/`cap sync`, Ionic, Capacitor, `ProcessDescriptor`,
  `ionViewWillEnter`, `AuthBrowser`, `appearance.palette`, "app móvil", "aplicación móvil",
  "operario", Android emulator, iOS simulator. Does NOT apply to `frontend/` (Spartan, the web
  application: use its own skills) or to the backend operations a process calls (use the backend
  skills).
license: MIT
metadata:
  author: aurora
  version: '1.0'
  auto_invoke: 'Any change under mobile/; running or testing the mobile application'
---

## When to Use

- Editing anything under `mobile/` (code, environments, translations, themes, native projects).
- Adding a process, page, port, permission, GraphQL operation, translation, palette or style.
- Running the application in a browser, on an Android emulator or on an iOS simulator.

Read `mobile/CLAUDE.md` first (commands, hard rules, what differs between the aurora-catalyst
repository and a generated project) and `mobile/README.md` for environment configuration (OAuth
application, CORS origins, association files), which this skill does not repeat. Everything below
holds in both places unless it names one.

## Project map

| Path                                     | What lives there                                                                                                                                                        |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/processes/<profile>/<process>/` | One process: `<process>.process.ts` (descriptor), `<process>.routes.ts`, `data-access/`, `features/<page>/`                                                             |
| `src/app/processes/project-processes.ts` | The one file that names the processes: `projectProcesses` (descriptors), `projectRoutes`, `projectProviders` (API port bindings). Empty in a new project                |
| `src/app/app.config.ts`                  | Binds the framework ports to adapters and reads `project-processes.ts` (`provideProcesses`); never names a process                                                       |
| `src/app/app.routes.ts`                  | Route tree; every process hangs under the `''` parent that holds `authenticatedGuard`                                                                                   |
| `src/@aurora/modules/<module>/`          | Framework: `account`, `authentication`, `graphql`, `lang`, `photo`, `processes`, `theme`, `unsaved-changes`. Each has an `index.ts` and a path alias in `tsconfig.json` |
| `src/environments/`                      | `environment.ts` (default), `environment.local.ts` (replaces it in the `local` configuration), `environment.type.ts` (`defineEnvironment`)                              |
| `src/i18n/{en,es}.json`                  | Translation catalogs, bundled in the application                                                                                                                        |
| `src/themes/`                            | `palettes.generated.*` (generated), `styles.ts` + `styles/<id>.css`, `components.css`, `fonts.css`                                                                      |
| `src/app/aurora.types.ts`                | Generated GraphQL types (committed in the aurora-catalyst repository; a project generates them before `start`, `build` and `test`)                                     |
| `android/`, `ios/`                       | Native projects, committed                                                                                                                                              |

## Hard rules

- A platform difference is a port (an abstract class) with a browser adapter, so a process runs and
  is tested without a device. Never call a Capacitor plugin from a page.
- A page never reads `route.snapshot` once. Ionic keeps pages alive in the stack: the same instance
  can be shown again, or for another record. Read on `ionViewWillEnter`, key state by the id of the
  route.
- Permissions come from the account on the server (`iamMeAccount.dPermissions.all`), never from
  OAuth scopes. A process the account may not use is never shown.
- Guards on one route run in parallel. The session guard sits on the parent route, so the children
  never ask for permissions before the session is known to exist.
- On a device the session lives in the Keychain or Keystore behind `SessionStorage`; tokens never go
  to web storage or to a log (`loggingBehavior: 'none'` in `capacitor.config.ts` keeps the bridge from
  logging plugin calls; only the desktop-browser adapter uses `sessionStorage`, and it is
  refused on a device).
- No fixed radius, shadow, border width or minimum height in a component or page: use `var(--au-*)`.
  Own text painted with the brand colour uses `var(--au-color-primary-text)`, never
  `var(--ion-color-primary)`. Interactive targets are at least 44 by 44 points.
- `palettes.generated.*` and `aurora.types.ts` are generated: never edit them by hand.
- Every new translation key exists in both catalogs; `data-testid` marks what a test reads.

## Recipes

### Add a process

A process is a folder `src/app/processes/<profile>/<process>/` with `<process>.process.ts`,
`<process>.routes.ts`, `data-access/` and `features/<page>/`. Everything the application knows about
it is registered in `src/app/processes/project-processes.ts`.

1. Descriptor in `<process>.process.ts`: `id`, absolute `route`, `titleKey`, `icon` (an export of
   `ionicons/icons`), `permissions` (all required).

   ```ts
   export const MY_PATH = '<profile>/<process>';
   export const myProcess: ProcessDescriptor = {
     id: MY_PATH,
     route: `/${MY_PATH}`,
     titleKey: '<bc>.<process>.Title',
     icon: constructOutline,
     permissions: ['<bc>.<aggregate>.get'],
   };
   ```

2. `<process>.routes.ts`: `Routes` with lazy standalone pages (`loadComponent`, `path: ''` for the
   entry page, `:id` for a record).
3. `project-processes.ts`: add the descriptor to `projectProcesses`, a route to `projectRoutes`, and
   the binding of its API port to `projectProviders`:

   ```ts
   { path: MY_PATH, canActivate: [processGuard(myProcess)],
     loadChildren: () => import('./<profile>/<process>/<process>.routes').then((m) => m.myRoutes) }
   { provide: MyApi, useClass: ApolloMyApi }
   ```

   `processGuard` comes from `@aurora/modules/processes`. In a project the file belongs to the
   project: `catalyst upgrade` merges it with the template and keeps what it registered.
4. Add `<bc>.<process>.Title` (the `titleKey`) to both catalogs.

The list feeds the menu and the guard. After sign-in: exactly one available process opens directly
(`landingGuard`), several show the menu (`Launcher`), none shows an explanation with sign-out, and
permissions that could not be loaded show a retry.

The aurora-catalyst repository holds a complete example (list, detail and a form with a photo) in
`mobile/src/app/processes/operator/item-resolution/`. A generated project does not have it: this
skill is enough to write a process without it.

### Add a page

- Standalone component with `host: { '(ionViewWillEnter)': 'show()' }`; `show()` re-reads.
- The record of the route: the `:id` as a signal, and a hook that holds the view per id and drops an
  answer that arrives after the route moved on. Both are process code, not framework; write them in
  `features/`:

  ```ts
  export function useRouteId(): Signal<string | null> {
    const route = inject(ActivatedRoute);
    return toSignal(route.paramMap.pipe(map((params) => params.get('id'))), {
      initialValue: route.snapshot.paramMap.get('id'),
    });
  }

  export type RecordView<T> =
    | { status: 'loading' }
    | { status: 'ready'; record: T }
    | { status: 'missing' }
    | { status: 'error' };

  export function useRecord<T>(id: Signal<string | null>, find: (id: string) => Promise<T | null>) {
    const held = signal<{ id: string; view: RecordView<T> } | null>(null);
    let latest = 0;
    // What was read for one id is never shown for another
    const view = computed<RecordView<T>>(() => {
      const current = held();
      return current !== null && current.id === id() ? current.view : { status: 'loading' };
    });
    async function reload(): Promise<void> {
      const requested = id();
      if (requested === null) return;
      const request = ++latest;
      let next: RecordView<T>;
      try {
        const record = await find(requested);
        next = record ? { status: 'ready', record } : { status: 'missing' };
      } catch {
        next = { status: 'error' };
      }
      if (request !== latest || requested !== id()) return; // the route moved on
      held.set({ id: requested, view: next });
    }
    return { view, reload };
  }
  ```

  The page calls `reload()` from `show()` and renders `view()`.
- A list that grows by scrolling pages by the last `rowId` seen (`where.rowId.gt`), never by offset: a
  record resolved by someone else between two pages would shift an offset and skip the next one. It
  keeps loading until the content overflows, because `ionInfinite` fires on scroll and a tall screen
  may not scroll.
- A form page:
  - Signal Forms (`form`, `FormField`, `validate`, `submit`), with the model in a `linkedSignal`
    sourced from the route id, so a kept page starts empty for another record.
  - `canDeactivate: [unsavedChangesGuard]` on its route, `implements HasUnsavedChanges`, and
    `disableSwipeBackWhileUnsaved(computed(() => this.hasUnsavedChanges()))` in the constructor.
  - Mark the form finished before navigating away after a successful save, so the guard does not
    ask.
  - Disable fields (`disabled(path, () => locked())`) only while the request is in flight: Signal
    Forms skips validation on disabled fields, so locking earlier hides the errors.
  - Raise the in-flight flag before the first `await`, so a second tap does nothing.
- Messages the user must see: `<app-notice>` (`src/app/shared/notice.ts`, tone `info` or `danger`).

### Add a port with its adapters

1. `ports/<name>.ts`: an `abstract class` with the minimum operations (see `AuthBrowser`,
   `PhotoSource`, `SessionStorage`).
2. `adapters/`: one per platform. Wrap the plugin behind a small interface of the calls used (see
   `BrowserPluginPort`), so the spec never loads the plugin.
3. A `testing/` adapter, in memory or scripted (`InMemorySessionStorage`,
   `ScriptedAccountSource`).
4. `provide<Name>()`: choose the adapter with `Capacitor.isNativePlatform()` or
   `Capacitor.getPlatform()` (`'android'`, `'ios'`, else the browser adapter), as `providePhoto` and
   `provideAuthentication` do. Add it to `app.config.ts`.
5. A new framework module also needs its `index.ts` and a `paths` entry in `tsconfig.json`.
6. A new Capacitor plugin: add the dependency, then `pnpm --filter aurora-mobile cap sync` and
   commit the changed `android/capacitor.settings.gradle` and `ios/App/CapApp-SPM/Package.swift`
   with it.

A process API is a port too: `data-access/<x>.api.ts` (abstract), `apollo-<x>.api.ts`, and
`testing/in-memory-<x>.api.ts`, bound in `projectProviders` of `project-processes.ts`.

### Add a permission

Add the string to `permissions` in the descriptor (the server's permission name,
`<bc>.<aggregate>.<operation>`); every one is required. It is not enough on its own: a role of the
account must hold it on the server, and an operation the server guards with something besides the
permission (a role assigned to a transition, for example) needs that configured there too. Add the
permissions of every operation the process calls, including the lookups that read another aggregate.

### Add a GraphQL operation with generated types

1. Write the document in `data-access/<x>.graphql.ts` as `gql` typed with
   `TypedDocumentNode<XQuery, XQueryVariables>`, imported from `aurora.types`. The operation name
   (`<Bc><Process><Operation>`) is unique across the application: it names the types.
2. Run `pnpm --filter aurora-mobile graphql:types`. It reads the committed
   `backend/src/**/*.graphql` and `src/**/*.graphql.ts`; no backend is needed. Only the types the
   operations use are emitted.
3. Calls go through `Apollo` with `firstValueFrom`. The defaults are `fetchPolicy: 'no-cache'` and
   `errorPolicy: 'all'`: always check `result.error`.
4. Failures: the error link shows a toast for every failed operation. When the page explains the
   failure itself next to the data it kept, pass `context: { handledByCaller: true }`.
5. A file variable (`Upload` is typed `File`) goes as multipart through `UploadHttpLink`. The server
   refuses a multipart mutation without the header `Apollo-Require-Preflight: true`, passed in the
   same `context`.
6. A request that did not reach the server is an offline outcome (the form keeps its values and
   offers a retry); an answer of the server, however bad, is a refusal.

### Add a translation

- Add the key to `src/i18n/en.json` and `src/i18n/es.json`, nested by area
  (`<bc>.<process>.Title`). A test fails if the key sets differ or a value is empty.
- Templates use `| transloco`; code uses `TranslocoService.translate`.
- Catalogs are bundled modules: no network. A new language needs its file, an entry in `CATALOGS` of
  `bundled-transloco-loader.ts` and the id in `environment.lang.langs`. The initial language is the
  device language when served, else `environment.lang.fallback`. Once the account loads, its language
  (`user.langId` matched to `coreGetLangs.iso6392`) replaces it when `environment.lang.langs` serves
  it, through `AppLanguage`; no language, an unserved one or a failed lookup keep the current one,
  and signing out returns to the device language.

### Change a palette or a style

Both are chosen in `environment.<name>.ts`: `appearance: { palette, style }`, typed as unions, so a
name that does not exist fails the build.

| Change      | Steps                                                                                                                                                                                                                                                                                               |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| New palette | Add the `.theme-<id>` pair to `frontend/src/styles.css`, run `pnpm theme:mobile`, set `appearance.palette`, run `pnpm test:theme`. A font that is neither Inter nor a system stack goes under `public/fonts/` with its licence and an `@font-face` in `src/themes/fonts.css` (never a network font) |
| New style   | Add the id to `STYLE_IDS` in `src/themes/styles.ts`, create `src/themes/styles/<id>.css` defining the five `--au-*` tokens, import it in `src/styles.css`, run `pnpm test:theme`                                                                                                                    |

`pnpm test:theme` enforces text contrast 4.5:1 and control boundaries 3:1, that
`palettes.generated.*` match what `pnpm theme:mobile` writes, and no fixed shape values in
components. Details and the rules for screens: `mobile/README.md`, section "Theme: palette and
style".

## Run it

The sign-in page is the web application: start `pnpm dev` (backend and web application) before the
sign-in is exercised. It starts a backend against the development database; do not start it only to
look at a screen. `pnpm mobile:dev` needs no backend to render the sign-in page.

| Where                         | Command                                                                                                                                                    |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Browser                       | `pnpm mobile:dev` prints the mobile URL and the backend port it talks to; a worktree gets its own pair                                                     |
| Android                       | see below                                                                                                                                                  |
| iOS                           | `pnpm --filter aurora-mobile cap run ios --target <simulator id> --url http://localhost:<mobile port>` (`xcrun simctl list devices` lists the ids)         |
| Bundled build, no live reload | `pnpm --filter aurora-mobile exec ng build --configuration local --define AURORA_BACKEND_PORT=<backend port>`, then `pnpm --filter aurora-mobile cap sync` |

A new project needs four steps before the first native build (`pnpm install`, `catalyst add identity`,
`pnpm mobile:build`, `cap sync`): `mobile/README.md`, "First native build of a new project".

Android, with JDK 21 and the Android SDK:

```sh
export JAVA_HOME=/opt/homebrew/opt/openjdk@21 ANDROID_HOME=/opt/homebrew/share/android-commandlinetools
$ANDROID_HOME/emulator/emulator -avd <avd name>           # boots (in the background); wait for `adb shell getprop sys.boot_completed` = 1
$ANDROID_HOME/platform-tools/adb reverse tcp:<backend port> tcp:<backend port>
$ANDROID_HOME/platform-tools/adb reverse tcp:<web port> tcp:<web port>
$ANDROID_HOME/platform-tools/adb reverse tcp:<mobile port> tcp:<mobile port>
pnpm --filter aurora-mobile cap run android --target <adb serial> --url http://localhost:<mobile port> --forwardPorts <mobile port>:<mobile port>
```

- Without `--target`, `cap run` asks interactively which device to use: an agent must pass it
  (`adb devices` gives the serial, such as `emulator-5554`).
- With `--url`, `cap run` stays attached for live reload (iOS says "Press Ctrl+C to quit"). Stop it
  by its process id.
- `adb reverse` makes `localhost` on the emulator reach the Mac; the iOS simulator shares the
  network of the Mac and needs nothing. The port `8299` of the return address must be free during a
  sign-in.
- Both device builds show the sign-in page when the backend is not running.

### Sign-in return address

| Case                | Behaviour                                                                                                                                                                                                                                                       |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local development   | Returns to `http://localhost:8299/auth/callback`: no domain, no Apple team. Android takes it with an intent filter in `android/app/src/debug/AndroidManifest.xml` (debug only); iOS with a `127.0.0.1` listener inside `#if DEBUG` in `AuthSessionPlugin.swift` |
| dev, QA, production | `https://<web domain>/mobile/auth/callback`, an associated domain. A production environment with a loopback address does not compile (`defineEnvironment`)                                                                                                      |

## Test

Vitest through `ng test` with jsdom; ports are replaced by in-memory adapters.

| Goal               | Command                                                                           |
| ------------------ | --------------------------------------------------------------------------------- |
| Whole suite        | `pnpm mobile:test`                                                                |
| One file or folder | `pnpm --filter aurora-mobile test --include 'src/app/processes/**/*.spec.ts'`     |
| Web bundle         | `pnpm mobile:build` (a bundle-size warning over 1 MB is a warning, not a failure) |
| Theme              | `pnpm test:theme`                                                                 |

The CSS parse messages printed by jsdom are noise. In the aurora-catalyst repository CI
(`.github/workflows/mobile-tests.yml`) runs `pnpm mobile:test` and `pnpm mobile:build`; a project
ships no mobile workflow. No CI builds a native package: device behaviour (return from the browser,
camera, back gesture) is checked on an emulator and recorded in the pull request.

Conventions of the existing specs:

- A page spec provides `provideRouter([])`, `provideIonicAngular({ mode: 'md' })`,
  `...provideLang()` and the in-memory API, awaits `ApplicationInitStatus`, and fires
  `host.dispatchEvent(new CustomEvent('ionViewWillEnter'))`: a spec has no Ionic outlet to fire it.
- Test the Apollo adapter apart from the pages, in a spec beside the adapter.
- Write the failing test first; a test must fail if the logic it covers breaks.

## Device gotchas

| Symptom or risk                                                                     | Cause and rule                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| iOS swipe back leaves the previous page on screen while the route is still the form | The swipe animates before the route guard runs. `disableSwipeBackWhileUnsaved` turns it off while the form has changes, and restores it on `ionViewWillLeave`                                                                                                                                                                          |
| The app takes the web sign-in page from the browser on Android                      | The debug intent filter must match only `/auth/callback` and `/auth/signed-out`; `/auth/sign-in` is served by the same `localhost`                                                                                                                                                                                                     |
| A Custom Tab stays in front of the app on Android                                   | Never call `Browser.close()` in the Android adapter: after the redirect it starts a new `BrowserControllerActivity` that nothing finishes. `browserFinished` can arrive before or after `appUrlOpen`, so the adapter waits before it reports a cancellation and before it opens the next session                                       |
| `cap run --url` leaves the working tree dirty                                       | On Android it adds `android:networkSecurityConfig` to the main `AndroidManifest.xml` and a new `android/app/src/main/res/xml/network_security_config.xml`; on iOS it leaves an untracked `ios/App/App.xcodeproj/project.xcworkspace/xcshareddata/swiftpm/`. Revert them and run `pnpm --filter aurora-mobile cap sync` before a commit |
| Back navigation cancelled by a guard leaves the next back exiting the app           | Required: `canceledNavigationResolution: 'computed'` and `IonicRouteStrategy` (both in `app.config.ts`)                                                                                                                                                                                                                                |
| Dark scheme missing when Playwright drives the Android WebView                      | Playwright forces the light scheme; `page.emulateMedia({ colorScheme: 'no-override' })` restores the system theme. Dark mode follows `prefers-color-scheme`; the app has no selector                                                                                                                                                   |
| Two copies of `@capacitor/core`                                                     | `@aparajita/capacitor-secure-storage` declares Capacitor 8; the root `pnpm-workspace.yaml` overrides it. Check with `pnpm --filter aurora-mobile why @capacitor/core`                                                                                                                                                                  |
| The next sign-in on Android fails at once while a new tab opens                      | `@capacitor/app` keeps the last `appUrlOpen` until the first listener is added, so a callback of a session that died with the process reaches the next one. It arrives after `addListener` resolved, so order proves nothing: the adapter compares the `state`                                                                                                        |
| The next person to sign in sees pages of the previous session                       | Ionic keeps the pages under the top one alive, and `navigateByUrl(..., { replaceUrl: true })` does not destroy them. The one place a session ends (`goToSignIn`) navigates with `NavController.navigateRoot`, which resets the stack                                                                                                    |
| Sign-out returns to a sign-in that skips credentials                                | The `logout-pending` mark: the next sign-in completes the logout first (see `mobile/README.md`)                                                                                                                                                                                                                                        |

## Resources

- `mobile/README.md`: environment configuration, return addresses, theme rules, session storage.
- `.claude/skills/catalyst-query-dsl/SKILL.md`: the `query` argument of the list operations.
