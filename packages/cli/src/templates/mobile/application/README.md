# __MOBILE_APP_NAME__

Ionic 9 and Capacitor 9 application on Angular 22 (zoneless). It signs users in through the system
browser with the authorization code and PKCE, keeps the session in the secure storage of the device,
and talks to the backend over GraphQL and the `/api/o-auth` REST endpoints.

Local development needs **no domain and no Apple developer team**: the sign-in returns to
`http://localhost`.

This folder lives in the aurora-catalyst repository and in every project created with
`catalyst new --mobile`. Where a fact differs between the two, the text says which one it names.

## How the sign-in returns to the application

| Environment                     | Return address (`environment.oAuth.returnAddress`)                   | How the operating system hands it to the application                                                                                                   |
| ------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Desktop browser                 | `http://localhost:<mobile dev port>/auth/callback` (the page itself) | full-page redirect, handled by the `auth/callback` route                                                                                               |
| Android emulator, local backend | `http://localhost:8299/auth/callback`                                | intent filter for `http://localhost/auth/callback` and `/auth/signed-out`, declared in `android/app/src/debug/AndroidManifest.xml` (debug builds only) |
| iOS simulator, local backend    | `http://localhost:8299/auth/callback`                                | a listener on `127.0.0.1` that exists only in debug builds (`AuthSessionPlugin.swift`)                                                                 |
| dev, QA, production             | `https://<web domain of the environment>/mobile/auth/callback`       | verified app link (Android) and associated domain (iOS)                                                                                                |

The backend accepts the loopback address because BR-OAUTH-AUTHCODE-008 ignores the port of an `http`
loopback registration. A production build that declares a loopback return address does not compile:
`defineEnvironment` in `src/environments/environment.type.ts` resolves `oAuth.returnAddress` to
`never`.

## Configure an environment

Each environment (local, dev, QA, production) needs the four things below.

### 1. An OAuth application and client in the backend

| Entity      | Field                      | Value                                                                                                                                   |
| ----------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Application | code                       | the `client_id`, equal to `environment.oAuth.applicationCode`: `aurora-mobile` in the aurora-catalyst repository, `aurora` in a project |
| Application | token endpoint auth method | `NONE` (a public client: the installable package ships no secret)                                                                       |
| Client      | grant type                 | `AUTHORIZATION_CODE`                                                                                                                    |
| Client      | redirect                   | the return address of the table above; for a deployed environment `https://<web domain>/mobile/auth/callback`                           |
| Client      | active                     | yes, and linked to the application                                                                                                      |

`OAuthClient.redirect` holds one value, so register one mobile application per environment. The
post-logout address is `<redirect directory>/signed-out` and must be on the same origin as the
redirect (BR-OAUTH-HUBSESSION-006).

Signing out ends the browser session too, and the backend has no `prompt=login`. The application
therefore keeps a `logout-pending` mark from the moment the user signs out until the logout page
returns; while it exists, the next sign-in completes that logout first, and does not continue to
`/authorize` if the user cancels it.

The session and the first-run mark live in Android shared preferences, which are excluded from cloud
backup and device transfer (`data_extraction_rules.xml`, `backup_rules.xml`): encrypted values are
useless without the Keystore key of the device that wrote them.

On an empty database the bootstrap seeder creates the application and the client. The seeded
redirect is `<OAUTH_SIGN_IN_FRONTEND_URL>/auth/callback`, which matches the loopback return address
because the port is ignored. On a database that already holds applications nothing is seeded: create
both records in the administration panel.

- **Project**: the `identity` package seeds the application `aurora`, the one the web application
  uses, and `environment.oAuth.applicationCode` is already `aurora`. Local sign-in needs no record.
  `OAUTH_SIGN_IN_FRONTEND_URL` defaults to `http://localhost:4200`; set it when the web application
  serves another port. `APP_CORS_ORIGIN` has no default: see the next section. A deployed environment needs its own application and client,
  because a client holds one redirect: create them as the table says and set `applicationCode` in
  that environment file.
- **aurora-catalyst repository**: start the backend with `BOOTSTRAP_OAUTH_APP_CODE=aurora-mobile`
  and `OAUTH_SIGN_IN_FRONTEND_URL=http://localhost:<web port>`.

The sign-in page itself is the web application (`OAUTH_SIGN_IN_FRONTEND_URL`), so the web
application must be reachable from the device browser.

### 2. CORS origins of the backend (`APP_CORS_ORIGIN`, comma separated)

The application calls the backend from the origin of its web view:

| Where the application runs                                                            | Origin to allow                      |
| ------------------------------------------------------------------------------------- | ------------------------------------ |
| Desktop browser, or live reload on a device (`cap run --url http://localhost:<port>`) | `http://localhost:<mobile dev port>` |
| Android, bundled build                                                                | `https://localhost`                  |
| iOS, bundled build                                                                    | `capacitor://localhost`              |

`pnpm dev` already adds the origin of the mobile dev server to the backend of a worktree. The main
checkout keeps the value of `backend/.env`: add the origins there. Deployed environments must allow
`https://localhost` and `capacitor://localhost`.

### 3. Return address and API addresses in the application

Edit `src/environments/environment.<name>.ts` and declare it with `defineEnvironment`. A deployed
environment sets `production: true`, absolute `api.graphql` and `api.rest` URLs and an `https`
`oAuth.returnAddress` on the web domain of the environment.

### 4. Association files (deployed environments only)

The web domain serves two files. Replace the placeholders; nothing here is verified yet because it
needs a deployed domain and an Apple team.

`/.well-known/assetlinks.json`, one fingerprint per signing certificate (development, store):

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "__MOBILE_APP_ID__",
      "sha256_cert_fingerprints": ["<SHA-256 fingerprint of the signing certificate>"]
    }
  }
]
```

`/.well-known/apple-app-site-association` (no extension, `application/json`):

```json
{
  "applinks": {
    "details": [
      { "appIDs": ["<TEAM_ID>.__MOBILE_APP_ID__"], "components": [{ "/": "/mobile/auth/*" }] }
    ]
  },
  "webcredentials": { "apps": ["<TEAM_ID>.__MOBILE_APP_ID__"] }
}
```

In the application:

- Android: build with `-PauthCallbackHost=<web domain> -PauthCallbackPathPrefix=/mobile/auth/`.
  Without them the manifest uses `app.example.invalid`, which matches no address.
- iOS: replace `app.example.invalid` in `ios/App/App/App.entitlements`. The file is applied to
  Release builds only, which need a signing team.

## Run it

Prerequisites: Node 24, pnpm, JDK 21 (`JAVA_HOME`), the Android SDK (`ANDROID_HOME`) with an
emulator, Xcode with an iOS 17.4 or later simulator. From the repository or project root:

```sh
pnpm dev          # backend and web application; the sign-in page is the web application
pnpm mobile:dev   # serves this application and prints its port and the backend it talks to
```

Both commands print their ports. In a worktree they differ from the main checkout.

### First native build of a new project

The template carries the dependency paths of its native projects for the versions it was built with
(`android/capacitor.settings.gradle`, `ios/App/CapApp-SPM/Package.swift`) and omits the iOS symlink
`ios/App/CapApp-SPM/symlinks/capacitor-ios`. `cap sync` rewrites the paths for the versions the
project installed and recreates the symlink, so run it before the first build, after a web build (it
copies `dist/mobile/browser`):

```sh
pnpm install
catalyst add identity                       # the GraphQL types need its schema
pnpm mobile:build
pnpm --filter aurora-mobile cap sync
```

### Desktop browser

Open the URL that `pnpm mobile:dev` prints. The sign-in redirects the page itself and returns to
`/auth/callback`. Tokens go to `sessionStorage`; this adapter is refused on a device.

### Android emulator

```sh
export JAVA_HOME=/opt/homebrew/opt/openjdk@21
export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools
adb reverse tcp:<backend port> tcp:<backend port>     # the emulator reaches the Mac through localhost
adb reverse tcp:<web port> tcp:<web port>             # the sign-in page
adb reverse tcp:<mobile port> tcp:<mobile port>       # live reload
pnpm --filter aurora-mobile cap run android --url http://localhost:<mobile port> --forwardPorts <mobile port>:<mobile port>
```

### iOS simulator

The simulator shares the network of the Mac, so nothing needs forwarding. The port `8299` of the
return address must be free while a sign-in is open.

```sh
pnpm --filter aurora-mobile cap run ios --url http://localhost:<mobile port>
```

### Bundled build (no live reload)

```sh
pnpm --filter aurora-mobile exec ng build --configuration local --define AURORA_BACKEND_PORT=<backend port>
pnpm --filter aurora-mobile cap sync
```

Then run from Android Studio or Xcode, and allow `https://localhost` or `capacitor://localhost` in
`APP_CORS_ORIGIN`.

`pnpm --filter aurora-mobile cap sync` rewrites `android/capacitor.settings.gradle` and
`ios/App/CapApp-SPM/Package.swift` with paths inside the pnpm store (they contain package versions).
Commit them with the dependency change that caused them.

## Theme: palette and style

A project chooses two independent things in `src/environments/environment.<name>.ts`:

```ts
appearance: { palette: 'sap', style: 'sharp' },
```

- **Palette**: colours and font. Generated from the palettes of the web application, so one brand
  definition serves both. The ids are `PALETTE_IDS` in `src/themes/palettes.generated.ts`.
- **Style**: shape (radius, control height, border, shadow). Hand-written. The ids are `STYLE_IDS`
  in `src/themes/styles.ts`; `soft` is round with a shadow and `sharp` is square with a border.

Both are typed as unions: a name that does not exist fails the build and the compiler names it. Any
palette works with any style, because a palette file sets only colours and the font and a style file
sets only the five `--au-*` tokens. `main.ts` writes them to `data-palette` and `data-style` on
`<html>`.

Dark mode follows the system setting (`prefers-color-scheme`). The web application toggles a `.dark`
class from a selector in its header; the mobile application has no such selector, so the operating
system decides and no setting needs to be stored.

Ionic runs in `md` mode on both platforms, so a button has one shape everywhere, and
`swipeBackEnabled` keeps the iOS back gesture.

### Add a palette

1. Add a `.theme-<id>` pair to `frontend/src/styles.css`: `:root .theme-<id>` for light and
   `:root.dark .theme-<id>` for dark, in `oklch(L C H)`, with `--font-sans`. (`pnpm theme:adapt`
   does this from a TweakCN export in the aurora-catalyst repository; a project has no such script.)
   The web application needs the palette registered in its environment files too; see its own
   documentation.
2. Run `pnpm theme:mobile`. It rewrites `src/themes/palettes.generated.css` and
   `palettes.generated.ts`: the Ionic variables of the palette (`primary`, `secondary`, `tertiary`,
   `success`, `warning`, `danger`, `light`, `medium`, `dark`, each with `-rgb`, `-contrast`,
   `-contrast-rgb`, `-shade`, `-tint`), the surface, text and border variables, the `step` ramp and
   the font. Colours outside sRGB are brought in by reducing chroma (CSS Color 4 gamut mapping).
   `-contrast` is black or white, whichever reads better. The `step-550` to `step-950` variables,
   which Ionic uses for its secondary text, are moved toward the text colour as far as needed to
   reach 4.5:1 on the page, card and dialog surfaces.
3. Set `appearance.palette` to the new id.
4. Run `pnpm test:theme`. It fails if the generated files are stale and if any text pair of the
   palette is below 4.5:1.
5. If the palette uses a font that is neither Inter nor a system stack, add the file under
   `public/fonts/` with its licence, and an `@font-face` in `src/themes/fonts.css` that points at
   `/fonts/...`. A font is never requested from the network (a test fails on a `https` font source).

Never edit `palettes.generated.*`: the next `pnpm theme:mobile` overwrites it, and `pnpm test:theme`
fails when the committed files differ from the output.

### Add a style

1. Add the id to `STYLE_IDS` in `src/themes/styles.ts`.
2. Create `src/themes/styles/<id>.css` with `[data-style='<id>']` defining `--au-radius-control`,
   `--au-radius-card`, `--au-control-height` (at least `44px`), `--au-border-width` and
   `--au-shadow-card`.
3. Import it in `src/styles.css`.
4. Set `appearance.style`, and run `pnpm test:theme`.

`src/themes/components.css` maps the tokens to each Ionic component once (buttons, inputs, selects,
textareas, cards, alerts, modals, action sheets and list items). Components and pages must not write
a radius, shadow, border width or minimum height of their own: use `var(--au-*)`. A test fails on a
fixed value.

### Rules for screens

- Brand colours: `--ion-color-primary` and `--ion-color-danger` are fills (solid buttons, badges)
  and stay identical to the web palette. Text painted with a brand colour reads
  `--au-color-primary-text` and `--au-color-danger-text`: the brand colour moved toward the text
  colour only as far as needed to reach 4.5:1 on the page, card, toolbar and dialog, and unchanged
  where it already passes. `components.css` maps them once to every Ionic part that paints brand
  text, so `fill="outline"` and `fill="clear"` buttons, alert buttons, focused labels, error text
  and select options are safe to use. Your own text uses `var(--au-color-primary-text)`, never
  `var(--ion-color-primary)`. Datetime calendar days mix text and fill under one Ionic variable and
  are not mapped; check one before shipping it.
- Interactive targets are at least 44 by 44 points; the style tokens guarantee it for the Ionic
  controls, including the toolbar back button (`components.css` maps `ion-back-button` too).
- Fonts: Inter (latin subset, weights 400 to 700, OFL 1.1) is a file of the package. The `sap` and
  `sap-flat` palettes name the SAP `72` font, which the repository does not contain (the web
  application asks Google Fonts for it and gets nothing), so they use the next family of their
  stack.

## Session storage

- Device: Keychain (iOS) and Keystore (Android) through `@aparajita/capacitor-secure-storage`.
  Tokens are never written to web storage or to a log: `loggingBehavior: 'none'` in
  `capacitor.config.ts` stops the Capacitor bridge from logging plugin calls and results.
- iOS keeps Keychain entries after the application is removed. A mark in the application
  preferences, which do go with the application, detects a new installation and clears the entries
  before the session is read.
- `@aparajita/capacitor-secure-storage` declares Capacitor 8 as regular dependencies. The root
  `pnpm-workspace.yaml` overrides them to the versions of this application so that the install holds
  one copy of `@capacitor/core`. Check it with `pnpm --filter aurora-mobile why @capacitor/core`.
